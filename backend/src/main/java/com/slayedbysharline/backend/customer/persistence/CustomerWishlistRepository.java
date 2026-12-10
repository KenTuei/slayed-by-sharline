package com.slayedbysharline.backend.customer.persistence;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import com.slayedbysharline.backend.customer.domain.CustomerWishlistItem;

public interface CustomerWishlistRepository extends JpaRepository<CustomerWishlistItem, UUID> {
	@EntityGraph(attributePaths = "product")
	List<CustomerWishlistItem> findAllByCustomer_IdOrderByCreatedAtDesc(UUID customerId);
	boolean existsByCustomer_IdAndProduct_Id(UUID customerId, UUID productId);
	Optional<CustomerWishlistItem> findByCustomer_IdAndProduct_Id(UUID customerId, UUID productId);
}
