package com.slayedbysharline.backend.cart.service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;
import com.slayedbysharline.backend.cart.api.CartAvailability;
import com.slayedbysharline.backend.cart.api.CartItemRequest;
import com.slayedbysharline.backend.cart.api.CartLineResponse;
import com.slayedbysharline.backend.cart.api.CartMergeRequest;
import com.slayedbysharline.backend.cart.api.CartPreviewRequest;
import com.slayedbysharline.backend.cart.api.CartResponse;
import com.slayedbysharline.backend.catalogue.storage.ImageStorageService;
import com.slayedbysharline.backend.cart.domain.CustomerCart;
import com.slayedbysharline.backend.cart.domain.CustomerCartItem;
import com.slayedbysharline.backend.cart.domain.CustomerCartMerge;
import com.slayedbysharline.backend.cart.persistence.CustomerCartRepository;
import com.slayedbysharline.backend.cart.persistence.CustomerCartMergeRepository;
import com.slayedbysharline.backend.catalogue.domain.Product;
import com.slayedbysharline.backend.catalogue.domain.ProductImage;
import com.slayedbysharline.backend.catalogue.domain.ProductStatus;
import com.slayedbysharline.backend.catalogue.domain.ProductVariant;
import com.slayedbysharline.backend.catalogue.persistence.ProductImageRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductVariantRepository;

@Service
public class CustomerCartService {
	@Autowired(required = false)
	private com.slayedbysharline.backend.operations.service.OperationsOfferService offerService;

	public static final int MAX_LINE_QUANTITY = 99;

	private final CustomerCartRepository cartRepository;
	private final CustomerCartMergeRepository mergeRepository;
	private final UserAccountRepository userAccountRepository;
	private final ProductVariantRepository variantRepository;
	private final ProductImageRepository imageRepository;
	private final ImageStorageService imageStorageService;
	public CustomerCartService(
			CustomerCartRepository cartRepository,
			CustomerCartMergeRepository mergeRepository,
			UserAccountRepository userAccountRepository,
			ProductVariantRepository variantRepository,
			ProductImageRepository imageRepository,
			ImageStorageService imageStorageService) {
		this.cartRepository = cartRepository;
		this.mergeRepository = mergeRepository;
		this.userAccountRepository = userAccountRepository;
		this.variantRepository = variantRepository;
		this.imageRepository = imageRepository;
		this.imageStorageService = imageStorageService;
	}

	@Transactional(readOnly = true)
	public CartResponse preview(CartPreviewRequest request) {
		return toResponse(normalizeItems(request.items()));
	}

	@Transactional(readOnly = true)
	public CartResponse getCart(UUID customerId) {
		return cartRepository.findByCustomer_Id(customerId)
			.map(cart -> toResponse(cart.getItems().stream()
				.map(item -> new CartItemRequest(item.getVariant().getId(), item.getQuantity()))
				.toList()))
			.orElseGet(() -> toResponse(List.of()));
	}

	@Transactional
	public CartResponse addItem(UUID customerId, CartItemRequest request) {
		CustomerCart cart = getOrCreateLockedCart(customerId);
		ProductVariant variant = getActiveVariant(request.variantId());
		CustomerCartItem existing = cart.getItems().stream()
			.filter(item -> item.getVariant().getId().equals(request.variantId()))
			.findFirst()
			.orElse(null);
		int requestedQuantity = existing == null
			? request.quantity() : safeAdd(existing.getQuantity(), request.quantity());
		validateRequestedAvailability(variant, requestedQuantity);
		if (existing == null) {
			cart.addItem(new CustomerCartItem(variant, request.quantity()));
		} else {
			existing.setQuantity(requestedQuantity);
		}
		cartRepository.save(cart);
		return toResponse(cart.getItems().stream()
			.map(item -> new CartItemRequest(item.getVariant().getId(), item.getQuantity()))
			.toList());
	}

	@Transactional
	public CartResponse updateItem(UUID customerId, UUID variantId, int quantity) {
		CustomerCart cart = getLockedCart(customerId);
		CustomerCartItem item = findItem(cart, variantId);
		ProductVariant variant = getActiveVariant(variantId);
		validateRequestedAvailability(variant, quantity);
		item.setQuantity(quantity);
		return toResponse(cart.getItems().stream()
			.map(cartItem -> new CartItemRequest(
				cartItem.getVariant().getId(),
				cartItem.getQuantity()))
			.toList());
	}

	@Transactional
	public CartResponse removeItem(UUID customerId, UUID variantId) {
		CustomerCart cart = getLockedCart(customerId);
		cart.removeItem(findItem(cart, variantId));
		return toResponse(cart.getItems().stream()
			.map(item -> new CartItemRequest(item.getVariant().getId(), item.getQuantity()))
			.toList());
	}

