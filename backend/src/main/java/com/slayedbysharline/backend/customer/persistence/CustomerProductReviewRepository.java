package com.slayedbysharline.backend.customer.persistence;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import com.slayedbysharline.backend.customer.domain.CustomerProductReview;

public interface CustomerProductReviewRepository extends JpaRepository<CustomerProductReview, UUID> {
	@EntityGraph(attributePaths = {"product", "order"})
	List<CustomerProductReview> findAllByCustomer_IdOrderByCreatedAtDesc(UUID customerId);
	@EntityGraph(attributePaths = {"product", "order", "customer"})
	List<CustomerProductReview> findAllByModerationStatusOrderByCreatedAtAsc(String moderationStatus);
	Optional<CustomerProductReview> findById(UUID id);
	boolean existsByCustomer_IdAndProduct_IdAndOrder_Id(UUID customerId, UUID productId, UUID orderId);
}
