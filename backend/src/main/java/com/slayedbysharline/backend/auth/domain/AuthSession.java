package com.slayedbysharline.backend.auth.domain;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "auth_sessions")
public class AuthSession {

	@Id
	@Column(nullable = false, updatable = false)
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "user_account_id", nullable = false)
	private UserAccount account;

	@Column(name = "refresh_token_hash", nullable = false, unique = true, length = 64)
	private String refreshTokenHash;

	@Column(name = "auth_version", nullable = false)
	private int authVersion;

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	@Column(name = "last_activity_at", nullable = false)
	private Instant lastActivityAt;

	@Column(name = "absolute_expires_at", nullable = false, updatable = false)
	private Instant absoluteExpiresAt;

	protected AuthSession() {}

	public AuthSession(UserAccount account, String refreshTokenHash, Instant now, Instant absoluteExpiresAt) {
		this.id = UUID.randomUUID();
		this.account = account;
		this.refreshTokenHash = refreshTokenHash;
		this.authVersion = account.getAuthVersion();
		this.createdAt = now;
		this.lastActivityAt = now;
		this.absoluteExpiresAt = absoluteExpiresAt;
	}

	public UUID getId() { return id; }
	public UserAccount getAccount() { return account; }
	public String getRefreshTokenHash() { return refreshTokenHash; }
	public int getAuthVersion() { return authVersion; }
	public Instant getCreatedAt() { return createdAt; }
	public Instant getLastActivityAt() { return lastActivityAt; }
	public Instant getAbsoluteExpiresAt() { return absoluteExpiresAt; }

	public void rotate(String nextHash, Instant now) {
		this.refreshTokenHash = nextHash;
		this.lastActivityAt = now;
	}
}
