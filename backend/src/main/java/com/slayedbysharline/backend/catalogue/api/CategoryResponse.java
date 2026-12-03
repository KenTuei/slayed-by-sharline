package com.slayedbysharline.backend.catalogue.api;

import java.util.UUID;

public record CategoryResponse(
		UUID id,
		String slug,
		String name,
		int displayOrder) {
}
