package com.slayedbysharline.backend.admin.api;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.Valid;

import com.slayedbysharline.backend.catalogue.domain.ProductStatus;

public record AdminProductUpdateRequest(
		@NotNull @Valid AdminProductRequest product,
		@NotNull ProductStatus status) {
}
