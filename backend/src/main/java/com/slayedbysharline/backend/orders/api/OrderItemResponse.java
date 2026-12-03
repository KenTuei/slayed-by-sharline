package com.slayedbysharline.backend.orders.api;

import java.math.BigDecimal;

import com.slayedbysharline.backend.orders.domain.OrderFulfillmentType;

public record OrderItemResponse(
	String productName,
	String sku,
	String sizeLabel,
	String colorName,
	OrderFulfillmentType fulfillmentType,
	int quantity,
	BigDecimal unitPriceKes,
	BigDecimal lineTotalKes) {
}
