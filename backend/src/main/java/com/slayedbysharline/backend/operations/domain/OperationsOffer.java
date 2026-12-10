package com.slayedbysharline.backend.operations.domain;
import java.math.BigDecimal; import java.time.Instant; import java.util.UUID;
import com.slayedbysharline.backend.auth.domain.UserAccount; import com.slayedbysharline.backend.catalogue.domain.Product; import com.slayedbysharline.backend.catalogue.domain.ProductVariant;
import jakarta.persistence.*;
@Entity @Table(name="operations_offers") public class OperationsOffer {
 @Id @Column(nullable=false,updatable=false) private UUID id; @Column(nullable=false,length=120) private String name;
 @Column(name="discount_type",nullable=false,length=10) private String discountType; @Column(name="discount_value",nullable=false,precision=12,scale=2) private BigDecimal discountValue;
 @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="product_id") private Product product; @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="variant_id") private ProductVariant variant;
 @Column(name="starts_at",nullable=false) private Instant startsAt; @Column(name="ends_at",nullable=false) private Instant endsAt; @Column(nullable=false) private boolean active=true;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="created_by_user_id",nullable=false,updatable=false) private UserAccount createdBy;
 @Column(name="created_at",nullable=false,updatable=false) private Instant createdAt; @Column(name="updated_at",nullable=false) private Instant updatedAt;
 protected OperationsOffer(){} public OperationsOffer(String name,String type,BigDecimal value,Product product,ProductVariant variant,Instant starts,Instant ends,UserAccount actor){this.name=name;this.discountType=type;this.discountValue=value;this.product=product;this.variant=variant;this.startsAt=starts;this.endsAt=ends;this.createdBy=actor;}
 @PrePersist void init(){if(id==null)id=UUID.randomUUID();if(createdAt==null)createdAt=Instant.now();updatedAt=Instant.now();} @PreUpdate void touch(){updatedAt=Instant.now();}
 public UUID getId(){return id;} public String getName(){return name;} public String getDiscountType(){return discountType;} public BigDecimal getDiscountValue(){return discountValue;} public Product getProduct(){return product;} public ProductVariant getVariant(){return variant;} public Instant getStartsAt(){return startsAt;} public Instant getEndsAt(){return endsAt;} public boolean isActive(){return active;} public UserAccount getCreatedBy(){return createdBy;} public Instant getCreatedAt(){return createdAt;} public Instant getUpdatedAt(){return updatedAt;} public void setActive(boolean value){active=value;}
}
