package com.slayedbysharline.backend.orders.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.slayedbysharline.backend.orders.api.OrderResponse;
import com.slayedbysharline.backend.orders.api.OrderResponseMapper;
import com.slayedbysharline.backend.orders.domain.CustomerOrder;
import com.slayedbysharline.backend.orders.domain.CustomerOrderStatus;
import com.slayedbysharline.backend.orders.persistence.CustomerOrderRepository;

@Service
public class OperationsOrderService {

	private final CustomerOrderRepository orderRepository;

	public OperationsOrderService(CustomerOrderRepository orderRepository) {
		this.orderRepository = orderRepository;
	}

	@Transactional(readOnly = true)
	public List<OrderResponse> listOrders() {
		return orderRepository.findAllByOrderByCreatedAtDesc()
			.stream()
			.map(OrderResponseMapper::toResponse)
			.toList();
	}

	@Transactional
	public OrderResponse updateStatus(
			String orderReference,
			CustomerOrderStatus nextStatus) {
		CustomerOrder order = orderRepository.findByOrderReferenceForUpdate(orderReference)
			.orElseThrow(() -> new ResponseStatusException(
				HttpStatus.NOT_FOUND,
				"Order not found"));
		if (order.getStatus().nextFulfillmentStatus().filter(nextStatus::equals).isEmpty()) {
			throw new ResponseStatusException(
				HttpStatus.CONFLICT,
				"That order status transition is not available.");
		}
		order.advanceTo(nextStatus);
		return OrderResponseMapper.toResponse(order);
	}
}
