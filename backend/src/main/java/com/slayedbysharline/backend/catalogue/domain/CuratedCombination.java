package com.slayedbysharline.backend.catalogue.domain;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

@Entity
@Table(name = "curated_combinations")
public class CuratedCombination {

	@Id
	@Column(nullable = false, updatable = false)
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "shoe_product_id", nullable = false)
	private Product shoeProduct;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "handbag_product_id", nullable = false)
	private Product handbagProduct;

	@Column(nullable = false, length = 180)
	private String title;

	@Column(columnDefinition = "text")
	private String description;

	@Column(nullable = false)
	private boolean active;

	@Column(name = "display_order", nullable = false)
	private int displayOrder;

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	@Column(name = "updated_at", nullable = false)
	private Instant updatedAt;

	protected CuratedCombination() {
	}

	public CuratedCombination(
			Product shoeProduct,
			Product handbagProduct,
			String title,
			String description,
			int displayOrder) {
		this.shoeProduct = shoeProduct;
		this.handbagProduct = handbagProduct;
		this.title = title;
		this.description = description;
		this.displayOrder = displayOrder;
		this.active = true;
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

	public Product getShoeProduct() {
		return shoeProduct;
	}

	public Product getHandbagProduct() {
		return handbagProduct;
	}

	public String getTitle() {
		return title;
	}

	public String getDescription() {
		return description;
	}

	public boolean isActive() {
		return active;
	}

	public int getDisplayOrder() {
		return displayOrder;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public Instant getUpdatedAt() {
		return updatedAt;
	}
}
