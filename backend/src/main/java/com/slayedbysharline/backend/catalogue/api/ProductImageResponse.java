package com.slayedbysharline.backend.catalogue.api;

public record ProductImageResponse(
		String location,
		String altText,
		int displayOrder) {
}
