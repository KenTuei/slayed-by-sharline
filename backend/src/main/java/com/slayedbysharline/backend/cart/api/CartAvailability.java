package com.slayedbysharline.backend.cart.api;

public enum CartAvailability {
	READY_STOCK,
	PREORDER,
	MIXED,
	STOCK_CONFLICT,
	UNAVAILABLE,
	QUANTITY_LIMIT
}
