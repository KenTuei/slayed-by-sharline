package com.slayedbysharline.backend.auth.security;

import java.util.Locale;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.domain.UserRole;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;

@Component
public class InitialAdminAccountInitializer implements ApplicationRunner {

	private final UserAccountRepository userAccountRepository;
	private final PasswordEncoder passwordEncoder;
	private final String fullName;
	private final String email;
	private final String password;

	public InitialAdminAccountInitializer(
			UserAccountRepository userAccountRepository,
			PasswordEncoder passwordEncoder,
			@Value("${app.auth.bootstrap-admin.full-name:Store Administrator}") String fullName,
			@Value("${app.auth.bootstrap-admin.email:}") String email,
			@Value("${app.auth.bootstrap-admin.password:}") String password) {
		this.userAccountRepository = userAccountRepository;
		this.passwordEncoder = passwordEncoder;
		this.fullName = fullName;
		this.email = email;
		this.password = password;
	}

	@Override
	@Transactional
	public void run(ApplicationArguments arguments) {
		if (email.isBlank() && password.isBlank()) {
			return;
		}
		if (email.isBlank() || password.isBlank()) {
			throw new IllegalStateException(
				"Both INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD must be provided together.");
		}
		if (password.length() < 12 || password.length() > 128) {
			throw new IllegalStateException(
				"INITIAL_ADMIN_PASSWORD must contain between 12 and 128 characters.");
		}

		String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);
		if (normalizedEmail.length() > 254
				|| !normalizedEmail.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")
				|| fullName.isBlank()
				|| fullName.trim().length() > 150) {
			throw new IllegalStateException("Initial admin name or email is invalid.");
		}
		var existingAccount = userAccountRepository.findByEmail(normalizedEmail);
		if (existingAccount.isPresent()) {
			if (!existingAccount.get().getRoles().contains(UserRole.ADMIN)) {
				throw new IllegalStateException(
					"Bootstrap email already belongs to a non-admin account; no role was changed.");
			}
			return;
		}

		UserAccount account = new UserAccount(
			fullName.trim(),
			normalizedEmail,
			passwordEncoder.encode(password),
			UserRole.ADMIN);
		userAccountRepository.saveAndFlush(account);
	}
}
