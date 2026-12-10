package com.slayedbysharline.backend.operations.domain;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.catalogue.domain.ProductVariant;
import jakarta.persistence.*;
@Entity @Table(name="operations_price_changes")
public class OperationsPriceChange {
 @Id @Column(nullable=false,updatable=false) private UUID id;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="variant_id",nullable=false,updatable=false) private ProductVariant variant;
 @Column(name="previous_price_kes",nullable=false,updatable=false,precision=12,scale=2) private BigDecimal previousPriceKes;
 @Column(name="new_price_kes",nullable=false,updatable=false,precision=12,scale=2) private BigDecimal newPriceKes;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="changed_by_user_id",nullable=false,updatable=false) private UserAccount changedBy;
 @Column(name="changed_at",nullable=false,updatable=false) private Instant changedAt;
 protected OperationsPriceChange() {}
 public OperationsPriceChange(ProductVariant variant, BigDecimal previous, BigDecimal next, UserAccount actor) { this.variant=variant; this.previousPriceKes=previous; this.newPriceKes=next; this.changedBy=actor; }
 @PrePersist void init() { if(id==null) id=UUID.randomUUID(); if(changedAt==null) changedAt=Instant.now(); }
 public UUID getId(){return id;} public ProductVariant getVariant(){return variant;} public BigDecimal getPreviousPriceKes(){return previousPriceKes;} public BigDecimal getNewPriceKes(){return newPriceKes;} public UserAccount getChangedBy(){return changedBy;} public Instant getChangedAt(){return changedAt;}
}
