package com.slayedbysharline.backend.cart.domain;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import com.slayedbysharline.backend.catalogue.domain.ProductVariant;

@Entity
@Table(
	name = "customer_cart_items",
	uniqueConstraints = @UniqueConstraint(
		name = "customer_cart_items_variant_unique",
		columnNames = {"cart_id", "variant_id"}))
public class CustomerCartItem {

	@Id
	@Column(nullable = false, updatable = false)
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "cart_id", nullable = false)
	private CustomerCart cart;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "variant_id", nullable = false)
	private ProductVariant variant;

	@Column(nullable = false)
	private int quantity;

	protected CustomerCartItem() {
	}

	public CustomerCartItem(ProductVariant variant, int quantity) {
		this.variant = variant;
		this.quantity = quantity;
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

	public CustomerCart getCart() {
		return cart;
	}

	void setCart(CustomerCart cart) {
		this.cart = cart;
	}

	public ProductVariant getVariant() {
		return variant;
	}

	public int getQuantity() {
		return quantity;
	}

	public void setQuantity(int quantity) {
		this.quantity = quantity;
	}
}
