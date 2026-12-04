package com.slayedbysharline.backend.orders.domain;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import com.slayedbysharline.backend.auth.domain.UserAccount;

@Entity
@Table(name = "customer_orders")
public class CustomerOrder {

	@Id
	@Column(nullable = false, updatable = false)
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "customer_id", nullable = false)
	private UserAccount customer;

	@Column(name = "order_reference", nullable = false, unique = true, length = 50)
	private String orderReference;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 30)
	private CustomerOrderStatus status;

	@Column(name = "customer_name", nullable = false, length = 150)
	private String customerName;

	@Column(name = "customer_email", nullable = false, length = 254)
	private String customerEmail;

	@Column(name = "customer_phone", nullable = false, length = 30)
	private String customerPhone;

	@Column(name = "street_address", nullable = false, length = 200)
	private String streetAddress;

	@Column(name = "area_estate", nullable = false, length = 120)
	private String areaEstate;

	@Column(name = "building_or_landmark", nullable = false, length = 200)
	private String buildingOrLandmark;

	@Column(name = "item_subtotal_kes", nullable = false, precision = 12, scale = 2)
	private BigDecimal itemSubtotalKes;

	@Column(name = "delivery_fee_kes", precision = 12, scale = 2)
	private BigDecimal deliveryFeeKes;

	@Column(name = "order_total_kes", precision = 12, scale = 2)
	private BigDecimal orderTotalKes;

	@Column(name = "delivered_at")
	private Instant deliveredAt;

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	@OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
	private List<CustomerOrderItem> items = new ArrayList<>();

	protected CustomerOrder() {
	}

	public CustomerOrder(
			UserAccount customer,
			String customerName,
			String customerEmail,
			String customerPhone,
			String streetAddress,
			String areaEstate,
			String buildingOrLandmark,
			BigDecimal itemSubtotalKes) {
		this.customer = customer;
		this.customerName = customerName;
		this.customerEmail = customerEmail;
		this.customerPhone = customerPhone;
		this.streetAddress = streetAddress;
		this.areaEstate = areaEstate;
		this.buildingOrLandmark = buildingOrLandmark;
		this.itemSubtotalKes = itemSubtotalKes;
		this.status = CustomerOrderStatus.PENDING_CONFIRMATION;
	}

	@PrePersist
	void initializeGeneratedFields() {
		if (id == null) {
			id = UUID.randomUUID();
		}
		if (orderReference == null) {
			orderReference = "SBS-" + UUID.randomUUID();
		}
		if (createdAt == null) {
			createdAt = Instant.now();
		}
	}

	public void addItem(CustomerOrderItem item) {
		items.add(item);
		item.setOrder(this);
	}

	public void cancel() {
		status = CustomerOrderStatus.CANCELLED;
	}

	public void advanceTo(CustomerOrderStatus nextStatus) {
		if (nextStatus == CustomerOrderStatus.CONFIRMED && deliveryFeeKes == null) {
			throw new IllegalStateException(
				"An admin must set the Nairobi delivery fee before order confirmation.");
		}
		if (nextStatus == CustomerOrderStatus.DELIVERED && orderTotalKes == null) {
			throw new IllegalStateException("A final order total is required before delivery.");
		}
		if (status.nextFulfillmentStatus().filter(nextStatus::equals).isEmpty()) {
			throw new IllegalArgumentException("Invalid order status transition.");
		}
		status = nextStatus;
		if (nextStatus == CustomerOrderStatus.DELIVERED) {
			deliveredAt = Instant.now();
		}
	}

	public void setDeliveryFeeKes(BigDecimal deliveryFeeKes) {
		if (status != CustomerOrderStatus.PENDING_CONFIRMATION) {
			throw new IllegalStateException(
				"Delivery pricing can only be set before an order is confirmed.");
		}
		if (deliveryFeeKes == null || deliveryFeeKes.signum() < 0) {
			throw new IllegalArgumentException("A valid Nairobi delivery fee is required.");
		}
		this.deliveryFeeKes = deliveryFeeKes;
		this.orderTotalKes = itemSubtotalKes.add(deliveryFeeKes);
	}

	public void setItemSubtotalKes(BigDecimal itemSubtotalKes) {
		this.itemSubtotalKes = itemSubtotalKes;
	}

	public UUID getId() {
		return id;
	}

	public UserAccount getCustomer() {
		return customer;
	}

	public String getOrderReference() {
		return orderReference;
	}

	public CustomerOrderStatus getStatus() {
		return status;
	}

	public String getCustomerName() {
		return customerName;
	}

	public String getCustomerEmail() {
		return customerEmail;
	}

	public String getCustomerPhone() {
		return customerPhone;
	}

	public String getStreetAddress() {
		return streetAddress;
	}

	public String getAreaEstate() {
		return areaEstate;
	}

	public String getBuildingOrLandmark() {
		return buildingOrLandmark;
	}

	public BigDecimal getItemSubtotalKes() {
		return itemSubtotalKes;
	}

	public BigDecimal getDeliveryFeeKes() {
		return deliveryFeeKes;
	}

	public BigDecimal getOrderTotalKes() {
		return orderTotalKes;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public Instant getDeliveredAt() {
		return deliveredAt;
	}

	public List<CustomerOrderItem> getItems() {
		return items;
	}
}
