package com.slayedbysharline.backend.admin.api;

import java.time.Instant;
import java.util.UUID;

public record AdminPersonalOrderResponse(
	UUID id,
	String fullName,
	String phoneNumber,
	String email,
	String description,
	String referenceUrl,
	Instant submittedAt,
	Instant reviewedAt) {
}
