package com.slayedbysharline.backend.orders.service;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;
import com.slayedbysharline.backend.orders.api.OrderResponse;
import com.slayedbysharline.backend.orders.api.OrderResponseMapper;
import com.slayedbysharline.backend.orders.domain.CustomerOrder;
import com.slayedbysharline.backend.orders.domain.CustomerOrderStatusHistory;
import com.slayedbysharline.backend.orders.domain.CustomerOrderStatus;
import com.slayedbysharline.backend.orders.persistence.CustomerOrderRepository;
import com.slayedbysharline.backend.orders.persistence.CustomerOrderStatusHistoryRepository;

@Service
public class OperationsOrderService {

	private final CustomerOrderRepository orderRepository;
	private final CustomerOrderStatusHistoryRepository statusHistoryRepository;
	private final UserAccountRepository userAccountRepository;

	public OperationsOrderService(
			CustomerOrderRepository orderRepository,
			CustomerOrderStatusHistoryRepository statusHistoryRepository,
			UserAccountRepository userAccountRepository) {
		this.orderRepository = orderRepository;
		this.statusHistoryRepository = statusHistoryRepository;
		this.userAccountRepository = userAccountRepository;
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
			CustomerOrderStatus nextStatus,
			UUID actorId) {
		CustomerOrder order = orderRepository.findByOrderReferenceForUpdate(orderReference)
			.orElseThrow(() -> new ResponseStatusException(
				HttpStatus.NOT_FOUND,
				"Order not found"));
		if (order.getStatus().nextFulfillmentStatus().filter(nextStatus::equals).isEmpty()) {
			throw new ResponseStatusException(
				HttpStatus.CONFLICT,
				"That order status transition is not available.");
		}
		if (nextStatus == CustomerOrderStatus.CONFIRMED && order.getDeliveryFeeKes() == null) {
			throw new ResponseStatusException(
				HttpStatus.CONFLICT,
				"An admin must set the Nairobi delivery fee before order confirmation.");
		}
		UserAccount actor = userAccountRepository.findById(actorId)
			.orElseThrow(() -> new ResponseStatusException(
				HttpStatus.UNAUTHORIZED,
				"The signed-in staff account could not be found."));
		CustomerOrderStatus previousStatus = order.getStatus();
		order.advanceTo(nextStatus);
		statusHistoryRepository.save(new CustomerOrderStatusHistory(
			order,
			previousStatus,
			nextStatus,
			actor));
		return OrderResponseMapper.toResponse(order);
	}

	@Transactional
	public OrderResponse setDeliveryFee(String orderReference, BigDecimal deliveryFeeKes) {
		CustomerOrder order = orderRepository.findByOrderReferenceForUpdate(orderReference)
			.orElseThrow(() -> new ResponseStatusException(
				HttpStatus.NOT_FOUND,
				"Order not found"));
		try {
			order.setDeliveryFeeKes(deliveryFeeKes);
		}
		catch (IllegalStateException | IllegalArgumentException exception) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, exception.getMessage());
		}
		return OrderResponseMapper.toResponse(order);
	}
}
