package com.slayedbysharline.backend.admin.service;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.slayedbysharline.backend.admin.api.AdminProductRequest;
import com.slayedbysharline.backend.admin.api.AdminProductResponse;
import com.slayedbysharline.backend.admin.api.AdminProductUpdateRequest;
import com.slayedbysharline.backend.admin.api.AdminProductVariantRequest;
import com.slayedbysharline.backend.admin.api.AdminProductVariantResponse;
import com.slayedbysharline.backend.catalogue.api.CategoryResponse;
import com.slayedbysharline.backend.catalogue.domain.Product;
import com.slayedbysharline.backend.catalogue.domain.ProductCategory;
import com.slayedbysharline.backend.catalogue.domain.ProductStatus;
import com.slayedbysharline.backend.catalogue.domain.ProductVariant;
import com.slayedbysharline.backend.catalogue.persistence.ProductCategoryRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductVariantRepository;

@Service
public class AdminProductService {

	private final ProductCategoryRepository categoryRepository;
	private final ProductRepository productRepository;
	private final ProductVariantRepository variantRepository;

	public AdminProductService(
			ProductCategoryRepository categoryRepository,
			ProductRepository productRepository,
			ProductVariantRepository variantRepository) {
		this.categoryRepository = categoryRepository;
		this.productRepository = productRepository;
		this.variantRepository = variantRepository;
	}

	@Transactional(readOnly = true)
	public List<AdminProductResponse> listProducts() {
		List<Product> products = productRepository.findAllByOrderByUpdatedAtDesc();
		if (products.isEmpty()) {
			return List.of();
		}
		List<UUID> productIds = products.stream().map(Product::getId).toList();
		Map<UUID, List<ProductVariant>> variantsByProduct = variantRepository
			.findAllByProduct_IdInOrderByProduct_IdAscSkuAsc(productIds)
			.stream()
			.collect(Collectors.groupingBy(variant -> variant.getProduct().getId()));
		return products.stream()
			.map(product -> toResponse(
				product,
				variantsByProduct.getOrDefault(product.getId(), List.of())))
			.toList();
	}

	@Transactional
	public AdminProductResponse createProduct(AdminProductRequest request) {
		String slug = request.slug().trim();
		if (productRepository.existsBySlug(slug)) {
			throw conflict("A product already uses this URL slug.");
		}
		Product product = productRepository.save(new Product(
			getCategory(request.categorySlug().trim()),
			slug,
			request.name().trim(),
			request.description().trim(),
			ProductStatus.DRAFT));
		return toResponse(product, List.of());
	}

	@Transactional
	public AdminProductResponse updateProduct(
			UUID productId,
			AdminProductUpdateRequest request) {
		Product product = getProduct(productId);
		AdminProductRequest details = request.product();
		String slug = details.slug().trim();
		if (productRepository.existsBySlugAndIdNot(slug, productId)) {
			throw conflict("A product already uses this URL slug.");
		}
		ProductCategory category = getCategory(details.categorySlug().trim());
		if (request.status() == ProductStatus.ACTIVE
				&& variantRepository.findAllByProduct_IdAndActiveTrueOrderBySkuAsc(productId).isEmpty()) {
			throw conflict("Add at least one active product option before publishing this product.");
		}
		product.updateDetails(
			category,
			slug,
			details.name().trim(),
			details.description().trim(),
			request.status());
		return toResponse(product, variantRepository.findAllByProduct_IdOrderBySkuAsc(productId));
	}

	@Transactional
	public AdminProductResponse addVariant(
			UUID productId,
			AdminProductVariantRequest request) {
		Product product = getProduct(productId);
		String sku = request.sku().trim();
		if (variantRepository.existsBySku(sku)) {
			throw conflict("A product option already uses this SKU.");
		}
		ProductVariant variant = new ProductVariant(
			product,
			sku,
			trimToNull(request.sizeLabel()),
			trimToNull(request.colorName()),
			request.priceKes(),
			request.stockOnHand(),
			request.preorderEnabled());
		variant.updateUnitCostKes(request.unitCostKes());
		if (!request.active()) {
			variant.updateDetails(
				sku,
				trimToNull(request.sizeLabel()),
				trimToNull(request.colorName()),
				request.priceKes(),
				request.stockOnHand(),
				request.preorderEnabled(),
				false);
		}
		variantRepository.save(variant);
		return toResponse(
			product,
			variantRepository.findAllByProduct_IdOrderBySkuAsc(productId));
	}

	@Transactional
	public AdminProductResponse updateVariant(
			UUID productId,
			UUID variantId,
			AdminProductVariantRequest request) {
		Product product = getProduct(productId);
		ProductVariant variant = variantRepository.findAllByIdInForUpdate(List.of(variantId))
			.stream()
			.findFirst()
			.filter(candidate -> candidate.getProduct().getId().equals(productId))
			.orElseThrow(() -> new ResponseStatusException(
				HttpStatus.NOT_FOUND,
				"Product option not found"));
		String sku = request.sku().trim();
		if (variantRepository.existsBySkuAndIdNot(sku, variantId)) {
			throw conflict("A product option already uses this SKU.");
		}
		if (product.getStatus() == ProductStatus.ACTIVE
				&& variant.isActive()
				&& !request.active()
				&& variantRepository.findAllByProduct_IdAndActiveTrueOrderBySkuAsc(productId).size() == 1) {
			throw conflict("An active product must have at least one active option.");
		}
		variant.updateDetails(
			sku,
			trimToNull(request.sizeLabel()),
			trimToNull(request.colorName()),
			request.priceKes(),
			request.stockOnHand(),
			request.preorderEnabled(),
			request.active());
		variant.updateUnitCostKes(request.unitCostKes());
		return toResponse(product, variantRepository.findAllByProduct_IdOrderBySkuAsc(productId));
	}

	private Product getProduct(UUID productId) {
		return productRepository.findById(productId)
			.orElseThrow(() -> new ResponseStatusException(
				HttpStatus.NOT_FOUND,
				"Product not found"));
	}

	private ProductCategory getCategory(String categorySlug) {
		return categoryRepository.findBySlugAndActiveTrue(categorySlug)
			.orElseThrow(() -> new ResponseStatusException(
				HttpStatus.NOT_FOUND,
				"Active product category not found"));
	}

	private AdminProductResponse toResponse(Product product, List<ProductVariant> variants) {
		ProductCategory category = product.getCategory();
		return new AdminProductResponse(
			product.getId(),
			product.getSlug(),
			product.getName(),
			product.getDescription(),
			product.getStatus(),
			new CategoryResponse(
				category.getId(),
				category.getSlug(),
				category.getName(),
				category.getDisplayOrder()),
			variants.stream().map(this::toVariantResponse).toList());
	}

	private AdminProductVariantResponse toVariantResponse(ProductVariant variant) {
		return new AdminProductVariantResponse(
			variant.getId(),
			variant.getSku(),
			variant.getSizeLabel(),
			variant.getColorName(),
			variant.getPriceKes(),
			variant.getUnitCostKes(),
			variant.getStockOnHand(),
			variant.isPreorderEnabled(),
			variant.isActive());
	}

	private String trimToNull(String value) {
		return value == null || value.isBlank() ? null : value.trim();
	}

	private ResponseStatusException conflict(String message) {
		return new ResponseStatusException(HttpStatus.CONFLICT, message);
	}
}