	@Transactional
	public CartResponse mergeGuestCart(UUID customerId, CartMergeRequest request) {
		CustomerCart cart = getOrCreateLockedCart(customerId);
		if (mergeRepository.existsByCustomer_IdAndMergeId(customerId, request.mergeId())) {
			return toResponse(cart.getItems().stream()
				.map(item -> new CartItemRequest(item.getVariant().getId(), item.getQuantity()))
				.toList());
		}
		mergeRepository.save(new CustomerCartMerge(cart.getCustomer(), request.mergeId()));
		Map<UUID, Integer> incoming = normalizeItems(request.items()).stream()
			.collect(Collectors.toMap(
				CartItemRequest::variantId,
				CartItemRequest::quantity,
				(first, ignored) -> first,
				LinkedHashMap::new));
		for (Map.Entry<UUID, Integer> entry : incoming.entrySet()) {
			ProductVariant variant = getActiveVariant(entry.getKey());
			CustomerCartItem existing = cart.getItems().stream()
				.filter(item -> item.getVariant().getId().equals(entry.getKey()))
				.findFirst()
				.orElse(null);
			if (existing == null) {
				validateRequestedAvailability(variant, entry.getValue());
				cart.addItem(new CustomerCartItem(variant, entry.getValue()));
			} else {
				int requestedQuantity = safeAdd(existing.getQuantity(), entry.getValue());
				validateRequestedAvailability(variant, requestedQuantity);
				existing.setQuantity(requestedQuantity);
			}
		}
		cartRepository.save(cart);
		return toResponse(cart.getItems().stream()
			.map(item -> new CartItemRequest(item.getVariant().getId(), item.getQuantity()))
			.toList());
	}

	private CustomerCart getOrCreateLockedCart(UUID customerId) {
		var existingCart = cartRepository.findByCustomerIdForUpdate(customerId);
		if (existingCart.isPresent()) {
			return existingCart.get();
		}
		UserAccount customer = userAccountRepository.findByIdForUpdate(customerId)
			.orElseThrow(() -> new ResponseStatusException(
				HttpStatus.UNAUTHORIZED,
				"Customer account was not found"));
		return cartRepository.findByCustomerIdForUpdate(customerId)
			.orElseGet(() -> cartRepository.save(new CustomerCart(customer)));
	}

	private CustomerCart getLockedCart(UUID customerId) {
		return cartRepository.findByCustomerIdForUpdate(customerId)
			.orElseThrow(() -> new ResponseStatusException(
				HttpStatus.NOT_FOUND,
				"Shopping bag not found"));
	}

	private CustomerCartItem findItem(CustomerCart cart, UUID variantId) {
		return cart.getItems().stream()
			.filter(item -> item.getVariant().getId().equals(variantId))
			.findFirst()
			.orElseThrow(() -> new ResponseStatusException(
				HttpStatus.NOT_FOUND,
				"Shopping bag item not found"));
	}

	private ProductVariant getActiveVariant(UUID variantId) {
		ProductVariant variant = variantRepository.findById(variantId)
			.orElseThrow(() -> new ResponseStatusException(
				HttpStatus.NOT_FOUND,
				"Product option not found"));
		if (!variant.isActive() || variant.getProduct().getStatus() != ProductStatus.ACTIVE
				|| !variant.getProduct().isStorefrontVisible()) {
			throw new ResponseStatusException(
				HttpStatus.CONFLICT,
				"This product option is no longer available");
		}
		return variant;
	}

	private void validateRequestedAvailability(ProductVariant variant, int quantity) {
		if (quantity > variant.getStockOnHand() && !variant.isPreorderEnabled()) {
			throw new ResponseStatusException(HttpStatus.CONFLICT,
				variant.getStockOnHand() == 0
					? "This product option is out of stock."
					: "Only " + variant.getStockOnHand() + " unit(s) of this option are currently available.");
		}
	}

	private List<CartItemRequest> normalizeItems(List<CartItemRequest> items) {
		Map<UUID, Integer> quantities = new LinkedHashMap<>();
		for (CartItemRequest item : items) {
			quantities.merge(item.variantId(), item.quantity(), this::safeAdd);
		}
		return quantities.entrySet().stream()
			.map(entry -> new CartItemRequest(entry.getKey(), entry.getValue()))
			.toList();
	}

	private int safeAdd(int first, int second) {
		try {
			return Math.addExact(first, second);
		} catch (ArithmeticException exception) {
			throw new ResponseStatusException(
				HttpStatus.BAD_REQUEST,
				"Combined item quantity is too large");
		}
	}

