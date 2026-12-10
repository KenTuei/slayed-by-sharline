package com.slayedbysharline.backend.customer.domain;

import java.time.Instant;
import java.util.UUID;

import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.catalogue.domain.Product;
import jakarta.persistence.*;

@Entity
@Table(name = "customer_wishlist_items", uniqueConstraints = @UniqueConstraint(
	name = "customer_wishlist_product_unique", columnNames = {"customer_id", "product_id"}))
public class CustomerWishlistItem {
	@Id @Column(nullable = false, updatable = false) private UUID id;
	@ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "customer_id", nullable = false) private UserAccount customer;
	@ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "product_id", nullable = false) private Product product;
	@Column(name = "created_at", nullable = false, updatable = false) private Instant createdAt;
	protected CustomerWishlistItem() {}
	public CustomerWishlistItem(UserAccount customer, Product product) { this.customer = customer; this.product = product; }
	@PrePersist void initialize() { if (id == null) id = UUID.randomUUID(); if (createdAt == null) createdAt = Instant.now(); }
	public UUID getId() { return id; }
	public UserAccount getCustomer() { return customer; }
	public Product getProduct() { return product; }
	public Instant getCreatedAt() { return createdAt; }
}
