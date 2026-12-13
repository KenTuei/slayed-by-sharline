package com.slayedbysharline.backend.admin.api;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AdminProductVariantBulkUpdateRequest(
		@NotNull @Size(max = 500) List<@Valid AdminProductVariantBulkItemRequest> variants) {
}
