package com.slayedbysharline.backend.auth.domain;

import java.time.Instant;
import java.util.Collections;
import java.util.EnumSet;
import java.util.Set;
import java.util.UUID;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(
	name = "user_accounts",
	uniqueConstraints = @UniqueConstraint(name = "user_accounts_email_unique", columnNames = "email"))
public class UserAccount {

	@Id
	@Column(nullable = false, updatable = false)
	private UUID id;

	@Column(name = "full_name", nullable = false, length = 150)
	private String fullName;

	@Column(nullable = false, length = 254)
	private String email;

	@Column(name = "phone_number", length = 20)
	private String phoneNumber;

	@Column(name = "email_verified", nullable = false)
	private boolean emailVerified;

	@Column(name = "password_hash", nullable = false, length = 512)
	private String passwordHash;

	@Column(nullable = false)
	private boolean enabled = true;

	@Column(name = "auth_version", nullable = false)
	private int authVersion;

	@ElementCollection(fetch = FetchType.EAGER)
	@CollectionTable(
		name = "user_account_roles",
		joinColumns = @JoinColumn(name = "user_account_id"))
	@Column(name = "role", nullable = false, length = 20)
	@Enumerated(EnumType.STRING)
	private Set<UserRole> roles = EnumSet.noneOf(UserRole.class);

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	@Column(name = "updated_at", nullable = false)
	private Instant updatedAt;

	protected UserAccount() {
	}

	public UserAccount(
			String fullName,
			String email,
			String passwordHash,
			UserRole role) {
		this.fullName = fullName;
		this.email = email;
		this.passwordHash = passwordHash;
		this.roles.add(role);
	}

	@PrePersist
	void initializeGeneratedFields() {
		Instant now = Instant.now();
		if (id == null) {
			id = UUID.randomUUID();
		}
		if (createdAt == null) {
			createdAt = now;
		}
		if (updatedAt == null) {
			updatedAt = now;
		}
	}

	@PreUpdate
	void updateTimestamp() {
		updatedAt = Instant.now();
	}

	public UUID getId() {
		return id;
	}

	public String getFullName() {
		return fullName;
	}

	public String getEmail() {
		return email;
	}

	public String getPhoneNumber() { return phoneNumber; }
	public boolean isEmailVerified() { return emailVerified; }
	public void setPhoneNumber(String phoneNumber) { this.phoneNumber = phoneNumber; }
	public void verifyEmail() { this.emailVerified = true; }

	public String getPasswordHash() {
		return passwordHash;
	}

	public int getAuthVersion() {
		return authVersion;
	}

	public void changePassword(String passwordHash) {
		this.passwordHash = passwordHash;
		authVersion++;
	}

	public boolean isEnabled() {
		return enabled;
	}

	public Set<UserRole> getRoles() {
		return Collections.unmodifiableSet(roles);
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public Instant getUpdatedAt() {
		return updatedAt;
	}
}
