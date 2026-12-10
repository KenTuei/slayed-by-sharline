package com.slayedbysharline.backend.cart.api;

import java.math.BigDecimal;

public record CartLineResponse(
	String variantId,
	String productSlug,
	String productName,
	String imageLocation,
	String imageAltText,
	String sizeLabel,
	String colorName,
	BigDecimal unitPriceKes,
	int quantity,
	BigDecimal lineTotalKes,
	int readyStockQuantity,
	int preorderQuantity,
	CartAvailability availability,
		String message,
		Long promotionRevalidateAfterMs) {
	public CartLineResponse(String variantId, String productSlug, String productName,
			String imageLocation, String imageAltText, String sizeLabel, String colorName,
			BigDecimal unitPriceKes, int quantity, BigDecimal lineTotalKes,
			int readyStockQuantity, int preorderQuantity, CartAvailability availability,
			String message) {
		this(variantId, productSlug, productName, imageLocation, imageAltText, sizeLabel,
			colorName, unitPriceKes, quantity, lineTotalKes, readyStockQuantity,
			preorderQuantity, availability, message, null);
	}
}
