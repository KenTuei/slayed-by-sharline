package com.slayedbysharline.backend.admin.api;

import java.util.UUID;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

public record AdminProductVariantBulkItemRequest(
		UUID id,
		@NotNull @Valid AdminProductVariantRequest variant) {
}
