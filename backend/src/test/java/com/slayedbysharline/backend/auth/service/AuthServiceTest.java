package com.slayedbysharline.backend.auth.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.password.PasswordEncoder;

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
}
