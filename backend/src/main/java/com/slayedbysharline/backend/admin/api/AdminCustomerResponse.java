package com.slayedbysharline.backend.admin.api;

import java.time.Instant;
import java.util.UUID;

public record AdminCustomerResponse(
	UUID id,
	String fullName,
	String email,
	boolean enabled,
	Instant registeredAt) {
}
