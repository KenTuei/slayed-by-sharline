package com.slayedbysharline.backend.admin.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AdminProductRequest(
		@NotBlank @Size(max = 200) String name,
		@NotBlank
		@Size(max = 180)
		@Pattern(regexp = "^[a-z0-9]+(-[a-z0-9]+)*$")
		String slug,
		@NotBlank @Size(max = 5000) String description,
		@NotBlank @Size(max = 80) String categorySlug,
		@Size(max = 500) String shortDescription,
		@Size(max = 120) String material,
		@Size(max = 120) String productColour,
		@Size(max = 160) String design,
		@Size(max = 160) String fit,
		@Size(max = 160) String occasion,
		@Size(max = 1000) String careInstructions,
		boolean newArrival,
		boolean featured,
		boolean storefrontVisible) {

	public AdminProductRequest(String name, String slug, String description, String categorySlug) {
		this(name, slug, description, categorySlug, null, null, null, null, null, null, null,
			false, false, true);
	}
}
