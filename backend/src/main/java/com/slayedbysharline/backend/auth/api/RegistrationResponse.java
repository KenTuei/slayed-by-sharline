package com.slayedbysharline.backend.auth.api;

import java.util.List;
import java.util.UUID;

import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.domain.UserRole;

public record RegistrationResponse(
		UUID id,
		String fullName,
		String email,
		String phoneNumber,
		boolean emailVerified,
		boolean verificationEmailSent,
		List<UserRole> roles) {

	public static RegistrationResponse from(UserAccount account, boolean verificationEmailSent) {
		return new RegistrationResponse(
			account.getId(),
			account.getFullName(),
			account.getEmail(),
			account.getPhoneNumber(),
			account.isEmailVerified(),
			verificationEmailSent,
			account.getRoles().stream().sorted().toList());
	}
}
