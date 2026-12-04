package com.slayedbysharline.backend.auth.service;

import java.util.Locale;
import java.util.UUID;

import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.slayedbysharline.backend.auth.api.RegisterRequest;
import com.slayedbysharline.backend.auth.api.ChangePasswordRequest;
import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.domain.UserRole;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;

@Service
public class AuthService {

	private final AuthenticationManager authenticationManager;
	private final PasswordEncoder passwordEncoder;
	private final UserAccountRepository userAccountRepository;

	public AuthService(
			AuthenticationManager authenticationManager,
			PasswordEncoder passwordEncoder,
			UserAccountRepository userAccountRepository) {
		this.authenticationManager = authenticationManager;
		this.passwordEncoder = passwordEncoder;
		this.userAccountRepository = userAccountRepository;
	}

	@Transactional
	public UserAccount register(RegisterRequest request) {
		String email = normalizeEmail(request.email());
		if (userAccountRepository.existsByEmail(email)) {
			throw new EmailAlreadyRegisteredException();
		}

		UserAccount account = new UserAccount(
			request.fullName().trim(),
			email,
			passwordEncoder.encode(request.password()),
			UserRole.CUSTOMER);
		try {
			return userAccountRepository.saveAndFlush(account);
		}
		catch (DataIntegrityViolationException exception) {
			if (isEmailUniqueViolation(exception)) {
				throw new EmailAlreadyRegisteredException();
			}
			throw exception;
		}
	}

	@Transactional(readOnly = true)
	public UserAccount authenticate(String email, String password) {
		String normalizedEmail = normalizeEmail(email);
		Authentication authentication = authenticationManager.authenticate(
			UsernamePasswordAuthenticationToken.unauthenticated(normalizedEmail, password));
		return userAccountRepository.findByEmail(authentication.getName())
			.orElseThrow(() -> new IllegalStateException("Authenticated account could not be loaded."));
	}

	@Transactional
	public UserAccount changePassword(UUID accountId, ChangePasswordRequest request) {
		UserAccount account = userAccountRepository.findByIdForUpdate(accountId)
			.orElseThrow(() -> new PasswordChangeException(
				"Your account could not be found.",
				HttpStatus.UNAUTHORIZED));
		if (!passwordEncoder.matches(request.currentPassword(), account.getPasswordHash())) {
			throw new PasswordChangeException(
				"Your current password is incorrect.",
				HttpStatus.UNAUTHORIZED);
		}
		if (passwordEncoder.matches(request.newPassword(), account.getPasswordHash())) {
			throw new PasswordChangeException(
				"Choose a new password that is different from your current password.",
				HttpStatus.BAD_REQUEST);
		}
		account.changePassword(passwordEncoder.encode(request.newPassword()));
		return account;
	}

	private String normalizeEmail(String email) {
		return email.trim().toLowerCase(Locale.ROOT);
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
