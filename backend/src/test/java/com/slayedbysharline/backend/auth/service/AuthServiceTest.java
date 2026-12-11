package com.slayedbysharline.backend.auth.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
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
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;

import com.slayedbysharline.backend.auth.api.ChangePasswordRequest;
import com.slayedbysharline.backend.auth.api.RegisterRequest;
import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.domain.UserRole;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

	@Test void loginAcceptsEmailAndKeepsStaffEmailAuthentication() {
		UserAccount staff=new UserAccount("Ops","ops@example.com","hash",UserRole.OPERATIONS);
		Authentication authenticated=org.mockito.Mockito.mock(Authentication.class); when(authenticated.getName()).thenReturn("ops@example.com");
		when(authenticationManager.authenticate(any())).thenReturn(authenticated);
		when(userAccountRepository.findByEmail("ops@example.com")).thenReturn(Optional.of(staff));
		assertEquals(staff,authService.authenticate(" OPS@example.com ","secret"));
	}

	@org.junit.jupiter.params.ParameterizedTest
	@org.junit.jupiter.params.provider.ValueSource(strings={"0712345678","+254712345678","254712345678","0112345678"})
	void loginAcceptsKenyanPhoneFormats(String phone) {
		String normalized=phone.startsWith("01")||phone.startsWith("011") ? "+254112345678" : "+254712345678";
		UserAccount customer=new UserAccount("Amina","amina@example.com","hash",UserRole.CUSTOMER); Authentication authenticated=org.mockito.Mockito.mock(Authentication.class); when(authenticated.getName()).thenReturn("amina@example.com");
		when(userAccountRepository.findByPhoneNumber(normalized)).thenReturn(Optional.of(customer)); when(authenticationManager.authenticate(any())).thenReturn(authenticated); when(userAccountRepository.findByEmail("amina@example.com")).thenReturn(Optional.of(customer));
		assertEquals(customer,authService.authenticate(phone,"secret"));
	}

	@Test void unknownOrInvalidPhoneUsesGenericAuthenticationFailure() {
		assertEquals("Invalid credentials.",assertThrows(BadCredentialsException.class,()->authService.authenticate("0999999999","x")).getMessage());
	}

	@Test void incorrectPasswordAndDisabledAccountsRemainAuthenticationManagerDecisions() {
		when(authenticationManager.authenticate(any())).thenThrow(new BadCredentialsException("bad"));
		assertThrows(BadCredentialsException.class,()->authService.authenticate("staff@example.com","wrong"));
		org.mockito.Mockito.reset(authenticationManager);
		when(authenticationManager.authenticate(any())).thenThrow(new DisabledException("disabled"));
		assertThrows(DisabledException.class,()->authService.authenticate("staff@example.com","secret"));
	}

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
		when(userAccountRepository.existsByPhoneNumber("+254712345678")).thenReturn(false);
		when(passwordEncoder.encode("a-secure-password")).thenReturn("encoded-password");
		when(userAccountRepository.saveAndFlush(any(UserAccount.class)))
			.thenAnswer(invocation -> invocation.getArgument(0));

		UserAccount account = authService.register(new RegisterRequest(
			" Amina Customer ",
			" AMINA@Example.com ",
			"0712345678",
			"a-secure-password"));

		assertEquals("Amina Customer", account.getFullName());
		assertEquals("amina@example.com", account.getEmail());
		assertEquals("+254712345678", account.getPhoneNumber());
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
				"0712345678",
				"a-secure-password")));

		verify(userAccountRepository, never()).saveAndFlush(any(UserAccount.class));
		verify(passwordEncoder, never()).encode(any());
	}

	@Test void registrationRejectsDuplicatePhone() {
		when(userAccountRepository.existsByEmail("new@example.com")).thenReturn(false);
		when(userAccountRepository.existsByPhoneNumber("+254712345678")).thenReturn(true);
		assertThrows(IllegalArgumentException.class, () -> authService.register(new RegisterRequest("New", "new@example.com", "0712345678", "a-secure-password")));
		verify(userAccountRepository, never()).saveAndFlush(any());
	}

	@Test void staffAccountIsNotMarkedEmailVerifiedByDefault() {
		UserAccount staff = new UserAccount("Staff", "staff@example.com", "hash", UserRole.OPERATIONS);
		assertFalse(staff.isEmailVerified());
		assertEquals(java.util.Set.of(UserRole.OPERATIONS), staff.getRoles());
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
