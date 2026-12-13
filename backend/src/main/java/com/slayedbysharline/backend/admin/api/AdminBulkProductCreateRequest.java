package com.slayedbysharline.backend.admin.api;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AdminBulkProductCreateRequest(
		@NotNull @Valid AdminProductRequest product,
		@NotNull @Size(max = 500) List<@Valid AdminProductVariantRequest> variants) {
}
