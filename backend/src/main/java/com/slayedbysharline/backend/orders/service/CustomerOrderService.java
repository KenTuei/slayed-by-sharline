package com.slayedbysharline.backend.orders.service;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.slayedbysharline.backend.cart.domain.CustomerCart;
import com.slayedbysharline.backend.cart.domain.CustomerCartItem;
import com.slayedbysharline.backend.cart.persistence.CustomerCartRepository;
import com.slayedbysharline.backend.catalogue.domain.ProductStatus;
import com.slayedbysharline.backend.catalogue.domain.ProductVariant;
import com.slayedbysharline.backend.catalogue.persistence.ProductVariantRepository;
import com.slayedbysharline.backend.orders.api.OrderResponse;
import com.slayedbysharline.backend.orders.api.OrderResponseMapper;
import com.slayedbysharline.backend.orders.api.PlaceOrderRequest;
import com.slayedbysharline.backend.orders.domain.CustomerOrder;
import com.slayedbysharline.backend.orders.domain.CustomerOrderItem;
import com.slayedbysharline.backend.orders.domain.CustomerOrderStatus;
import com.slayedbysharline.backend.customer.api.CustomerPortalDtos.OrderUpdateResponse;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;
import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.orders.persistence.CustomerOrderStatusHistoryRepository;
import com.slayedbysharline.backend.orders.domain.OrderFulfillmentType;
import com.slayedbysharline.backend.orders.persistence.CustomerOrderRepository;

@Service
public class CustomerOrderService {
	@Autowired(required = false)
	private CustomerOrderStatusHistoryRepository statusHistoryRepository;
	@Autowired(required = false)
	private com.slayedbysharline.backend.operations.service.OperationsOfferService offerService;

	private final CustomerCartRepository cartRepository;
	private final CustomerOrderRepository orderRepository;
	private final ProductVariantRepository variantRepository;
	private final UserAccountRepository userAccountRepository;

	public CustomerOrderService(
			CustomerCartRepository cartRepository,
			CustomerOrderRepository orderRepository,
			ProductVariantRepository variantRepository,
			UserAccountRepository userAccountRepository) {
		this.cartRepository = cartRepository;
		this.orderRepository = orderRepository;
		this.variantRepository = variantRepository;
		this.userAccountRepository = userAccountRepository;
	}

	@Transactional
	public OrderResponse placeOrder(UUID customerId, PlaceOrderRequest request) {
		UserAccount customer = userAccountRepository.findById(customerId)
			.orElseThrow(() -> new OrderPlacementRequirementException("ACCOUNT_UNAVAILABLE", "Your customer account could not be verified. Please sign in again."));
		if (!customer.isEmailVerified()) throw new OrderPlacementRequirementException("EMAIL_UNVERIFIED", "Verify your email address before placing an order.");
		String phone = customer.getPhoneNumber();
		if (phone == null || phone.isBlank()) throw new OrderPlacementRequirementException("PHONE_MISSING", "Add a Kenyan phone number to your account before placing an order.");
		if (!phone.matches("\\+254[17][0-9]{8}")) throw new OrderPlacementRequirementException("PHONE_INVALID", "Update your account with a valid Kenyan phone number before placing an order.");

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
					|| variant.getProduct().getStatus() != ProductStatus.ACTIVE
					|| !variant.getProduct().isStorefrontVisible()) {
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
			BigDecimal sellingPrice = offerService == null ? variant.getPriceKes() : offerService.discountedPrice(variant, java.time.Instant.now());
			if (readyQuantity > 0) {
				order.addItem(new CustomerOrderItem(
					variant,
					OrderFulfillmentType.READY_STOCK,
					readyQuantity,
					sellingPrice));
			}
			if (preorderQuantity > 0) {
				order.addItem(new CustomerOrderItem(
					variant,
					OrderFulfillmentType.PREORDER,
					preorderQuantity,
					sellingPrice));
			}
			subtotal = subtotal.add(
				sellingPrice.multiply(BigDecimal.valueOf(quantity)));
		}

		order.setItemSubtotalKes(subtotal);
		CustomerOrder savedOrder = orderRepository.saveAndFlush(order);
		cart.getItems().clear();
		return OrderResponseMapper.toResponse(savedOrder);
	}

	@Transactional(readOnly = true)
	public List<OrderResponse> listOrders(UUID customerId) {
		return orderRepository.findAllByCustomer_IdOrderByCreatedAtDesc(customerId)
			.stream()
			.map(OrderResponseMapper::toResponse)
			.toList();
	}

	@Transactional(readOnly = true)
	public OrderResponse getOrder(UUID customerId, String orderReference) {
		return orderRepository.findByOrderReferenceAndCustomer_Id(orderReference, customerId)
			.map(OrderResponseMapper::toResponse)
			.orElseThrow(() -> new ResponseStatusException(
				HttpStatus.NOT_FOUND,
				"Order not found"));
	}

	@Transactional(readOnly = true)
	public List<OrderUpdateResponse> getCustomerUpdates(UUID customerId, String orderReference) {
		CustomerOrder order = orderRepository.findByOrderReferenceAndCustomer_Id(orderReference, customerId)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
		if (statusHistoryRepository == null) return List.of();
		return statusHistoryRepository.findAllByOrder_IdOrderByChangedAtAsc(order.getId()).stream()
			.map(update -> new OrderUpdateResponse(
				update.getFromStatus() == null ? null : update.getFromStatus().name(),
				update.getToStatus().name(),
				update.getChangedAt()))
			.toList();
	}

	@Transactional
	public OrderResponse cancelOrder(UUID customerId, String orderReference) {
		CustomerOrder order = orderRepository
			.findByReferenceAndCustomerIdForUpdate(orderReference, customerId)
			.orElseThrow(() -> new ResponseStatusException(
				HttpStatus.NOT_FOUND,
				"Order not found"));
		if (order.getStatus() == CustomerOrderStatus.CANCELLED) {
			return OrderResponseMapper.toResponse(order);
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
		return OrderResponseMapper.toResponse(order);
	}

	private Map<UUID, ProductVariant> lockVariants(Collection<UUID> variantIds) {
		if (variantIds.isEmpty()) {
			return Map.of();
		}
		return variantRepository.findAllByIdInForUpdate(variantIds).stream()
			.collect(Collectors.toMap(ProductVariant::getId, Function.identity()));
	}

}
