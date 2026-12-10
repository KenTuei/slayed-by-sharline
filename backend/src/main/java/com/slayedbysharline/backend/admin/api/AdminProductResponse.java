package com.slayedbysharline.backend.admin.api;

import java.util.List;
import java.util.UUID;

import com.slayedbysharline.backend.catalogue.api.CategoryResponse;
import com.slayedbysharline.backend.catalogue.api.ProductImageResponse;
import com.slayedbysharline.backend.catalogue.domain.ProductStatus;
import java.math.BigDecimal;

public record AdminProductResponse(
		UUID id,
		String slug,
		String name,
		String description,
		String shortDescription,
		String material,
		String productColour,
		String design,
		String fit,
		String occasion,
		String careInstructions,
		ProductStatus status,
		boolean newArrival,
		boolean featured,
		boolean storefrontVisible,
		CategoryResponse category,
		List<AdminProductVariantResponse> variants,
		List<ProductImageResponse> images,
		BigDecimal priceFromKes,
		int totalAvailableStock) {
}
