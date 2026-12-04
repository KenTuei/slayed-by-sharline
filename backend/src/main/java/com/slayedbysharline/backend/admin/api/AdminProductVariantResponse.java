package com.slayedbysharline.backend.admin.api;

import java.math.BigDecimal;
import java.util.UUID;

public record AdminProductVariantResponse(
		UUID id,
		String sku,
		String sizeLabel,
		String colorName,
		BigDecimal priceKes,
		BigDecimal unitCostKes,
		int stockOnHand,
		boolean preorderEnabled,
		boolean active) {
}
