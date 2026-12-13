package com.slayedbysharline.backend.auth.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.scheduling.annotation.Scheduled;

import com.slayedbysharline.backend.auth.domain.AuthSession;
import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.persistence.AuthSessionRepository;

@Service
public class AuthSessionService {
	public static final Duration IDLE_TIMEOUT = Duration.ofMinutes(30);
	public static final Duration ABSOLUTE_TIMEOUT = Duration.ofHours(12);
	private static final SecureRandom RANDOM = new SecureRandom();

	private final AuthSessionRepository sessions;

	public AuthSessionService(AuthSessionRepository sessions) {
		this.sessions = sessions;
	}

	@Transactional
	public SessionGrant create(UserAccount account) {
		Instant now = Instant.now();
		Instant absoluteExpiry = now.plus(ABSOLUTE_TIMEOUT);
		String rawToken = newRefreshToken();
		AuthSession saved = sessions.save(new AuthSession(account, hash(rawToken), now, absoluteExpiry));
		return new SessionGrant(account, saved.getId(), rawToken, absoluteExpiry, now.plus(IDLE_TIMEOUT));
	}

	/** Rotates the opaque refresh token and advances the idle clock under a row lock. */
	@Transactional
	public Optional<SessionGrant> renew(String rawToken) {
		if (rawToken == null || rawToken.isBlank()) return Optional.empty();
		var session = sessions.findByRefreshTokenHashForUpdate(hash(rawToken));
		if (session.isEmpty()) return Optional.empty();
		AuthSession current = session.get();
		Instant now = Instant.now();
		UserAccount account = current.getAccount();
		if (!account.isEnabled()
				|| account.getAuthVersion() != current.getAuthVersion()
				|| account.getRoles().isEmpty()
				|| !now.isBefore(current.getLastActivityAt().plus(IDLE_TIMEOUT))
				|| !now.isBefore(current.getAbsoluteExpiresAt())) {
			sessions.delete(current);
			return Optional.empty();
		}
		String replacement = newRefreshToken();
		current.rotate(hash(replacement), now);
		return Optional.of(new SessionGrant(account, current.getId(), replacement, current.getAbsoluteExpiresAt(), now.plus(IDLE_TIMEOUT)));
	}

	@Transactional
	public void revoke(String rawToken) {
		if (rawToken == null || rawToken.isBlank()) return;
		sessions.findByRefreshTokenHashForUpdate(hash(rawToken)).ifPresent(sessions::delete);
	}

	@Scheduled(fixedDelay = 60 * 60 * 1000L)
	@Transactional
	public void removeExpiredSessions() {
		sessions.deleteByAbsoluteExpiresAtBefore(Instant.now());
	}

	@Transactional(readOnly = true)
	public Optional<SessionTimes> sessionTimes(String rawToken) {
		if (rawToken == null || rawToken.isBlank()) return Optional.empty();
		return sessions.findByRefreshTokenHash(hash(rawToken))
			.map(session -> new SessionTimes(session.getAbsoluteExpiresAt(), session.getLastActivityAt().plus(IDLE_TIMEOUT)));
	}

	private static String newRefreshToken() {
		byte[] bytes = new byte[32];
		RANDOM.nextBytes(bytes);
		return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
	}

	private static String hash(String value) {
		try {
			byte[] digest = MessageDigest.getInstance("SHA-256")
				.digest(value.getBytes(StandardCharsets.US_ASCII));
			return HexFormat.of().formatHex(digest);
		}
		catch (NoSuchAlgorithmException impossible) {
			throw new IllegalStateException("SHA-256 is not available.", impossible);
		}
	}

	public record SessionGrant(UserAccount account, java.util.UUID sessionId, String refreshToken,
			Instant absoluteExpiresAt, Instant idleExpiresAt) {}
	public record SessionTimes(Instant absoluteExpiresAt, Instant idleExpiresAt) {}
}
