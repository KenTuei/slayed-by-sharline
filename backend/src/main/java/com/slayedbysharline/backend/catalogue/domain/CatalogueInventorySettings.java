package com.slayedbysharline.backend.catalogue.domain;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

@Entity
@Table(name = "catalogue_inventory_settings")
public class CatalogueInventorySettings {
	@Id
	private short id = 1;

	@Column(name = "low_stock_threshold", nullable = false)
	private int lowStockThreshold;

	@Column(name = "updated_at", nullable = false)
	private Instant updatedAt;

	protected CatalogueInventorySettings() {}

	public CatalogueInventorySettings(int lowStockThreshold) {
		this.lowStockThreshold = lowStockThreshold;
	}

	public void updateLowStockThreshold(int threshold) {
		if (threshold < 0) throw new IllegalArgumentException("The low-stock threshold cannot be negative.");
		this.lowStockThreshold = threshold;
	}

	@PrePersist
	@PreUpdate
	void updateTimestamp() { updatedAt = Instant.now(); }

	public short getId() { return id; }
	public int getLowStockThreshold() { return lowStockThreshold; }
	public Instant getUpdatedAt() { return updatedAt; }
}
