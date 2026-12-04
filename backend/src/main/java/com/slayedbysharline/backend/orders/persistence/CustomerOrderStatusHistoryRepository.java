package com.slayedbysharline.backend.orders.persistence;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.slayedbysharline.backend.orders.domain.CustomerOrderStatusHistory;

public interface CustomerOrderStatusHistoryRepository
		extends JpaRepository<CustomerOrderStatusHistory, UUID> {
}
