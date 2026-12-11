package com.slayedbysharline.backend.auth.api;

import java.util.List;
import java.util.UUID;

import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.domain.UserRole;

public record AuthUserResponse(
		UUID id,
		String fullName,
		String email,
		String phoneNumber,
		boolean emailVerified,
		List<UserRole> roles) {

	public static AuthUserResponse from(UserAccount account) {
		return new AuthUserResponse(
			account.getId(),
			account.getFullName(),
			account.getEmail(),
			account.getPhoneNumber(),
			account.isEmailVerified(),
			account.getRoles().stream().sorted().toList());
	}
}
