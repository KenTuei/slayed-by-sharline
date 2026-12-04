package com.slayedbysharline.backend.orders.api;

public record OperationsOverviewResponse(
	long ordersAwaitingConfirmationCount,
	long confirmedOrdersCount,
	long ordersInPreparationCount,
	long ordersReadyForDispatchCount,
	long ordersOutForDeliveryCount,
	long deliveredOrdersCount) {
}
