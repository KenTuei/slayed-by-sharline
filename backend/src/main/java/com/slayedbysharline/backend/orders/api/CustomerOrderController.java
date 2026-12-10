package com.slayedbysharline.backend.orders.api;

import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.slayedbysharline.backend.orders.service.CustomerOrderService;
import com.slayedbysharline.backend.customer.api.CustomerPortalDtos.OrderUpdateResponse;

@RestController
@RequestMapping("/api/orders")
public class CustomerOrderController {

	private final CustomerOrderService orderService;

	public CustomerOrderController(CustomerOrderService orderService) {
		this.orderService = orderService;
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public OrderResponse placeOrder(
			@AuthenticationPrincipal Jwt jwt,
			@Valid @RequestBody PlaceOrderRequest request) {
		return orderService.placeOrder(customerId(jwt), request);
	}

	@GetMapping
	public List<OrderResponse> listOrders(@AuthenticationPrincipal Jwt jwt) {
		return orderService.listOrders(customerId(jwt));
	}

	@GetMapping("/{orderReference}")
	public OrderResponse getOrder(
			@AuthenticationPrincipal Jwt jwt,
			@PathVariable String orderReference) {
		return orderService.getOrder(customerId(jwt), orderReference);
	}

	@GetMapping("/{orderReference}/updates")
	public List<OrderUpdateResponse> customerUpdates(
			@AuthenticationPrincipal Jwt jwt,
			@PathVariable String orderReference) {
		return orderService.getCustomerUpdates(customerId(jwt), orderReference);
	}

	@PostMapping("/{orderReference}/cancel")
	public OrderResponse cancelOrder(
			@AuthenticationPrincipal Jwt jwt,
			@PathVariable String orderReference) {
		return orderService.cancelOrder(customerId(jwt), orderReference);
	}

	private UUID customerId(Jwt jwt) {
		return UUID.fromString(jwt.getSubject());
	}
}
