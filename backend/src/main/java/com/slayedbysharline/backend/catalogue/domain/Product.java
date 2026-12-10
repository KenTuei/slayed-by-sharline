package com.slayedbysharline.backend.catalogue.domain;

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
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

@Entity
@Table(name = "products")
public class Product {

	@Id
	@Column(nullable = false, updatable = false)
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "category_id", nullable = false)
	private ProductCategory category;

	@Column(nullable = false, unique = true, length = 180)
	private String slug;

	@Column(nullable = false, length = 200)
	private String name;

	@Column(nullable = false, columnDefinition = "text")
	private String description;

	@Column(name = "short_description", length = 500)
	private String shortDescription;

	@Column(length = 120)
	private String material;

	@Column(name = "product_colour", length = 120)
	private String productColour;

	@Column(length = 160)
	private String design;

	@Column(length = 160)
	private String fit;

	@Column(length = 160)
	private String occasion;

	@Column(name = "care_instructions", length = 1000)
	private String careInstructions;

	@Column(name = "new_arrival", nullable = false)
	private boolean newArrival;

	@Column(nullable = false)
	private boolean featured;

	@Column(name = "storefront_visible", nullable = false)
	private boolean storefrontVisible = true;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private ProductStatus status;

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	@Column(name = "updated_at", nullable = false)
	private Instant updatedAt;

	protected Product() {
	}

	public Product(
			ProductCategory category,
			String slug,
			String name,
			String description,
			ProductStatus status) {
		this.category = category;
		this.slug = slug;
		this.name = name;
		this.description = description;
		this.status = status;
	}

	public void updateDetails(
			ProductCategory category,
			String slug,
			String name,
			String description,
			ProductStatus status) {
		this.category = category;
		this.slug = slug;
		this.name = name;
		this.description = description;
		this.status = status;
	}

	public void updateContent(String shortDescription, String material, String productColour,
			String design, String fit, String occasion, String careInstructions,
			boolean newArrival, boolean featured, boolean storefrontVisible) {
		this.shortDescription = shortDescription;
		this.material = material;
		this.productColour = productColour;
		this.design = design;
		this.fit = fit;
		this.occasion = occasion;
		this.careInstructions = careInstructions;
		this.newArrival = newArrival;
		this.featured = featured;
		this.storefrontVisible = storefrontVisible;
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

	public ProductCategory getCategory() {
		return category;
	}

	public String getSlug() {
		return slug;
	}

	public String getName() {
		return name;
	}

	public String getDescription() {
		return description;
	}

	public ProductStatus getStatus() {
		return status;
	}

	public String getShortDescription() { return shortDescription; }
	public String getMaterial() { return material; }
	public String getProductColour() { return productColour; }
	public String getDesign() { return design; }
	public String getFit() { return fit; }
	public String getOccasion() { return occasion; }
	public String getCareInstructions() { return careInstructions; }
	public boolean isNewArrival() { return newArrival; }
	public boolean isFeatured() { return featured; }
	public boolean isStorefrontVisible() { return storefrontVisible; }

	public Instant getCreatedAt() {
		return createdAt;
	}

	public Instant getUpdatedAt() {
		return updatedAt;
	}
}
