package com.slayedbysharline.backend.catalogue.api;

import java.util.List;

public record ProductDetailResponse(
		ProductSummaryResponse product,
		String description,
		List<ProductImageResponse> images,
		List<ProductVariantResponse> variants) {
}
