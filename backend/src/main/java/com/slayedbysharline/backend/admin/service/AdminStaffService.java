package com.slayedbysharline.backend.admin.service;

import java.util.List;
import java.util.Locale;

import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.slayedbysharline.backend.admin.api.AdminStaffRequest;
import com.slayedbysharline.backend.admin.api.AdminStaffResponse;
import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.domain.UserRole;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;

@Service
public class AdminStaffService {

	private final PasswordEncoder passwordEncoder;
	private final UserAccountRepository userAccountRepository;

	public AdminStaffService(
			PasswordEncoder passwordEncoder,
			UserAccountRepository userAccountRepository) {
		this.passwordEncoder = passwordEncoder;
		this.userAccountRepository = userAccountRepository;
	}

	@Transactional(readOnly = true)
	public List<AdminStaffResponse> listStaff() {
		return userAccountRepository.findAllByRolesContainingOrderByCreatedAtDesc(UserRole.OPERATIONS)
			.stream()
			.map(AdminStaffService::toResponse)
			.toList();
	}

	@Transactional
	public AdminStaffResponse createStaff(AdminStaffRequest request) {
		String email = request.email().trim().toLowerCase(Locale.ROOT);
		if (userAccountRepository.existsByEmail(email)) {
			throw emailConflict();
		}

		UserAccount account = new UserAccount(
			request.fullName().trim(),
			email,
			passwordEncoder.encode(request.password()),
			UserRole.OPERATIONS);
		try {
			return toResponse(userAccountRepository.saveAndFlush(account));
		}
		catch (DataIntegrityViolationException exception) {
			if (isEmailUniqueViolation(exception)) {
				throw emailConflict();
			}
			throw exception;
		}
	}

	private static AdminStaffResponse toResponse(UserAccount account) {
		return new AdminStaffResponse(
			account.getId(),
			account.getFullName(),
			account.getEmail(),
			account.isEnabled(),
			account.getCreatedAt());
	}

	private ResponseStatusException emailConflict() {
		return new ResponseStatusException(
			HttpStatus.CONFLICT,
			"An account already uses this email address.");
	}

	private boolean isEmailUniqueViolation(DataIntegrityViolationException exception) {
		Throwable cause = exception;
		while (cause != null) {
			if (cause instanceof ConstraintViolationException constraintViolation) {
				return "user_accounts_email_unique".equals(constraintViolation.getConstraintName());
			}
			cause = cause.getCause();
		}
		return false;
	}
}
