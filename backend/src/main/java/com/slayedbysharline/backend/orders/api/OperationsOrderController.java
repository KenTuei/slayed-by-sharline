package com.slayedbysharline.backend.orders.api;

import jakarta.validation.Valid;

import java.util.List;
import java.util.UUID;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.slayedbysharline.backend.orders.api.OrderPaymentSummaryResponse;
import com.slayedbysharline.backend.orders.api.RecordManualPaymentRequest;
import com.slayedbysharline.backend.orders.service.OperationsOrderService;
import com.slayedbysharline.backend.orders.service.OrderPaymentService;
import com.slayedbysharline.backend.admin.api.AdminDeliveryFeeRequest;

@RestController
@RequestMapping("/api/operations/orders")
public class OperationsOrderController {

	private final OperationsOrderService operationsOrderService;
	private final OrderPaymentService orderPaymentService;

	public OperationsOrderController(
			OperationsOrderService operationsOrderService,
			OrderPaymentService orderPaymentService) {
		this.operationsOrderService = operationsOrderService;
		this.orderPaymentService = orderPaymentService;
	}

	@GetMapping
	public List<OrderResponse> listOrders() {
		return operationsOrderService.listOrders();
	}

	@PostMapping("/{orderReference}/status")
	public OrderResponse updateStatus(
			@AuthenticationPrincipal Jwt jwt,
			@PathVariable String orderReference,
			@Valid @RequestBody UpdateOrderStatusRequest request) {
		return operationsOrderService.updateStatus(
			orderReference,
			request.status(),
			UUID.fromString(jwt.getSubject()));
	}
	@PutMapping("/{orderReference}/delivery-fee")
	public OrderResponse setDeliveryFee(
		        @PathVariable String orderReference,
				@Valid @RequestBody AdminDeliveryFeeRequest request) {
			return operationsOrderService.setDeliveryFee(
				orderReference,
				request.deliveryFeeKes());
	}

	@GetMapping("/{orderReference}/payments")
	public OrderPaymentSummaryResponse getPaymentSummary(
			@PathVariable String orderReference) {
		return orderPaymentService.getPaymentSummary(orderReference);
	}

	@PostMapping("/{orderReference}/payments")
	public OrderPaymentSummaryResponse recordManualPayment(
			@AuthenticationPrincipal Jwt jwt,
			@PathVariable String orderReference,
			@Valid @RequestBody RecordManualPaymentRequest request) {
		return orderPaymentService.recordManualPayment(
			orderReference,
			UUID.fromString(jwt.getSubject()),
			request);
	}
}
