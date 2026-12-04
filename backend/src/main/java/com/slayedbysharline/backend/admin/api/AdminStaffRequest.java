package com.slayedbysharline.backend.admin.api;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AdminStaffRequest(
		@NotBlank @Size(max = 150) String fullName,
		@NotBlank @Email @Size(max = 254) String email,
		@NotBlank @Size(min = 12, max = 128) String password) {
}
