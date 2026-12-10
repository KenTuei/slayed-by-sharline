package com.slayedbysharline.backend.catalogue.api;

import java.util.List;

public record ProductDetailResponse(
		ProductSummaryResponse product,
		String description,
		String material,
		String productColour,
		String design,
		String fit,
		String occasion,
		String careInstructions,
		List<ProductImageResponse> images,
		List<ProductVariantResponse> variants) {
	public ProductDetailResponse(ProductSummaryResponse product, String description,
			List<ProductImageResponse> images, List<ProductVariantResponse> variants) {
		this(product, description, null, null, null, null, null, null, images, variants);
	}
}
