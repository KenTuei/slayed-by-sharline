package com.slayedbysharline.backend.cart.api;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CartPreviewRequest(
	@NotNull @Size(max = 100) List<@Valid CartItemRequest> items) {
}
