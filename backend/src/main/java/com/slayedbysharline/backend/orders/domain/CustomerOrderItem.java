package com.slayedbysharline.backend.orders.domain;

import java.math.BigDecimal;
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

import com.slayedbysharline.backend.catalogue.domain.ProductVariant;

@Entity
@Table(name = "customer_order_items")
public class CustomerOrderItem {

	@Id
	@Column(nullable = false, updatable = false)
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "order_id", nullable = false)
	private CustomerOrder order;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "variant_id", nullable = false)
	private ProductVariant variant;

	@Column(name = "product_name", nullable = false, length = 200)
	private String productName;

	@Column(name = "category_name_snapshot", length = 100)
	private String categoryNameSnapshot;

	@Column(nullable = false, length = 100)
	private String sku;

	@Column(name = "size_label", length = 50)
	private String sizeLabel;

	@Column(name = "color_name", length = 80)
	private String colorName;

	@Enumerated(EnumType.STRING)
	@Column(name = "fulfillment_type", nullable = false, length = 20)
	private OrderFulfillmentType fulfillmentType;

	@Column(nullable = false)
	private int quantity;

	@Column(name = "unit_price_kes", nullable = false, precision = 12, scale = 2)
	private BigDecimal unitPriceKes;

	@Column(name = "unit_cost_kes", precision = 12, scale = 2)
	private BigDecimal unitCostKes;

	@Column(name = "line_total_kes", nullable = false, precision = 12, scale = 2)
	private BigDecimal lineTotalKes;

	protected CustomerOrderItem() {
	}

	public CustomerOrderItem(
			ProductVariant variant,
			OrderFulfillmentType fulfillmentType,
			int quantity,
			BigDecimal unitPriceKes) {
		this.variant = variant;
		this.productName = variant.getProduct().getName();
		this.categoryNameSnapshot = variant.getProduct().getCategory().getName();
		this.sku = variant.getSku();
		this.sizeLabel = variant.getSizeLabel();
		this.colorName = variant.getColorName();
		this.fulfillmentType = fulfillmentType;
		this.quantity = quantity;
		this.unitPriceKes = unitPriceKes;
		this.unitCostKes = variant.getUnitCostKes();
		this.lineTotalKes = unitPriceKes.multiply(BigDecimal.valueOf(quantity));
	}

	@PrePersist
	void initializeId() {
		if (id == null) {
			id = UUID.randomUUID();
		}
	}

	void setOrder(CustomerOrder order) {
		this.order = order;
	}

	public ProductVariant getVariant() {
		return variant;
	}

	public String getProductName() {
		return productName;
	}

	public String getCategoryNameSnapshot() {
		return categoryNameSnapshot;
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

	public OrderFulfillmentType getFulfillmentType() {
		return fulfillmentType;
	}

	public int getQuantity() {
		return quantity;
	}

	public BigDecimal getUnitPriceKes() {
		return unitPriceKes;
	}

	public BigDecimal getUnitCostKes() {
		return unitCostKes;
	}

	public BigDecimal getLineTotalKes() {
		return lineTotalKes;
	}
}
