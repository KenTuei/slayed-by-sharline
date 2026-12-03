package com.slayedbysharline.backend.catalogue.api;

import java.math.BigDecimal;
import java.util.UUID;

public record ProductSummaryResponse(
		UUID id,
		String slug,
		String name,
		CategoryResponse category,
		BigDecimal priceFromKes,
		ProductImageResponse primaryImage,
		boolean readyStockAvailable,
		boolean preorderAvailable) {
}
