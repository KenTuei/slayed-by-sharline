package com.slayedbysharline.backend.auth.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.Test;

import com.slayedbysharline.backend.auth.domain.AuthSession;
import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.domain.UserRole;
import com.slayedbysharline.backend.auth.persistence.AuthSessionRepository;

class AuthSessionServiceTest {
	private final AuthSessionRepository sessions = mock(AuthSessionRepository.class);
	private final AuthSessionService service = new AuthSessionService(sessions);

	@Test
	void createsHashedOpaqueSessionWithTwelveHourAbsoluteLimit() {
		UserAccount account = mock(UserAccount.class);
		when(account.getAuthVersion()).thenReturn(3);
		when(sessions.save(any(AuthSession.class))).thenAnswer(invocation -> invocation.getArgument(0));
		var grant = service.create(account);

		assertThat(grant.refreshToken()).isNotBlank();
		assertThat(grant.sessionId()).isNotNull();
		assertThat(grant.absoluteExpiresAt()).isAfter(Instant.now().plusSeconds(11 * 60 * 60));
		assertThat(grant.absoluteExpiresAt()).isBefore(Instant.now().plusSeconds(12 * 60 * 60 + 5));
		verify(sessions).save(argThat(session -> session.getRefreshTokenHash().length() == 64
			&& !session.getRefreshTokenHash().equals(grant.refreshToken())
			&& session.getAuthVersion() == 3));
	}

	@Test
	void rotationRequiresEnabledUnchangedAccountAndValidIdleAndAbsoluteWindows() {
		UserAccount account = mock(UserAccount.class);
		when(account.isEnabled()).thenReturn(true);
		when(account.getAuthVersion()).thenReturn(2);
		when(account.getRoles()).thenReturn(Set.of(UserRole.ADMIN));
		AuthSession session = mock(AuthSession.class);
		when(session.getAccount()).thenReturn(account);
		when(session.getAuthVersion()).thenReturn(2);
		when(session.getLastActivityAt()).thenReturn(Instant.now().minusSeconds(60));
		when(session.getAbsoluteExpiresAt()).thenReturn(Instant.now().plusSeconds(3600));
		when(sessions.findByRefreshTokenHashForUpdate(any())).thenReturn(Optional.of(session));

		var renewed = service.renew("valid-old-token").orElseThrow();

		assertThat(renewed.refreshToken()).isNotEqualTo("valid-old-token");
		assertThat(renewed.absoluteExpiresAt()).isEqualTo(session.getAbsoluteExpiresAt());
		verify(session).rotate(argThat(hash -> hash.length() == 64), any(Instant.class));
	}

	@Test
	void rejectsDisabledAccountChangedAuthVersionAndExpiredSessions() {
		UserAccount disabled = mock(UserAccount.class);
		when(disabled.isEnabled()).thenReturn(false);
		assertRejected(disabled, 0, Instant.now(), Instant.now().plusSeconds(3600));

		UserAccount changedVersion = mock(UserAccount.class);
		when(changedVersion.isEnabled()).thenReturn(true);
		when(changedVersion.getAuthVersion()).thenReturn(4);
		assertRejected(changedVersion, 3, Instant.now(), Instant.now().plusSeconds(3600));

		UserAccount enabled = mock(UserAccount.class);
		when(enabled.isEnabled()).thenReturn(true);
		when(enabled.getAuthVersion()).thenReturn(0);
		assertRejected(enabled, 0, Instant.now().minusSeconds(31 * 60), Instant.now().plusSeconds(3600));
		assertRejected(enabled, 0, Instant.now(), Instant.now().minusSeconds(1));
	}

	private void assertRejected(UserAccount account, int sessionVersion, Instant lastActivity, Instant absoluteExpiry) {
		AuthSession session = mock(AuthSession.class);
		when(session.getAccount()).thenReturn(account);
		when(session.getAuthVersion()).thenReturn(sessionVersion);
		when(session.getLastActivityAt()).thenReturn(lastActivity);
		when(session.getAbsoluteExpiresAt()).thenReturn(absoluteExpiry);
		when(sessions.findByRefreshTokenHashForUpdate(any())).thenReturn(Optional.of(session));
		assertThat(service.renew("expired-or-invalid")).isEmpty();
		verify(sessions).delete(session);
	}
}
