package com.slayedbysharline.backend.catalogue.api;

import java.math.BigDecimal;
import java.util.UUID;

public record ProductVariantResponse(
		UUID id,
		String sku,
		String sizeLabel,
		String colorName,
		BigDecimal priceKes,
		int stockOnHand,
		boolean active,
		boolean readyStockAvailable,
		boolean preorderAvailable,
		BigDecimal originalPriceKes,
		boolean onOffer,
		Long promotionRevalidateAfterMs) {
	public ProductVariantResponse(UUID id, String sku, String sizeLabel, String colorName,
			BigDecimal priceKes, int stockOnHand, boolean active, boolean readyStockAvailable,
			boolean preorderAvailable) {
		this(id, sku, sizeLabel, colorName, priceKes, stockOnHand, active,
			readyStockAvailable, preorderAvailable, priceKes, false, null);
	}
	public ProductVariantResponse(UUID id, String sku, String sizeLabel, String colorName,
			BigDecimal priceKes, boolean readyStockAvailable, boolean preorderAvailable) {
		this(id, sku, sizeLabel, colorName, priceKes, readyStockAvailable ? 1 : 0,
			true, readyStockAvailable, preorderAvailable, priceKes, false, null);
	}
}
