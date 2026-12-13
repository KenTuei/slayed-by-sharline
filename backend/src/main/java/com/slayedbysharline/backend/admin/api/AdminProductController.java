package com.slayedbysharline.backend.admin.api;

import java.util.List;
import java.util.UUID;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestParam;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.slayedbysharline.backend.admin.service.AdminProductService;

@RestController
@RequestMapping("/api/admin/products")
public class AdminProductController {

	private final AdminProductService adminProductService;

	public AdminProductController(AdminProductService adminProductService) {
		this.adminProductService = adminProductService;
	}

	@GetMapping
	public List<AdminProductResponse> listProducts() {
		return adminProductService.listProducts();
	}

	@GetMapping("/preview")
	public com.slayedbysharline.backend.catalogue.api.ProductDetailResponse preview(
			@RequestParam String slug) {
		return adminProductService.storefrontPreview(slug);
	}

	@GetMapping("/inventory-settings/low-stock-threshold")
	public int lowStockThreshold() { return adminProductService.lowStockThreshold(); }

	@PatchMapping("/inventory-settings/low-stock-threshold")
	public int updateLowStockThreshold(@Valid @RequestBody LowStockThresholdRequest request) {
		return adminProductService.updateLowStockThreshold(request.threshold());
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public AdminProductResponse createProduct(
			@Valid @RequestBody AdminProductRequest request) {
		return adminProductService.createProduct(request);
	}

	@PostMapping("/bulk")
	@ResponseStatus(HttpStatus.CREATED)
	public AdminProductResponse createProductWithVariants(
			@AuthenticationPrincipal Jwt jwt,
			@Valid @RequestBody AdminBulkProductCreateRequest request) {
		return adminProductService.createProductWithVariants(request,
			UUID.fromString(jwt.getSubject()));
	}

	@PutMapping("/{productId}")
	public AdminProductResponse updateProduct(
			@PathVariable UUID productId,
			@Valid @RequestBody AdminProductUpdateRequest request) {
		return adminProductService.updateProduct(productId, request);
	}

	@PostMapping("/{productId}/variants")
	@ResponseStatus(HttpStatus.CREATED)
	public AdminProductResponse addVariant(
			@AuthenticationPrincipal Jwt jwt,
			@PathVariable UUID productId,
			@Valid @RequestBody AdminProductVariantRequest request) {
		return adminProductService.addVariant(productId, request, UUID.fromString(jwt.getSubject()));
	}

	@PutMapping("/{productId}/variants/{variantId}")
	public AdminProductResponse updateVariant(
			@AuthenticationPrincipal Jwt jwt,
			@PathVariable UUID productId,
			@PathVariable UUID variantId,
			@Valid @RequestBody AdminProductVariantRequest request) {
		return adminProductService.updateVariant(productId, variantId, request, UUID.fromString(jwt.getSubject()));
	}

	@PutMapping("/{productId}/variants/bulk")
	public AdminProductResponse updateVariantsInBulk(
			@AuthenticationPrincipal Jwt jwt,
			@PathVariable UUID productId,
			@Valid @RequestBody AdminProductVariantBulkUpdateRequest request) {
		return adminProductService.updateVariantsInBulk(productId, request,
			UUID.fromString(jwt.getSubject()));
	}
}
