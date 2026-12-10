package com.slayedbysharline.backend.admin.api;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AdminProductVariantRequest(
		@NotBlank @Size(max = 100) String sku,
		@Size(max = 50) String sizeLabel,
		@Size(max = 80) String colorName,
		@NotNull @DecimalMin("0.01") @Digits(integer = 10, fraction = 2) BigDecimal priceKes,
		@DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal unitCostKes,
		@Min(0) int stockOnHand,
		boolean preorderEnabled,
		boolean active,
		@Size(max = 300) String stockAdjustmentReason) {

	public AdminProductVariantRequest(
			String sku,
			String sizeLabel,
			String colorName,
			BigDecimal priceKes,
			int stockOnHand,
			boolean preorderEnabled,
			boolean active) {
		this(sku, sizeLabel, colorName, priceKes, null, stockOnHand, preorderEnabled, active, null);
	}

	public AdminProductVariantRequest(String sku, String sizeLabel, String colorName,
			BigDecimal priceKes, BigDecimal unitCostKes, int stockOnHand,
			boolean preorderEnabled, boolean active) {
		this(sku, sizeLabel, colorName, priceKes, unitCostKes, stockOnHand, preorderEnabled, active, null);
	}
}
