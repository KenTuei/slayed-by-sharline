package com.slayedbysharline.backend.orders.domain;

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
@Table(name = "customer_order_status_history")
public class CustomerOrderStatusHistory {

	@Id
	@Column(nullable = false, updatable = false)
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "order_id", nullable = false, updatable = false)
	private CustomerOrder order;

	@Enumerated(EnumType.STRING)
	@Column(name = "from_status", length = 30, updatable = false)
	private CustomerOrderStatus fromStatus;

	@Enumerated(EnumType.STRING)
	@Column(name = "to_status", nullable = false, length = 30, updatable = false)
	private CustomerOrderStatus toStatus;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "actor_user_id", nullable = false, updatable = false)
	private UserAccount actor;

	@Column(name = "changed_at", nullable = false, updatable = false)
	private Instant changedAt;

	protected CustomerOrderStatusHistory() {
	}

	public CustomerOrderStatusHistory(
			CustomerOrder order,
			CustomerOrderStatus fromStatus,
			CustomerOrderStatus toStatus,
			UserAccount actor) {
		this.order = order;
		this.fromStatus = fromStatus;
		this.toStatus = toStatus;
		this.actor = actor;
	}

	public UUID getId() { return id; }
	public CustomerOrder getOrder() { return order; }
	public CustomerOrderStatus getFromStatus() { return fromStatus; }
	public CustomerOrderStatus getToStatus() { return toStatus; }
	public UserAccount getActor() { return actor; }
	public Instant getChangedAt() { return changedAt; }

	@PrePersist
	void initializeGeneratedFields() {
		if (id == null) {
			id = UUID.randomUUID();
		}
		if (changedAt == null) {
			changedAt = Instant.now();
		}
	}
}
