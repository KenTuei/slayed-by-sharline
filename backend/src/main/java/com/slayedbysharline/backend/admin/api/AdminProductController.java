package com.slayedbysharline.backend.admin.api;

import java.util.List;
import java.util.UUID;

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

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public AdminProductResponse createProduct(
			@Valid @RequestBody AdminProductRequest request) {
		return adminProductService.createProduct(request);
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
			@PathVariable UUID productId,
			@Valid @RequestBody AdminProductVariantRequest request) {
		return adminProductService.addVariant(productId, request);
	}

	@PutMapping("/{productId}/variants/{variantId}")
	public AdminProductResponse updateVariant(
			@PathVariable UUID productId,
			@PathVariable UUID variantId,
			@Valid @RequestBody AdminProductVariantRequest request) {
		return adminProductService.updateVariant(productId, variantId, request);
	}
}
