package com.slayedbysharline.backend.cart.api;

import java.util.UUID;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.slayedbysharline.backend.cart.service.CustomerCartService;

@RestController
@RequestMapping("/api/cart")
public class CustomerCartController {

	private final CustomerCartService cartService;

	public CustomerCartController(CustomerCartService cartService) {
		this.cartService = cartService;
	}

	@PostMapping("/preview")
	public CartResponse preview(@Valid @RequestBody CartPreviewRequest request) {
		return cartService.preview(request);
	}

	@GetMapping
	public CartResponse getCart(@AuthenticationPrincipal Jwt jwt) {
		return cartService.getCart(customerId(jwt));
	}

	@PostMapping("/items")
	public CartResponse addItem(
			@AuthenticationPrincipal Jwt jwt,
			@Valid @RequestBody CartItemRequest request) {
		return cartService.addItem(customerId(jwt), request);
	}

	@PutMapping("/items/{variantId}")
	public CartResponse updateItem(
			@AuthenticationPrincipal Jwt jwt,
			@PathVariable UUID variantId,
			@Valid @RequestBody CartItemRequest request) {
		if (!variantId.equals(request.variantId())) {
			throw new ResponseStatusException(
				HttpStatus.BAD_REQUEST,
				"The product option does not match the request path");
		}
		return cartService.updateItem(customerId(jwt), variantId, request.quantity());
	}

	@DeleteMapping("/items/{variantId}")
	public CartResponse removeItem(
			@AuthenticationPrincipal Jwt jwt,
			@PathVariable UUID variantId) {
		return cartService.removeItem(customerId(jwt), variantId);
	}

	@PostMapping("/merge")
	public CartResponse mergeGuestCart(
			@AuthenticationPrincipal Jwt jwt,
			@Valid @RequestBody CartMergeRequest request) {
		return cartService.mergeGuestCart(customerId(jwt), request);
	}

	private UUID customerId(Jwt jwt) {
		if (jwt == null || !jwt.getClaimAsStringList("roles").contains("CUSTOMER")) {
			throw new ResponseStatusException(
				HttpStatus.UNAUTHORIZED,
				"Customer sign-in is required");
		}
		return UUID.fromString(jwt.getSubject());
	}
}
