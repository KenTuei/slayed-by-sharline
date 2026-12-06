package com.slayedbysharline.backend.catalogue.api;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.slayedbysharline.backend.catalogue.domain.ProductImage;
import com.slayedbysharline.backend.catalogue.persistence.ProductRepository;
import com.slayedbysharline.backend.catalogue.service.ProductImageService;
import com.slayedbysharline.backend.catalogue.storage.ImageStorageService;

@RestController
@RequestMapping("/api/admin/products/{productId}/images")
public class ProductImageController {

	private final ProductImageService productImageService;
	private final ProductRepository productRepository;
	private final ImageStorageService imageStorage;

	public ProductImageController(ProductImageService productImageService,
			ProductRepository productRepository,
			ImageStorageService imageStorage) {
		this.productImageService = productImageService;
		this.productRepository = productRepository;
		this.imageStorage = imageStorage;
	}

	@GetMapping
	public List<ProductImageResponse> listImages(@PathVariable UUID productId) {
		if (!productRepository.existsById(productId)) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found");
		}
		return productImageService.getProductImages(productId).stream()
				.map(image -> new ProductImageResponse(
						imageStorage.getUrl(image.getImageLocation()),
						image.getAltText(),
						image.getDisplayOrder(),
						image.getId()))
				.toList();
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public ProductImageResponse uploadImage(
			@PathVariable UUID productId,
			@RequestParam MultipartFile file,
			@RequestParam(required = false) String altText) {
		ProductImage image = productImageService.uploadImage(productId, file,
				altText == null || altText.isBlank() ? "Product image" : altText);
		return new ProductImageResponse(imageStorage.getUrl(image.getImageLocation()), image.getAltText(), image.getDisplayOrder(), image.getId());
	}

	@DeleteMapping("/{imageId}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void deleteImage(@PathVariable UUID productId, @PathVariable UUID imageId) {
		productImageService.deleteImage(productId, imageId);
	}

	@PutMapping("/order")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void reorderImages(@PathVariable UUID productId,
			@RequestParam List<UUID> imageIds) {
		productImageService.updateOrderAndPrimary(productId, imageIds);
	}
}
