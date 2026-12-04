package com.slayedbysharline.backend.orders.api;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.slayedbysharline.backend.orders.service.OperationsOrderService;

@RestController
@RequestMapping("/api/operations/orders")
public class OperationsOrderController {

	private final OperationsOrderService operationsOrderService;

	public OperationsOrderController(OperationsOrderService operationsOrderService) {
		this.operationsOrderService = operationsOrderService;
	}

	@GetMapping
	public List<OrderResponse> listOrders() {
		return operationsOrderService.listOrders();
	}

	@PostMapping("/{orderReference}/status")
	public OrderResponse updateStatus(
			@PathVariable String orderReference,
			@Valid @RequestBody UpdateOrderStatusRequest request) {
		return operationsOrderService.updateStatus(orderReference, request.status());
	}
}
