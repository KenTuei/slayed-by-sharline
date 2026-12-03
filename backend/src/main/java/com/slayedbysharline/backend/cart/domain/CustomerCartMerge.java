package com.slayedbysharline.backend.cart.domain;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import com.slayedbysharline.backend.auth.domain.UserAccount;

@Entity
@Table(
	name = "customer_cart_merges",
	uniqueConstraints = @UniqueConstraint(
		name = "customer_cart_merges_customer_merge_unique",
		columnNames = {"customer_id", "merge_id"}))
public class CustomerCartMerge {

	@Id
	@Column(nullable = false, updatable = false)
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "customer_id", nullable = false)
	private UserAccount customer;

	@Column(name = "merge_id", nullable = false)
	private UUID mergeId;

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	protected CustomerCartMerge() {
	}

	public CustomerCartMerge(UserAccount customer, UUID mergeId) {
		this.customer = customer;
		this.mergeId = mergeId;
	}

	@PrePersist
	void initializeGeneratedFields() {
		if (id == null) {
			id = UUID.randomUUID();
		}
		if (createdAt == null) {
			createdAt = Instant.now();
		}
	}
}
