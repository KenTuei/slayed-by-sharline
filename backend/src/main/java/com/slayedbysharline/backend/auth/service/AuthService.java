package com.slayedbysharline.backend.auth.service;

import java.util.Locale;
import java.util.UUID;

import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.authentication.BadCredentialsException;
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
	@org.springframework.beans.factory.annotation.Autowired private EmailVerificationService emailVerificationService;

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
		String phone = normalizeKenyanPhone(request.phoneNumber());
		if (userAccountRepository.existsByPhoneNumber(phone)) throw new PhoneNumberException(HttpStatus.CONFLICT, "This phone number is already registered.");

		UserAccount account = new UserAccount(
			request.fullName().trim(),
			email,
			passwordEncoder.encode(request.password()),
			UserRole.CUSTOMER);
		account.setPhoneNumber(phone);
		try {
			return userAccountRepository.saveAndFlush(account);
		}
		catch (DataIntegrityViolationException exception) {
			if (isPhoneUniqueViolation(exception)) throw new PhoneNumberException(HttpStatus.CONFLICT, "This phone number is already registered.");
			if (isEmailUniqueViolation(exception)) {
				throw new EmailAlreadyRegisteredException();
			}
			throw exception;
		}
	}

	private boolean isPhoneUniqueViolation(DataIntegrityViolationException exception) {
		Throwable cause=exception; while(cause!=null){ if(cause instanceof ConstraintViolationException violation && "user_accounts_phone_number_unique".equals(violation.getConstraintName())) return true; cause=cause.getCause(); } return false;
	}

	private String normalizeKenyanPhone(String value) {
		String digits = value.trim().replaceAll("[\\s()-]", "");
		if (digits.matches("07[0-9]{8}")) return "+254" + digits.substring(1);
		if (digits.matches("01[0-9]{8}")) return "+254" + digits.substring(1);
		if (digits.matches("254[17][0-9]{8}")) return "+" + digits;
		if (digits.matches("\\+254[17][0-9]{8}")) return digits;
		throw new PhoneNumberException(HttpStatus.BAD_REQUEST, "Enter a valid Kenyan mobile number.");
	}

	@Transactional(readOnly = true)
	public UserAccount authenticate(String identifier, String password) {
		String normalizedEmail = resolveLoginEmail(identifier);
		Authentication authentication = authenticationManager.authenticate(
			UsernamePasswordAuthenticationToken.unauthenticated(normalizedEmail, password));
		return userAccountRepository.findByEmail(authentication.getName())
			.orElseThrow(() -> new IllegalStateException("Authenticated account could not be loaded."));
	}

	private String resolveLoginEmail(String identifier) {
		String candidate = identifier == null ? "" : identifier.trim();
		if (candidate.contains("@")) return normalizeEmail(candidate);
		try {
			String phone = normalizeKenyanPhone(candidate);
			return userAccountRepository.findByPhoneNumber(phone).map(UserAccount::getEmail)
				.orElseThrow(() -> new BadCredentialsException("Invalid credentials."));
		} catch (IllegalArgumentException exception) {
			throw new BadCredentialsException("Invalid credentials.");
		}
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
