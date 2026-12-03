package com.slayedbysharline.backend.orders.service;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.slayedbysharline.backend.cart.domain.CustomerCart;
import com.slayedbysharline.backend.cart.domain.CustomerCartItem;
import com.slayedbysharline.backend.cart.persistence.CustomerCartRepository;
import com.slayedbysharline.backend.catalogue.domain.ProductStatus;
import com.slayedbysharline.backend.catalogue.domain.ProductVariant;
import com.slayedbysharline.backend.catalogue.persistence.ProductVariantRepository;
import com.slayedbysharline.backend.orders.api.OrderItemResponse;
import com.slayedbysharline.backend.orders.api.OrderResponse;
import com.slayedbysharline.backend.orders.api.PlaceOrderRequest;
import com.slayedbysharline.backend.orders.domain.CustomerOrder;
import com.slayedbysharline.backend.orders.domain.CustomerOrderItem;
import com.slayedbysharline.backend.orders.domain.CustomerOrderStatus;
import com.slayedbysharline.backend.orders.domain.OrderFulfillmentType;
import com.slayedbysharline.backend.orders.persistence.CustomerOrderRepository;

@Service
public class CustomerOrderService {

	private final CustomerCartRepository cartRepository;
	private final CustomerOrderRepository orderRepository;
	private final ProductVariantRepository variantRepository;

	public CustomerOrderService(
			CustomerCartRepository cartRepository,
			CustomerOrderRepository orderRepository,
			ProductVariantRepository variantRepository) {
		this.cartRepository = cartRepository;
		this.orderRepository = orderRepository;
		this.variantRepository = variantRepository;
	}

	@Transactional
	public OrderResponse placeOrder(UUID customerId, PlaceOrderRequest request) {
		CustomerCart cart = cartRepository.findByCustomerIdForUpdate(customerId)
			.orElseThrow(() -> new ResponseStatusException(
				HttpStatus.CONFLICT,
				"Your shopping bag is empty"));
		if (cart.getItems().isEmpty()) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Your shopping bag is empty");
		}

		List<CustomerCartItem> cartItems = List.copyOf(cart.getItems());
		Map<UUID, ProductVariant> variants = lockVariants(
			cartItems.stream().map(item -> item.getVariant().getId()).toList());
		CustomerOrder order = new CustomerOrder(
			cart.getCustomer(),
			request.customerName().trim(),
			request.customerEmail().trim(),
			request.customerPhone().trim(),
			request.streetAddress().trim(),
			request.areaEstate().trim(),
			request.buildingOrLandmark().trim(),
			BigDecimal.ZERO);
		BigDecimal subtotal = BigDecimal.ZERO;

		for (CustomerCartItem cartItem : cartItems) {
			ProductVariant variant = variants.get(cartItem.getVariant().getId());
			if (variant == null || !variant.isActive()
					|| variant.getProduct().getStatus() != ProductStatus.ACTIVE) {
				throw new ResponseStatusException(
					HttpStatus.CONFLICT,
					"An item in your shopping bag is no longer available");
			}
			int quantity = cartItem.getQuantity();
			if (quantity > 99) {
				throw new ResponseStatusException(
					HttpStatus.CONFLICT,
					"Reduce each item to 99 or fewer before placing your order");
			}

			int readyQuantity = Math.min(quantity, variant.getStockOnHand());
			int preorderQuantity = quantity - readyQuantity;
			if (preorderQuantity > 0 && !variant.isPreorderEnabled()) {
				throw new ResponseStatusException(
					HttpStatus.CONFLICT,
					"Stock changed for an item in your shopping bag. Please review its quantity.");
			}

			variant.reserveReadyStock(readyQuantity);
			if (readyQuantity > 0) {
				order.addItem(new CustomerOrderItem(
					variant,
					OrderFulfillmentType.READY_STOCK,
					readyQuantity,
					variant.getPriceKes()));
			}
			if (preorderQuantity > 0) {
				order.addItem(new CustomerOrderItem(
					variant,
					OrderFulfillmentType.PREORDER,
					preorderQuantity,
					variant.getPriceKes()));
			}
			subtotal = subtotal.add(
				variant.getPriceKes().multiply(BigDecimal.valueOf(quantity)));
		}

		order.setItemSubtotalKes(subtotal);
		CustomerOrder savedOrder = orderRepository.saveAndFlush(order);
		cart.getItems().clear();
		return toResponse(savedOrder);
	}

	@Transactional(readOnly = true)
	public List<OrderResponse> listOrders(UUID customerId) {
		return orderRepository.findAllByCustomer_IdOrderByCreatedAtDesc(customerId)
			.stream()
			.map(this::toResponse)
			.toList();
	}

	@Transactional(readOnly = true)
	public OrderResponse getOrder(UUID customerId, String orderReference) {
		return orderRepository.findByOrderReferenceAndCustomer_Id(orderReference, customerId)
			.map(this::toResponse)
			.orElseThrow(() -> new ResponseStatusException(
				HttpStatus.NOT_FOUND,
				"Order not found"));
	}

	@Transactional
	public OrderResponse cancelOrder(UUID customerId, String orderReference) {
		CustomerOrder order = orderRepository
			.findByReferenceAndCustomerIdForUpdate(orderReference, customerId)
			.orElseThrow(() -> new ResponseStatusException(
				HttpStatus.NOT_FOUND,
				"Order not found"));
		if (order.getStatus() == CustomerOrderStatus.CANCELLED) {
			return toResponse(order);
		}
		if (order.getStatus() != CustomerOrderStatus.PENDING_CONFIRMATION) {
			throw new ResponseStatusException(
				HttpStatus.CONFLICT,
				"This order can no longer be cancelled online");
		}

		List<CustomerOrderItem> readyItems = order.getItems().stream()
			.filter(item -> item.getFulfillmentType() == OrderFulfillmentType.READY_STOCK)
			.toList();
		Map<UUID, ProductVariant> variants = lockVariants(
			readyItems.stream().map(item -> item.getVariant().getId()).distinct().toList());
		for (CustomerOrderItem item : readyItems) {
			ProductVariant variant = variants.get(item.getVariant().getId());
			if (variant == null) {
				throw new IllegalStateException("Reserved product variant could not be loaded.");
			}
			variant.releaseReadyStock(item.getQuantity());
		}
		order.cancel();
		return toResponse(order);
	}

	private Map<UUID, ProductVariant> lockVariants(Collection<UUID> variantIds) {
		if (variantIds.isEmpty()) {
			return Map.of();
		}
		return variantRepository.findAllByIdInForUpdate(variantIds).stream()
			.collect(Collectors.toMap(ProductVariant::getId, Function.identity()));
	}

	private OrderResponse toResponse(CustomerOrder order) {
		return new OrderResponse(
			order.getOrderReference(),
			order.getStatus(),
			order.getCreatedAt(),
			order.getCustomerName(),
			order.getCustomerEmail(),
			order.getCustomerPhone(),
			order.getStreetAddress(),
			order.getAreaEstate(),
			order.getBuildingOrLandmark(),
			order.getItemSubtotalKes(),
			order.getDeliveryFeeKes(),
			order.getOrderTotalKes(),
			order.getItems().stream()
				.map(item -> new OrderItemResponse(
					item.getProductName(),
					item.getSku(),
					item.getSizeLabel(),
					item.getColorName(),
					item.getFulfillmentType(),
					item.getQuantity(),
					item.getUnitPriceKes(),
					item.getLineTotalKes()))
				.toList());
	}
}
