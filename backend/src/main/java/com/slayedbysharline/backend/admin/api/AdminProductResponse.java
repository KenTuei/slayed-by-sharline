package com.slayedbysharline.backend.admin.api;

import java.util.List;
import java.util.UUID;

import com.slayedbysharline.backend.catalogue.api.CategoryResponse;
import com.slayedbysharline.backend.catalogue.domain.ProductStatus;

public record AdminProductResponse(
		UUID id,
		String slug,
		String name,
		String description,
		ProductStatus status,
		CategoryResponse category,
		List<AdminProductVariantResponse> variants) {
}
