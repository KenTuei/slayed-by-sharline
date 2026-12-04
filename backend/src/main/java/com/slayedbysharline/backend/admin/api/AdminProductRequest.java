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
		@NotBlank @Size(max = 80) String categorySlug) {
}
