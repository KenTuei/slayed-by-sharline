package com.slayedbysharline.backend.catalogue.api;

import java.math.BigDecimal;
import java.util.UUID;

public record ProductVariantResponse(
		UUID id,
		String sku,
		String sizeLabel,
		String colorName,
		BigDecimal priceKes,
		boolean readyStockAvailable,
		boolean preorderAvailable) {
}
