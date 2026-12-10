package com.slayedbysharline.backend.customer.domain;

import java.time.Instant;
import java.util.UUID;
import com.slayedbysharline.backend.auth.domain.UserAccount;
import jakarta.persistence.*;

@Entity
@Table(name = "customer_addresses")
public class CustomerAddress {
	@Id @Column(nullable = false, updatable = false) private UUID id;
	@ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "customer_id", nullable = false) private UserAccount customer;
	@Column(nullable = false, length = 60) private String label;
	@Column(name = "customer_phone", nullable = false, length = 30) private String customerPhone;
	@Column(name = "street_address", nullable = false, length = 255) private String streetAddress;
	@Column(name = "area_estate", nullable = false, length = 160) private String areaEstate;
	@Column(name = "building_or_landmark", nullable = false, length = 160) private String buildingOrLandmark;
	@Column(name = "is_default", nullable = false) private boolean isDefault;
	@Column(name = "created_at", nullable = false, updatable = false) private Instant createdAt;
	@Column(name = "updated_at", nullable = false) private Instant updatedAt;
	protected CustomerAddress() {}
	public CustomerAddress(UserAccount customer, String label, String phone, String street, String area, String landmark, boolean isDefault) { this.customer=customer; this.label=label; this.customerPhone=phone; this.streetAddress=street; this.areaEstate=area; this.buildingOrLandmark=landmark; this.isDefault=isDefault; }
	public void update(String label, String phone, String street, String area, String landmark, boolean isDefault) { this.label=label; this.customerPhone=phone; this.streetAddress=street; this.areaEstate=area; this.buildingOrLandmark=landmark; this.isDefault=isDefault; }
	public void setDefault(boolean value) { this.isDefault=value; }
	@PrePersist void initialize() { if(id==null)id=UUID.randomUUID(); if(createdAt==null)createdAt=Instant.now(); updatedAt=Instant.now(); }
	@PreUpdate void touch() { updatedAt=Instant.now(); }
	public UUID getId(){return id;} public UserAccount getCustomer(){return customer;} public String getLabel(){return label;} public String getCustomerPhone(){return customerPhone;} public String getStreetAddress(){return streetAddress;} public String getAreaEstate(){return areaEstate;} public String getBuildingOrLandmark(){return buildingOrLandmark;} public boolean isDefault(){return isDefault;} public Instant getCreatedAt(){return createdAt;} public Instant getUpdatedAt(){return updatedAt;}
}
