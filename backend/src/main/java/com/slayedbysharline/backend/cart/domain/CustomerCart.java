package com.slayedbysharline.backend.cart.domain;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import com.slayedbysharline.backend.auth.domain.UserAccount;

@Entity
@Table(name = "customer_carts")
public class CustomerCart {

	@Id
	@Column(nullable = false, updatable = false)
	private UUID id;

	@OneToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "customer_id", nullable = false, unique = true)
	private UserAccount customer;

	@OneToMany(mappedBy = "cart", cascade = CascadeType.ALL, orphanRemoval = true)
	private List<CustomerCartItem> items = new ArrayList<>();

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	@Column(name = "updated_at", nullable = false)
	private Instant updatedAt;

	protected CustomerCart() {
	}

	public CustomerCart(UserAccount customer) {
		this.customer = customer;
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

	public UserAccount getCustomer() {
		return customer;
	}

	public List<CustomerCartItem> getItems() {
		return items;
	}

	public void addItem(CustomerCartItem item) {
		items.add(item);
		item.setCart(this);
	}

	public void removeItem(CustomerCartItem item) {
		items.remove(item);
		item.setCart(null);
	}
}
