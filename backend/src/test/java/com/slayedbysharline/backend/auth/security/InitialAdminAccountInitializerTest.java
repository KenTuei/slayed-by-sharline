package com.slayedbysharline.backend.auth.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.domain.UserRole;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;

@ExtendWith(MockitoExtension.class)
class InitialAdminAccountInitializerTest {

	@Mock
	private UserAccountRepository userAccountRepository;

	@Mock
	private PasswordEncoder passwordEncoder;

	@Test
	void configuredBootstrapCreatesAnAdminOnlyWhenEmailIsUnclaimed() {
		when(userAccountRepository.findByEmail("admin@example.com")).thenReturn(Optional.empty());
		when(passwordEncoder.encode("an-initial-admin-password")).thenReturn("encoded-password");

		InitialAdminAccountInitializer initializer = new InitialAdminAccountInitializer(
			userAccountRepository,
			passwordEncoder,
			"Store Administrator",
			"ADMIN@example.com",
			"an-initial-admin-password");
		initializer.run(new DefaultApplicationArguments(new String[0]));

		ArgumentCaptor<UserAccount> accountCaptor = ArgumentCaptor.forClass(UserAccount.class);
		verify(userAccountRepository).saveAndFlush(accountCaptor.capture());
		assertThat(accountCaptor.getValue().getRoles()).containsExactly(UserRole.ADMIN);
		assertThat(accountCaptor.getValue().getEmail()).isEqualTo("admin@example.com");
	}

	@Test
	void bootstrapDoesNotPromoteAnExistingCustomer() {
		UserAccount customer = new UserAccount(
			"Customer",
			"admin@example.com",
			"encoded",
			UserRole.CUSTOMER);
		when(userAccountRepository.findByEmail("admin@example.com"))
			.thenReturn(Optional.of(customer));

		InitialAdminAccountInitializer initializer = new InitialAdminAccountInitializer(
			userAccountRepository,
			passwordEncoder,
			"Store Administrator",
			"admin@example.com",
			"an-initial-admin-password");

		assertThrows(
			IllegalStateException.class,
			() -> initializer.run(new DefaultApplicationArguments(new String[0])));
		verify(userAccountRepository, never()).saveAndFlush(any(UserAccount.class));
	}
}
