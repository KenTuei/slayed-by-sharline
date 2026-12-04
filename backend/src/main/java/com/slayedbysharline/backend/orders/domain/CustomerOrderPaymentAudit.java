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

import com.slayedbysharline.backend.auth.domain.UserAccount;

@Entity
@Table(name = "customer_order_payment_audit")
public class CustomerOrderPaymentAudit {

	@Id
	@Column(nullable = false, updatable = false)
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "payment_id", nullable = false, updatable = false)
	private CustomerOrderPayment payment;

	@Column(name = "event_type", nullable = false, length = 30, updatable = false)
	private String eventType = "PAYMENT_RECORDED";

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 30, updatable = false)
	private OrderPaymentMethod method;

	@Column(name = "amount_kes", nullable = false, precision = 12, scale = 2, updatable = false)
	private BigDecimal amountKes;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "actor_user_id", nullable = false, updatable = false)
	private UserAccount actor;

	@Column(name = "occurred_at", nullable = false, updatable = false)
	private Instant occurredAt;

	protected CustomerOrderPaymentAudit() {
	}

	public CustomerOrderPaymentAudit(
			CustomerOrderPayment payment,
			UserAccount actor) {
		this.payment = payment;
		this.method = payment.getMethod();
		this.amountKes = payment.getAmountKes();
		this.actor = actor;
	}

	@PrePersist
	void initializeGeneratedFields() {
		if (id == null) {
			id = UUID.randomUUID();
		}
		if (occurredAt == null) {
			occurredAt = Instant.now();
		}
	}
}
