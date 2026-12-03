package com.slayedbysharline.backend.catalogue.api;

import java.util.UUID;

public record CuratedCombinationResponse(
		UUID id,
		String title,
		String description,
		int displayOrder,
		ProductSummaryResponse shoe,
		ProductSummaryResponse handbag) {
}
