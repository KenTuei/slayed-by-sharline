package com.slayedbysharline.backend.catalogue.domain;

import java.math.BigDecimal;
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
@Table(name = "product_variants")
public class ProductVariant {

	@Id
	@Column(nullable = false, updatable = false)
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "product_id", nullable = false)
	private Product product;

	@Column(nullable = false, unique = true, length = 100)
	private String sku;

	@Column(name = "size_label", length = 50)
	private String sizeLabel;

	@Column(name = "color_name", length = 80)
	private String colorName;

	@Column(name = "price_kes", nullable = false, precision = 12, scale = 2)
	private BigDecimal priceKes;

	@Column(name = "unit_cost_kes", precision = 12, scale = 2)
	private BigDecimal unitCostKes;

	@Column(name = "stock_on_hand", nullable = false)
	private int stockOnHand;

	@Column(name = "preorder_enabled", nullable = false)
	private boolean preorderEnabled;

	@Column(nullable = false)
	private boolean active;

	protected ProductVariant() {
	}

	public ProductVariant(
			Product product,
			String sku,
			String sizeLabel,
			String colorName,
			BigDecimal priceKes,
			int stockOnHand,
			boolean preorderEnabled) {
		this.product = product;
		this.sku = sku;
		this.sizeLabel = sizeLabel;
		this.colorName = colorName;
		this.priceKes = priceKes;
		this.stockOnHand = stockOnHand;
		this.preorderEnabled = preorderEnabled;
		this.active = true;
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

	public String getSku() {
		return sku;
	}

	public String getSizeLabel() {
		return sizeLabel;
	}

	public String getColorName() {
		return colorName;
	}

	public BigDecimal getPriceKes() {
		return priceKes;
	}

	public BigDecimal getUnitCostKes() {
		return unitCostKes;
	}

	public int getStockOnHand() {
		return stockOnHand;
	}

	public boolean isPreorderEnabled() {
		return preorderEnabled;
	}

	public boolean isActive() {
		return active;
	}

	public void updateDetails(
			String sku,
			String sizeLabel,
			String colorName,
			BigDecimal priceKes,
			int stockOnHand,
			boolean preorderEnabled,
			boolean active) {
		this.sku = sku;
		this.sizeLabel = sizeLabel;
		this.colorName = colorName;
		this.priceKes = priceKes;
		this.stockOnHand = stockOnHand;
		this.preorderEnabled = preorderEnabled;
		this.active = active;
	}

	public void updateUnitCostKes(BigDecimal unitCostKes) {
		this.unitCostKes = unitCostKes;
	}

	public void adjustStockTo(int stockOnHand) {
		if (stockOnHand < 0) throw new IllegalArgumentException("Stock cannot be negative.");
		this.stockOnHand = stockOnHand;
	}

	public void reserveReadyStock(int quantity) {
		if (quantity < 0 || quantity > stockOnHand) {
			throw new IllegalArgumentException("The requested quantity exceeds ready stock.");
		}
		stockOnHand -= quantity;
	}

	public void releaseReadyStock(int quantity) {
		if (quantity < 0) {
			throw new IllegalArgumentException("A released quantity cannot be negative.");
		}
		stockOnHand += quantity;
	}
}