	private CartResponse toResponse(Collection<CartItemRequest> requestedItems) {
		List<CartItemRequest> items = new ArrayList<>(requestedItems);
		if (items.isEmpty()) {
			return new CartResponse(List.of(), BigDecimal.ZERO, false);
		}

		List<UUID> variantIds = items.stream().map(CartItemRequest::variantId).toList();
		Map<UUID, ProductVariant> variants = variantRepository.findAllByIdIn(variantIds)
			.stream()
			.collect(Collectors.toMap(ProductVariant::getId, Function.identity()));
		List<Product> products = variants.values().stream()
			.map(ProductVariant::getProduct)
			.distinct()
			.toList();
		List<UUID> productIds = products.stream().map(Product::getId).toList();
		Map<UUID, ProductImage> imagesByProduct = productIds.isEmpty()
			? Map.of()
			: imageRepository
				.findAllByProduct_IdInOrderByProduct_IdAscDisplayOrderAsc(productIds)
				.stream()
				.filter(image -> !image.getAltText()
				        .startsWith(ProductImage.LEGACY_PLACEHOLDER_ALT_PREFIX))
				.collect(Collectors.toMap(
					image -> image.getProduct().getId(),
					Function.identity(),
					(first, ignored) -> first));
		java.time.Instant pricingTime = java.time.Instant.now();
		Map<UUID, com.slayedbysharline.backend.operations.service.OperationsOfferService.PriceQuote> quotes = offerService == null
			? variants.values().stream().collect(Collectors.toMap(ProductVariant::getId, variant -> new com.slayedbysharline.backend.operations.service.OperationsOfferService.PriceQuote(variant.getPriceKes(), variant.getPriceKes(), false, null)))
			: offerService.priceQuotes(variants.values(), pricingTime);

		List<CartLineResponse> lines = new ArrayList<>();
		BigDecimal subtotal = BigDecimal.ZERO;
		boolean canCheckout = true;
		for (CartItemRequest item : items) {
			ProductVariant variant = variants.get(item.variantId());
			if (variant == null) {
				lines.add(unavailableLine(item));
				canCheckout = false;
				continue;
			}
			Product product = variant.getProduct();
			boolean productAvailable = variant.isActive()
				&& product.getStatus() == ProductStatus.ACTIVE
				&& product.isStorefrontVisible();
			CartAvailability availability = getAvailability(variant, item.quantity(), productAvailable);
			int readyQuantity = productAvailable
				? Math.min(item.quantity(), variant.getStockOnHand())
				: 0;
			int preorderQuantity = productAvailable && variant.isPreorderEnabled()
				? item.quantity() - readyQuantity
				: 0;
			ProductImage image = imagesByProduct.get(product.getId());
			var quote = quotes.get(variant.getId());
			BigDecimal unitPrice = productAvailable ? quote.sellingPriceKes() : null;
			BigDecimal lineTotal = unitPrice == null
				? null
				: unitPrice.multiply(BigDecimal.valueOf(item.quantity()));
			if (lineTotal != null) {
				subtotal = subtotal.add(lineTotal);
			}
			if (availability == CartAvailability.STOCK_CONFLICT
					|| availability == CartAvailability.UNAVAILABLE
					|| availability == CartAvailability.QUANTITY_LIMIT) {
				canCheckout = false;
			}
			lines.add(new CartLineResponse(
				item.variantId().toString(),
				product.getSlug(),
				product.getName(),
				image == null ? null : imageStorageService.getUrl(image.getImageLocation()),
				image == null ? null : image.getAltText(),
				variant.getSizeLabel(),
				variant.getColorName(),
				unitPrice,
				item.quantity(),
				lineTotal,
				readyQuantity,
				preorderQuantity,
				availability,
				messageFor(availability),
				productAvailable ? quote.revalidateAfterMs() : null));
		}
		return new CartResponse(List.copyOf(lines), subtotal, canCheckout);
	}

	private CartAvailability getAvailability(
			ProductVariant variant,
			int quantity,
			boolean productAvailable) {
		if (!productAvailable) {
			return CartAvailability.UNAVAILABLE;
		}
		if (quantity > MAX_LINE_QUANTITY) {
			return CartAvailability.QUANTITY_LIMIT;
		}
		int readyQuantity = Math.min(quantity, variant.getStockOnHand());
		if (readyQuantity == quantity) {
			return CartAvailability.READY_STOCK;
		}
		if (!variant.isPreorderEnabled()) {
			return CartAvailability.STOCK_CONFLICT;
		}
		return readyQuantity == 0 ? CartAvailability.PREORDER : CartAvailability.MIXED;
	}

	private String messageFor(CartAvailability availability) {
		return switch (availability) {
			case READY_STOCK -> "Ready stock";
			case PREORDER -> "Pre-order";
			case MIXED -> "Includes ready stock and pre-order items";
			case STOCK_CONFLICT -> "Reduce the quantity to continue";
			case UNAVAILABLE -> "This product option is no longer available";
			case QUANTITY_LIMIT -> "Reduce this item to 99 or fewer";
		};
	}

	private CartLineResponse unavailableLine(CartItemRequest item) {
		return new CartLineResponse(
			item.variantId().toString(),
			null,
			"Unavailable product",
			null,
			null,
			null,
			null,
			null,
			item.quantity(),
			null,
			0,
			0,
			CartAvailability.UNAVAILABLE,
			messageFor(CartAvailability.UNAVAILABLE));
	}
}
