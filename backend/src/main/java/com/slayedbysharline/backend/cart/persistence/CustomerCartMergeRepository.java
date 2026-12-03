package com.slayedbysharline.backend.cart.persistence;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.slayedbysharline.backend.cart.domain.CustomerCartMerge;

public interface CustomerCartMergeRepository extends JpaRepository<CustomerCartMerge, UUID> {

	boolean existsByCustomer_IdAndMergeId(UUID customerId, UUID mergeId);
}
