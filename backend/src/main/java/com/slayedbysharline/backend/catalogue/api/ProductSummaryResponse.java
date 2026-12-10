package com.slayedbysharline.backend.catalogue.api;

import java.math.BigDecimal;
import java.util.UUID;

public record ProductSummaryResponse(
		UUID id,
		String slug,
		String name,
		String shortDescription,
		CategoryResponse category,
		BigDecimal priceFromKes,
		ProductImageResponse primaryImage,
		boolean readyStockAvailable,
		boolean preorderAvailable,
		boolean newArrival,
		boolean featured,
		BigDecimal priceFromOriginalKes,
		boolean priceFromOnOffer,
		boolean hasPromotionalVariants,
		Long promotionRevalidateAfterMs,
		BigDecimal promotionalPriceFromKes,
		BigDecimal promotionalPriceFromOriginalKes) {
	public ProductSummaryResponse(UUID id, String slug, String name, String shortDescription,
			CategoryResponse category, BigDecimal priceFromKes, ProductImageResponse primaryImage,
			boolean readyStockAvailable, boolean preorderAvailable, boolean newArrival, boolean featured) {
		this(id, slug, name, shortDescription, category, priceFromKes, primaryImage,
			readyStockAvailable, preorderAvailable, newArrival, featured, priceFromKes,
			false, false, null, null, null);
	}
	public ProductSummaryResponse(java.util.UUID id, String slug, String name,
			CategoryResponse category, BigDecimal priceFromKes, ProductImageResponse primaryImage,
			boolean readyStockAvailable, boolean preorderAvailable) {
		this(id, slug, name, null, category, priceFromKes, primaryImage,
			readyStockAvailable, preorderAvailable, false, false, priceFromKes, false, false, null, null, null);
	}
}
