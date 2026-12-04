package com.slayedbysharline.backend.auth.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.http.HttpStatus;

import com.slayedbysharline.backend.auth.api.ChangePasswordRequest;
import com.slayedbysharline.backend.auth.api.RegisterRequest;
import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.domain.UserRole;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

	@Mock
	private AuthenticationManager authenticationManager;

	@Mock
	private PasswordEncoder passwordEncoder;

	@Mock
	private UserAccountRepository userAccountRepository;

	@InjectMocks
	private AuthService authService;

	@Test
	void registrationNormalizesEmailAndAlwaysAssignsCustomerRole() {
		when(userAccountRepository.existsByEmail("amina@example.com")).thenReturn(false);
		when(passwordEncoder.encode("a-secure-password")).thenReturn("encoded-password");
		when(userAccountRepository.saveAndFlush(any(UserAccount.class)))
			.thenAnswer(invocation -> invocation.getArgument(0));

		UserAccount account = authService.register(new RegisterRequest(
			" Amina Customer ",
			" AMINA@Example.com ",
			"a-secure-password"));

		assertEquals("Amina Customer", account.getFullName());
		assertEquals("amina@example.com", account.getEmail());
		assertEquals("encoded-password", account.getPasswordHash());
		assertEquals(java.util.Set.of(UserRole.CUSTOMER), account.getRoles());
	}

	@Test
	void registrationRejectsAnExistingEmailWithoutSaving() {
		when(userAccountRepository.existsByEmail("amina@example.com")).thenReturn(true);

		assertThrows(
			EmailAlreadyRegisteredException.class,
			() -> authService.register(new RegisterRequest(
				"Amina Customer",
				"amina@example.com",
				"a-secure-password")));

		verify(userAccountRepository, never()).saveAndFlush(any(UserAccount.class));
		verify(passwordEncoder, never()).encode(any());
	}

	@Test
	void passwordChangeVerifiesCurrentPasswordAndRevokesExistingTokens() {
		UUID accountId = UUID.randomUUID();
		UserAccount account = new UserAccount(
			"Operations",
			"operations@example.com",
			"current-hash",
			UserRole.OPERATIONS);
		when(userAccountRepository.findByIdForUpdate(accountId)).thenReturn(Optional.of(account));
		when(passwordEncoder.matches("current-password", "current-hash")).thenReturn(true);
		when(passwordEncoder.matches("new-secure-password", "current-hash")).thenReturn(false);
		when(passwordEncoder.encode("new-secure-password")).thenReturn("new-hash");

		UserAccount changed = authService.changePassword(accountId, new ChangePasswordRequest(
			"current-password",
			"new-secure-password"));

		assertEquals("new-hash", changed.getPasswordHash());
		assertEquals(1, changed.getAuthVersion());
	}

	@Test
	void passwordChangeRejectsAnIncorrectCurrentPassword() {
		UUID accountId = UUID.randomUUID();
		UserAccount account = new UserAccount(
			"Operations",
			"operations@example.com",
			"current-hash",
			UserRole.OPERATIONS);
		when(userAccountRepository.findByIdForUpdate(accountId)).thenReturn(Optional.of(account));
		when(passwordEncoder.matches("incorrect", "current-hash")).thenReturn(false);

		PasswordChangeException exception = assertThrows(
			PasswordChangeException.class,
			() -> authService.changePassword(
				accountId,
				new ChangePasswordRequest("incorrect", "new-secure-password")));

		assertEquals(HttpStatus.UNAUTHORIZED, exception.getStatus());
		assertEquals(0, account.getAuthVersion());
	}
}
