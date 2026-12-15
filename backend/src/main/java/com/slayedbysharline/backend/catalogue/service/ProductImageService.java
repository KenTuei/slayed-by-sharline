package com.slayedbysharline.backend.catalogue.service;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import com.slayedbysharline.backend.catalogue.domain.Product;
import com.slayedbysharline.backend.catalogue.domain.ProductImage;
import com.slayedbysharline.backend.catalogue.persistence.ProductImageRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductRepository;
import com.slayedbysharline.backend.catalogue.storage.ImageStorageService;
import com.slayedbysharline.backend.catalogue.storage.InvalidProductImageException;

import static org.springframework.http.HttpStatus.*;

@Service
public class ProductImageService {
	private static final Logger logger = LoggerFactory.getLogger(ProductImageService.class);

	private static final int MAX_IMAGES_PER_PRODUCT = 5;

	private final ProductRepository productRepository;
	private final ProductImageRepository productImageRepository;
	private final ImageStorageService imageStorage;

	public ProductImageService(ProductRepository productRepository,
			ProductImageRepository productImageRepository,
			ImageStorageService imageStorage) {
		this.productRepository = productRepository;
		this.productImageRepository = productImageRepository;
		this.imageStorage = imageStorage;
	}

	@Transactional
	public ProductImage uploadImage(UUID productId, MultipartFile file, String altText) {
		Product product = productRepository.findByIdForUpdate(productId)
				.orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Product not found"));

		List<ProductImage> existing = productImageRepository.findAllByProduct_IdOrderByDisplayOrderAsc(productId);
		List<ProductImage> stockImages = existing.stream()
				.filter(image -> image.getAltText().startsWith(ProductImage.LEGACY_PLACEHOLDER_ALT_PREFIX))
				.toList();
		if (!stockImages.isEmpty()) {
			productImageRepository.deleteAll(stockImages);
			productImageRepository.flush();
			stockImages.forEach(image -> cleanupAfterCommit(image.getImageLocation()));
			existing = existing.stream().filter(image -> !stockImages.contains(image)).toList();
		}
		if (existing.size() >= MAX_IMAGES_PER_PRODUCT) {
			throw new ResponseStatusException(CONFLICT,
					"Product already has the maximum of " + MAX_IMAGES_PER_PRODUCT + " images.");
		}

		String location;
		try {
			location = imageStorage.store(file, productId, altText);
		} catch (Exception ex) {
			HttpStatus status = ex instanceof InvalidProductImageException ? BAD_REQUEST : INTERNAL_SERVER_ERROR;
			throw new ResponseStatusException(status,
					"Could not store image: " + ex.getMessage(), ex);
		}
		cleanupAfterRollback(location);

		int nextOrder = existing.isEmpty() ? 0 : existing.stream()
				.mapToInt(ProductImage::getDisplayOrder).max().orElse(-1) + 1;

		ProductImage image = new ProductImage(product, location, altText, nextOrder);
		return productImageRepository.save(image);
	}

	@Transactional(readOnly = true)
	public List<ProductImage> getProductImages(UUID productId) {
		if (!productRepository.existsById(productId)) {
			throw new ResponseStatusException(NOT_FOUND, "Product not found");
		}
		return productImageRepository.findAllByProduct_IdOrderByDisplayOrderAsc(productId);
	}

	@Transactional
	public void deleteImage(UUID productId, UUID imageId) {
		productRepository.findByIdForUpdate(productId)
				.orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Product not found"));
		ProductImage image = productImageRepository.findById(imageId)
				.orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Image not found"));
		if (!image.getProduct().getId().equals(productId)) {
			throw new ResponseStatusException(NOT_FOUND, "Image does not belong to this product");
		}

		String location = image.getImageLocation();
		productImageRepository.delete(image);
		cleanupAfterCommit(location);

		// Reorder remaining images
		List<ProductImage> remaining = productImageRepository
				.findAllByProduct_IdOrderByDisplayOrderAsc(productId);
		for (int i = 0; i < remaining.size(); i++) {
			remaining.get(i).setDisplayOrder(MAX_IMAGES_PER_PRODUCT + i);
		}
		if (!remaining.isEmpty()) {
			productImageRepository.saveAllAndFlush(remaining);
			for (int i = 0; i < remaining.size(); i++) remaining.get(i).setDisplayOrder(i);
			productImageRepository.saveAll(remaining);
		}
	}

	@Transactional
	public void updateOrderAndPrimary(UUID productId, List<UUID> imageIds) {
		productRepository.findByIdForUpdate(productId)
				.orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Product not found"));
		if (imageIds == null || imageIds.isEmpty()) {
			throw new ResponseStatusException(BAD_REQUEST, "Image order must not be empty");
		}

		List<ProductImage> existing = productImageRepository
				.findAllByProduct_IdOrderByDisplayOrderAsc(productId);
		Map<UUID, ProductImage> imageMap = existing.stream()
				.collect(Collectors.toMap(ProductImage::getId, image -> image));
		if (imageIds.size() != new java.util.HashSet<>(imageIds).size()) {
			throw new ResponseStatusException(BAD_REQUEST, "Image order contains duplicate images");
		}

		for (UUID id : imageIds) {
			if (!imageMap.containsKey(id)) {
				throw new ResponseStatusException(NOT_FOUND, "Image not found: " + id);
			}
		}

		if (imageIds.size() != existing.size()) {
			throw new ResponseStatusException(BAD_REQUEST,
					"Image order must include all existing images");
		}

		for (int i = 0; i < imageIds.size(); i++) {
			imageMap.get(imageIds.get(i)).setDisplayOrder(MAX_IMAGES_PER_PRODUCT + i);
		}
		productImageRepository.saveAllAndFlush(existing);
		for (int i = 0; i < imageIds.size(); i++) imageMap.get(imageIds.get(i)).setDisplayOrder(i);

		productImageRepository.saveAll(existing);
	}

	private void cleanupAfterRollback(String location) {
		if (!TransactionSynchronizationManager.isSynchronizationActive()) return;
		TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
			@Override
			public void afterCompletion(int status) {
				if (status == STATUS_ROLLED_BACK) deleteStoredFile(location);
			}
		});
	}

	private void cleanupAfterCommit(String location) {
		if (!TransactionSynchronizationManager.isSynchronizationActive()) {
			deleteStoredFile(location);
			return;
		}
		TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
			@Override
			public void afterCommit() {
				deleteStoredFile(location);
			}
		});
	}

	private void deleteStoredFile(String location) {
		try {
			imageStorage.delete(location);
		} catch (Exception ex) {
			logger.error("Could not remove stored product image {} after its database record changed", location, ex);
		}
	}
}
