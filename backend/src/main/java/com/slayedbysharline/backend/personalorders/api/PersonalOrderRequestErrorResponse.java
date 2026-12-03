package com.slayedbysharline.backend.personalorders.api;

import java.util.Map;

public record PersonalOrderRequestErrorResponse(
		String message,
		Map<String, String> fieldErrors) {
}
