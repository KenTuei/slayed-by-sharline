package com.slayedbysharline.backend.orders.persistence;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;

import com.slayedbysharline.backend.orders.domain.CustomerOrderStatusHistory;

public interface CustomerOrderStatusHistoryRepository
		extends JpaRepository<CustomerOrderStatusHistory, UUID> {
	@EntityGraph(attributePaths = {"order", "actor"})
	java.util.List<CustomerOrderStatusHistory> findTop100ByOrderByChangedAtDesc();
	java.util.List<CustomerOrderStatusHistory> findAllByOrder_IdOrderByChangedAtAsc(java.util.UUID orderId);
}
