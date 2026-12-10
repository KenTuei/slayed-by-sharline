package com.slayedbysharline.backend.catalogue.domain;

import java.time.Instant;
import java.util.UUID;

import com.slayedbysharline.backend.auth.domain.UserAccount;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "inventory_adjustments")
public class InventoryAdjustment {
	@Id
	@Column(nullable = false, updatable = false)
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "variant_id", nullable = false, updatable = false)
	private ProductVariant variant;

	@Column(name = "previous_stock", nullable = false, updatable = false)
	private int previousStock;

	@Column(name = "new_stock", nullable = false, updatable = false)
	private int newStock;

	@Column(nullable = false, length = 300, updatable = false)
	private String reason;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "adjusted_by_user_id", nullable = false, updatable = false)
	private UserAccount adjustedBy;

	@Column(name = "adjusted_at", nullable = false, updatable = false)
	private Instant adjustedAt;

	protected InventoryAdjustment() {}

	public InventoryAdjustment(ProductVariant variant, int previousStock, int newStock,
			String reason, UserAccount adjustedBy) {
		this.variant = variant;
		this.previousStock = previousStock;
		this.newStock = newStock;
		this.reason = reason;
		this.adjustedBy = adjustedBy;
	}

	@PrePersist
	void initializeGeneratedFields() {
		if (id == null) id = UUID.randomUUID();
		if (adjustedAt == null) adjustedAt = Instant.now();
	}

	public UUID getId() { return id; }
	public ProductVariant getVariant() { return variant; }
	public int getPreviousStock() { return previousStock; }
	public int getNewStock() { return newStock; }
	public String getReason() { return reason; }
	public UserAccount getAdjustedBy() { return adjustedBy; }
	public Instant getAdjustedAt() { return adjustedAt; }
}
