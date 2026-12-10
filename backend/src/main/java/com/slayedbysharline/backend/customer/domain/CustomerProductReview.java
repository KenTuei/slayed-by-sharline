package com.slayedbysharline.backend.customer.domain;

import java.time.Instant;
import java.util.UUID;
import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.catalogue.domain.Product;
import com.slayedbysharline.backend.orders.domain.CustomerOrder;
import jakarta.persistence.*;

@Entity
@Table(name="customer_product_reviews", uniqueConstraints=@UniqueConstraint(name="customer_product_order_review_unique", columnNames={"customer_id","product_id","order_id"}))
public class CustomerProductReview {
	@Id @Column(nullable=false,updatable=false) private UUID id;
	@ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="customer_id",nullable=false) private UserAccount customer;
	@ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="product_id",nullable=false) private Product product;
	@ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="order_id",nullable=false) private CustomerOrder order;
	@Column(nullable=false) private short rating;
	@Column(nullable=false,length=120) private String title;
	@Column(name="review_text",nullable=false,length=2000) private String reviewText;
	@Column(name="moderation_status",nullable=false,length=20) private String moderationStatus="PENDING";
	@Column(name="created_at",nullable=false,updatable=false) private Instant createdAt;
	@Column(name="moderated_at") private Instant moderatedAt;
	protected CustomerProductReview(){}
	public CustomerProductReview(UserAccount customer,Product product,CustomerOrder order,int rating,String title,String reviewText){this.customer=customer;this.product=product;this.order=order;this.rating=(short)rating;this.title=title;this.reviewText=reviewText;}
	public void moderate(String status){this.moderationStatus=status;this.moderatedAt=Instant.now();}
	@PrePersist void initialize(){if(id==null)id=UUID.randomUUID();if(createdAt==null)createdAt=Instant.now();}
	public UUID getId(){return id;} public UserAccount getCustomer(){return customer;} public Product getProduct(){return product;} public CustomerOrder getOrder(){return order;} public short getRating(){return rating;} public String getTitle(){return title;} public String getReviewText(){return reviewText;} public String getModerationStatus(){return moderationStatus;} public Instant getCreatedAt(){return createdAt;} public Instant getModeratedAt(){return moderatedAt;}
}
