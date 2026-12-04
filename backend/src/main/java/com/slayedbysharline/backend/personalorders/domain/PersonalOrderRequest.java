package com.slayedbysharline.backend.personalorders.domain;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "personal_order_requests")
public class PersonalOrderRequest {

	@Id
	@Column(nullable = false, updatable = false)
	private UUID id;

	@Column(name = "full_name", nullable = false, length = 150)
	private String fullName;

	@Column(name = "phone_number", nullable = false, length = 32)
	private String phoneNumber;

	@Column(length = 254)
	private String email;

	@Column(nullable = false, length = 2000)
	private String description;

	@Column(name = "reference_url", length = 2048)
	private String referenceUrl;

	@Column(name = "submitted_at", nullable = false, updatable = false)
	private Instant submittedAt;

	@Column(name = "reviewed_at")
	private Instant reviewedAt;

	protected PersonalOrderRequest() {
	}

	public PersonalOrderRequest(
			String fullName,
			String phoneNumber,
			String email,
			String description,
			String referenceUrl) {
		this.fullName = fullName;
		this.phoneNumber = phoneNumber;
		this.email = email;
		this.description = description;
		this.referenceUrl = referenceUrl;
	}

	@PrePersist
	void initializeGeneratedFields() {
		if (id == null) {
			id = UUID.randomUUID();
		}
		if (submittedAt == null) {
			submittedAt = Instant.now();
		}
	}

	public UUID getId() {
		return id;
	}

	public String getFullName() {
		return fullName;
	}

	public String getPhoneNumber() {
		return phoneNumber;
	}

	public String getEmail() {
		return email;
	}

	public String getDescription() {
		return description;
	}

	public String getReferenceUrl() {
		return referenceUrl;
	}

	public Instant getSubmittedAt() {
		return submittedAt;
	}

	public Instant getReviewedAt() {
		return reviewedAt;
	}

	public void markReviewed() {
		if (reviewedAt == null) {
			reviewedAt = Instant.now();
		}
	}
}
