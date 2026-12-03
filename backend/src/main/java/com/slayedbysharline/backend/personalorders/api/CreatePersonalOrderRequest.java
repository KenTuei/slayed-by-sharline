package com.slayedbysharline.backend.personalorders.api;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.hibernate.validator.constraints.URL;

public record CreatePersonalOrderRequest(
		@NotBlank
		@Size(max = 150)
		String fullName,

		@NotBlank
		@Size(max = 32)
		String phoneNumber,

		@Email
		@Size(max = 254)
		String email,

		@NotBlank
		@Size(max = 2000)
		String description,

		@URL
		@Pattern(regexp = "(?i)^https?://\\S+$", message = "must be a valid HTTP or HTTPS URL")
		@Size(max = 2048)
		String referenceUrl) {

	public CreatePersonalOrderRequest {
		fullName = normalizeRequired(fullName);
		phoneNumber = normalizeRequired(phoneNumber);
		email = normalizeOptional(email);
		description = normalizeRequired(description);
		referenceUrl = normalizeOptional(referenceUrl);
	}

	private static String normalizeRequired(String value) {
		return value == null ? null : value.trim();
	}

	private static String normalizeOptional(String value) {
		if (value == null || value.isBlank()) {
			return null;
		}
		return value.trim();
	}
}
