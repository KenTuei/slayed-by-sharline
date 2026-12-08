package com.slayedbysharline.backend.catalogue.api;

import java.util.UUID;

public record ProductImageResponse(
		String location,
		String altText,
		int displayOrder,
		UUID id) {
}
