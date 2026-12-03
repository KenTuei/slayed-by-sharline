package com.slayedbysharline.backend.cart.api;

import java.util.UUID;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record CartItemRequest(
	@NotNull UUID variantId,
	@Min(1) @Max(99) int quantity) {
}
