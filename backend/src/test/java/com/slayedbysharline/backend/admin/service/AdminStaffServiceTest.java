package com.slayedbysharline.backend.admin.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.slayedbysharline.backend.admin.api.AdminStaffRequest;
import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.domain.UserRole;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;

class AdminStaffServiceTest {

	private PasswordEncoder passwordEncoder;
	private UserAccountRepository userAccountRepository;
	private AdminStaffService adminStaffService;

	@BeforeEach
	void setUp() {
		passwordEncoder = mock(PasswordEncoder.class);
		userAccountRepository = mock(UserAccountRepository.class);
		adminStaffService = new AdminStaffService(passwordEncoder, userAccountRepository);
	}

	@Test
	void createsAnOperationsAccountWithNormalizedEmailAndEncodedPassword() {
		when(userAccountRepository.existsByEmail("staff@example.test")).thenReturn(false);
		when(passwordEncoder.encode("an-initial-password")).thenReturn("encoded-password");
		when(userAccountRepository.saveAndFlush(any(UserAccount.class)))
			.thenAnswer(invocation -> invocation.getArgument(0));

		var response = adminStaffService.createStaff(new AdminStaffRequest(
			"  Operations Staff  ",
			" STAFF@EXAMPLE.TEST ",
			"an-initial-password"));

		assertThat(response.fullName()).isEqualTo("Operations Staff");
		assertThat(response.email()).isEqualTo("staff@example.test");
		verify(userAccountRepository).saveAndFlush(org.mockito.ArgumentMatchers.argThat(account ->
			account.getRoles().contains(UserRole.OPERATIONS)
				&& account.getPasswordHash().equals("encoded-password")));
	}
}
