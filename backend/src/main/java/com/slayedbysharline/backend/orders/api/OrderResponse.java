package com.slayedbysharline.backend.orders.api;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import com.slayedbysharline.backend.orders.domain.CustomerOrderStatus;

public record OrderResponse(
	String orderReference,
	CustomerOrderStatus status,
	Instant createdAt,
	Instant deliveredAt,
	String customerName,
	String customerEmail,
	String customerPhone,
	String streetAddress,
	String areaEstate,
	String buildingOrLandmark,
	BigDecimal itemSubtotalKes,
	BigDecimal deliveryFeeKes,
	BigDecimal orderTotalKes,
	List<OrderItemResponse> items) {
}
