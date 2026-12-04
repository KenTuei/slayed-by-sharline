package com.slayedbysharline.backend.orders.domain;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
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
	name = "customer_order_payments",
	uniqueConstraints = @UniqueConstraint(
		name = "customer_order_payments_idempotency_unique",
		columnNames = {"order_id", "idempotency_key"}))
public class CustomerOrderPayment {

	@Id
	@Column(nullable = false, updatable = false)
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "order_id", nullable = false, updatable = false)
	private CustomerOrder order;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 30, updatable = false)
	private OrderPaymentMethod method;

	@Column(name = "amount_kes", nullable = false, precision = 12, scale = 2, updatable = false)
	private BigDecimal amountKes;

	@Column(name = "transaction_reference", length = 150, updatable = false)
	private String transactionReference;

	@Column(name = "idempotency_key", nullable = false, updatable = false)
	private UUID idempotencyKey;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "recorded_by_user_id", nullable = false, updatable = false)
	private UserAccount recordedBy;

	@Column(name = "confirmed_at", nullable = false, updatable = false)
	private Instant confirmedAt;

	protected CustomerOrderPayment() {
	}

	public CustomerOrderPayment(
			CustomerOrder order,
			OrderPaymentMethod method,
			BigDecimal amountKes,
			String transactionReference,
			UUID idempotencyKey,
			UserAccount recordedBy) {
		this.order = order;
		this.method = method;
		this.amountKes = amountKes;
		this.transactionReference = transactionReference;
		this.idempotencyKey = idempotencyKey;
		this.recordedBy = recordedBy;
	}

	@PrePersist
	void initializeGeneratedFields() {
		if (id == null) {
			id = UUID.randomUUID();
		}
		if (confirmedAt == null) {
			confirmedAt = Instant.now();
		}
	}

	public UUID getId() {
		return id;
	}

	public CustomerOrder getOrder() {
		return order;
	}

	public OrderPaymentMethod getMethod() {
		return method;
	}

	public BigDecimal getAmountKes() {
		return amountKes;
	}

	public String getTransactionReference() {
		return transactionReference;
	}

	public UUID getIdempotencyKey() {
		return idempotencyKey;
	}

	public UserAccount getRecordedBy() {
		return recordedBy;
	}

	public Instant getConfirmedAt() {
		return confirmedAt;
	}
}
