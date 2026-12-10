package com.slayedbysharline.backend.catalogue.domain;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "product_images")
public class ProductImage {
	public static final String LEGACY_PLACEHOLDER_ALT_PREFIX = "Representative stock photo:";

	@Id
	@Column(nullable = false, updatable = false)
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "product_id", nullable = false)
	private Product product;

	@Column(name = "image_location", nullable = false, length = 2048)
	private String imageLocation;

	@Column(name = "alt_text", nullable = false, length = 255)
	private String altText;

	@Column(name = "display_order", nullable = false)
	private int displayOrder;

	protected ProductImage() {
	}

	public ProductImage(Product product, String imageLocation, String altText, int displayOrder) {
		this.product = product;
		this.imageLocation = imageLocation;
		this.altText = altText;
		this.displayOrder = displayOrder;
	}

	@PrePersist
	void initializeId() {
		if (id == null) {
			id = UUID.randomUUID();
		}
	}

	public UUID getId() {
		return id;
	}

	public Product getProduct() {
		return product;
	}

	public String getImageLocation() {
		return imageLocation;
	}

	public String getAltText() {
		return altText;
	}

	public int getDisplayOrder() {
		return displayOrder;
	}

	public void setDisplayOrder(int displayOrder) {
		this.displayOrder = displayOrder;
	}

	public void setId(UUID id) {
		this.id = id;
	}
}
