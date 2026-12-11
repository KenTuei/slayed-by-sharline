package com.slayedbysharline.backend.auth.domain;

import java.time.Instant;
import java.util.UUID;
import jakarta.persistence.*;

@Entity
@Table(name = "customer_email_verification_tokens")
public class EmailVerificationToken {
	@Id @Column(nullable = false, updatable = false) private UUID id;
	@ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "user_account_id", nullable = false) private UserAccount account;
	@Column(name = "token_hash", nullable = false, unique = true, length = 64) private String tokenHash;
	@Column(name = "expires_at", nullable = false) private Instant expiresAt;
	@Column(name = "created_at", nullable = false) private Instant createdAt;
	@Column(name = "used_at") private Instant usedAt;
	protected EmailVerificationToken() {}
	public EmailVerificationToken(UserAccount account, String hash, Instant expiresAt) { this.id=UUID.randomUUID(); this.account=account; this.tokenHash=hash; this.expiresAt=expiresAt; this.createdAt=Instant.now(); }
	public UserAccount getAccount() { return account; }
	public String getTokenHash() { return tokenHash; }
	public Instant getExpiresAt() { return expiresAt; }
	public Instant getUsedAt() { return usedAt; }
	public Instant getCreatedAt() { return createdAt; }
	public void markUsed() { usedAt=Instant.now(); }
}
