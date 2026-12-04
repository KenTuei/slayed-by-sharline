package com.slayedbysharline.backend.admin.api;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.slayedbysharline.backend.orders.api.OrderResponse;
import com.slayedbysharline.backend.orders.service.OperationsOrderService;

@RestController
@RequestMapping("/api/admin/orders")
public class AdminOrderController {

	private final OperationsOrderService operationsOrderService;

	public AdminOrderController(OperationsOrderService operationsOrderService) {
		this.operationsOrderService = operationsOrderService;
	}

	@PutMapping("/{orderReference}/delivery-fee")
	public OrderResponse setDeliveryFee(
			@PathVariable String orderReference,
			@Valid @RequestBody AdminDeliveryFeeRequest request) {
		return operationsOrderService.setDeliveryFee(
			orderReference,
			request.deliveryFeeKes());
	}
}
