package com.slayedbysharline.backend.orders.domain;

import java.util.Optional;

public enum CustomerOrderStatus {
	PENDING_CONFIRMATION,
	CONFIRMED,
	PROCESSING,
	READY_FOR_DISPATCH,
	CANCELLED;

	public Optional<CustomerOrderStatus> nextFulfillmentStatus() {
		return switch (this) {
			case PENDING_CONFIRMATION -> Optional.of(CONFIRMED);
			case CONFIRMED -> Optional.of(PROCESSING);
			case PROCESSING -> Optional.of(READY_FOR_DISPATCH);
			case READY_FOR_DISPATCH, CANCELLED -> Optional.empty();
		};
	}
}
