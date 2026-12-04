package com.slayedbysharline.backend.admin.api;

public record AdminOverviewResponse(
	long activeProductCount,
	long draftProductCount,
	long inactiveProductCount,
	long availableReadyStockUnits,
	long ordersAwaitingConfirmationCount,
	long personalOrderRequestsCount) {
}
