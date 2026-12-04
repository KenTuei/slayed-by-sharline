package com.slayedbysharline.backend.admin.api;

import java.time.Instant;
import java.util.UUID;

public record AdminStaffResponse(
	UUID id,
	String fullName,
	String email,
	boolean enabled,
	Instant createdAt) {
}
