package com.slayedbysharline.backend.orders.api;

import com.slayedbysharline.backend.orders.domain.CustomerOrder;

public final class OrderResponseMapper {

	private OrderResponseMapper() {
	}

	public static OrderResponse toResponse(CustomerOrder order) {
		return new OrderResponse(
			order.getOrderReference(),
			order.getStatus(),
			order.getCreatedAt(),
			order.getDeliveredAt(),
			order.getCustomerName(),
			order.getCustomerEmail(),
			order.getCustomerPhone(),
			order.getStreetAddress(),
			order.getAreaEstate(),
			order.getBuildingOrLandmark(),
			order.getItemSubtotalKes(),
			order.getDeliveryFeeKes(),
			order.getOrderTotalKes(),
			order.getItems().stream()
				.map(item -> new OrderItemResponse(
					item.getProductName(),
					item.getSku(),
					item.getSizeLabel(),
					item.getColorName(),
					item.getFulfillmentType(),
					item.getQuantity(),
					item.getUnitPriceKes(),
					item.getLineTotalKes()))
				.toList());
	}
}
