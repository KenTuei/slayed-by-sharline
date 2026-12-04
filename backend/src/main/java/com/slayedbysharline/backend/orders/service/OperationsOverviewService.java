package com.slayedbysharline.backend.orders.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.slayedbysharline.backend.orders.api.OperationsOverviewResponse;
import com.slayedbysharline.backend.orders.domain.CustomerOrderStatus;
import com.slayedbysharline.backend.orders.persistence.CustomerOrderRepository;

@Service
public class OperationsOverviewService {

	private final CustomerOrderRepository orderRepository;

	public OperationsOverviewService(CustomerOrderRepository orderRepository) {
		this.orderRepository = orderRepository;
	}

	@Transactional(readOnly = true)
	public OperationsOverviewResponse getOverview() {
		return new OperationsOverviewResponse(
			orderRepository.countByStatus(CustomerOrderStatus.PENDING_CONFIRMATION),
			orderRepository.countByStatus(CustomerOrderStatus.CONFIRMED),
			orderRepository.countByStatus(CustomerOrderStatus.PROCESSING),
			orderRepository.countByStatus(CustomerOrderStatus.READY_FOR_DISPATCH),
			orderRepository.countByStatus(CustomerOrderStatus.OUT_FOR_DELIVERY),
			orderRepository.countByStatus(CustomerOrderStatus.DELIVERED));
	}
}
