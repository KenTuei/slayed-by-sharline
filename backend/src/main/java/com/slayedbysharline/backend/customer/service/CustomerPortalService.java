package com.slayedbysharline.backend.customer.service;

import java.util.List;
import java.util.UUID;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;
import com.slayedbysharline.backend.catalogue.domain.Product;
import com.slayedbysharline.backend.catalogue.domain.ProductStatus;
import com.slayedbysharline.backend.catalogue.persistence.ProductRepository;
import com.slayedbysharline.backend.customer.api.CustomerPortalDtos.*;
import com.slayedbysharline.backend.customer.domain.CustomerAddress;
import com.slayedbysharline.backend.customer.domain.CustomerProductReview;
import com.slayedbysharline.backend.customer.domain.CustomerWishlistItem;
import com.slayedbysharline.backend.customer.persistence.CustomerAddressRepository;
import com.slayedbysharline.backend.customer.persistence.CustomerProductReviewRepository;
import com.slayedbysharline.backend.customer.persistence.CustomerWishlistRepository;
import com.slayedbysharline.backend.orders.domain.CustomerOrder;
import com.slayedbysharline.backend.orders.domain.CustomerOrderItem;
import com.slayedbysharline.backend.orders.domain.CustomerOrderStatus;
import com.slayedbysharline.backend.orders.persistence.CustomerOrderRepository;

@Service
public class CustomerPortalService {
	private static final int MAX_ADDRESSES = 10;
	private final UserAccountRepository users;
	private final ProductRepository products;
	private final CustomerWishlistRepository wishlist;
	private final CustomerAddressRepository addresses;
	private final CustomerOrderRepository orders;
	private final CustomerProductReviewRepository reviews;

	public CustomerPortalService(UserAccountRepository users, ProductRepository products,
			CustomerWishlistRepository wishlist, CustomerAddressRepository addresses,
			CustomerOrderRepository orders, CustomerProductReviewRepository reviews) {
		this.users=users; this.products=products; this.wishlist=wishlist;
		this.addresses=addresses; this.orders=orders; this.reviews=reviews;
	}

	@Transactional(readOnly=true)
	public List<WishlistItemResponse> wishlist(UUID customerId) {
		return wishlist.findAllByCustomer_IdOrderByCreatedAtDesc(customerId).stream()
			.map(item -> new WishlistItemResponse(item.getProduct().getId(), item.getProduct().getSlug(), item.getProduct().getName(), item.getCreatedAt()))
			.toList();
	}

	@Transactional
	public List<WishlistItemResponse> addWishlistItem(UUID customerId, UUID productId) {
		Product product = products.findById(productId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found."));
		if (product.getStatus() != ProductStatus.ACTIVE || !product.isStorefrontVisible()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Product is not available to save.");
		if (!wishlist.existsByCustomer_IdAndProduct_Id(customerId, productId)) {
			UserAccount customer = users.findById(customerId).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Customer account not found."));
			wishlist.save(new CustomerWishlistItem(customer, product));
		}
		return wishlist(customerId);
	}

	@Transactional
	public List<WishlistItemResponse> removeWishlistItem(UUID customerId, UUID productId) {
		wishlist.findByCustomer_IdAndProduct_Id(customerId, productId).ifPresent(wishlist::delete);
		return wishlist(customerId);
	}

	@Transactional(readOnly=true)
	public List<AddressResponse> addresses(UUID customerId) {
		return addresses.findAllByCustomer_IdOrderByIsDefaultDescCreatedAtAsc(customerId).stream().map(this::addressResponse).toList();
	}

	@Transactional
	public AddressResponse createAddress(UUID customerId, AddressRequest request) {
		UserAccount customer = users.findByIdForUpdate(customerId).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Customer account not found."));
		if (addresses.countByCustomer_Id(customerId) >= MAX_ADDRESSES) throw new ResponseStatusException(HttpStatus.CONFLICT, "You can save up to 10 delivery addresses.");
		List<CustomerAddress> current = addresses.findAllByCustomer_IdOrderByIsDefaultDescCreatedAtAsc(customerId);
		boolean makeDefault = request.isDefault() || current.isEmpty();
		if (makeDefault) current.forEach(address -> address.setDefault(false));
		var saved = addresses.save(new CustomerAddress(customer, clean(request.label()), clean(request.customerPhone()), clean(request.streetAddress()), clean(request.areaEstate()), clean(request.buildingOrLandmark()), makeDefault));
		return addressResponse(saved);
	}

	@Transactional
	public AddressResponse updateAddress(UUID customerId, UUID addressId, AddressRequest request) {
		users.findByIdForUpdate(customerId).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Customer account not found."));
		CustomerAddress address = addresses.findByIdAndCustomer_Id(addressId, customerId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Address not found."));
		List<CustomerAddress> current = addresses.findAllByCustomer_IdOrderByIsDefaultDescCreatedAtAsc(customerId);
		boolean makeDefault = request.isDefault();
		if (makeDefault) current.stream().filter(item -> !item.getId().equals(addressId)).forEach(item -> item.setDefault(false));
		address.update(clean(request.label()), clean(request.customerPhone()), clean(request.streetAddress()), clean(request.areaEstate()), clean(request.buildingOrLandmark()), makeDefault);
		return addressResponse(address);
	}

	@Transactional
	public void deleteAddress(UUID customerId, UUID addressId) {
		users.findByIdForUpdate(customerId).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Customer account not found."));
		CustomerAddress address = addresses.findByIdAndCustomer_Id(addressId, customerId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Address not found."));
		boolean wasDefault = address.isDefault();
		addresses.delete(address);
		if (wasDefault) addresses.findAllByCustomer_IdOrderByIsDefaultDescCreatedAtAsc(customerId).stream().findFirst().ifPresent(item -> item.setDefault(true));
	}

	@Transactional(readOnly=true)
	public List<EligibleReviewResponse> eligibleReviews(UUID customerId) {
		Map<String, EligibleReviewResponse> eligible = new LinkedHashMap<>();
		orders.findAllByCustomer_IdOrderByCreatedAtDesc(customerId).stream()
			.filter(order -> order.getStatus() == CustomerOrderStatus.DELIVERED)
			.forEach(order -> order.getItems().stream().map(CustomerOrderItem::getVariant).map(v -> v.getProduct()).distinct().forEach(product -> {
				if (!reviews.existsByCustomer_IdAndProduct_IdAndOrder_Id(customerId, product.getId(), order.getId())) {
					eligible.putIfAbsent(order.getId() + ":" + product.getId(), new EligibleReviewResponse(product.getId(), product.getSlug(), product.getName(), order.getOrderReference()));
				}
			}));
		return List.copyOf(eligible.values());
	}

	@Transactional
	public ReviewResponse submitReview(UUID customerId, ReviewRequest request) {
		CustomerOrder order = orders.findByOrderReferenceAndCustomer_Id(request.orderReference().trim(), customerId)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Delivered order not found."));
		if (order.getStatus() != CustomerOrderStatus.DELIVERED) throw new ResponseStatusException(HttpStatus.CONFLICT, "Reviews are available after an order is delivered.");
		Product product = products.findById(request.productId()).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found."));
		boolean purchased = order.getItems().stream().anyMatch(item -> item.getVariant().getProduct().getId().equals(product.getId()));
		if (!purchased) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This product is not part of that order.");
		if (reviews.existsByCustomer_IdAndProduct_IdAndOrder_Id(customerId, product.getId(), order.getId())) throw new ResponseStatusException(HttpStatus.CONFLICT, "You have already reviewed this product for this order.");
		UserAccount customer = users.findById(customerId).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Customer account not found."));
		var saved = reviews.save(new CustomerProductReview(customer, product, order, request.rating(), clean(request.title()), clean(request.reviewText())));
		return reviewResponse(saved);
	}

	@Transactional(readOnly=true)
	public List<ReviewResponse> myReviews(UUID customerId) {
		return reviews.findAllByCustomer_IdOrderByCreatedAtDesc(customerId).stream().map(this::reviewResponse).toList();
	}

	@Transactional(readOnly=true)
	public List<ReviewResponse> pendingReviews() {
		return reviews.findAllByModerationStatusOrderByCreatedAtAsc("PENDING").stream().map(this::reviewResponse).toList();
	}

	@Transactional
	public ReviewResponse moderateReview(UUID reviewId, String status) {
		String normalized = status == null ? "" : status.trim().toUpperCase();
		if (!normalized.equals("APPROVED") && !normalized.equals("REJECTED")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose APPROVED or REJECTED.");
		var review = reviews.findById(reviewId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Review not found."));
		review.moderate(normalized);
		return reviewResponse(review);
	}

	private AddressResponse addressResponse(CustomerAddress address) { return new AddressResponse(address.getId(), address.getLabel(), address.getCustomerPhone(), address.getStreetAddress(), address.getAreaEstate(), address.getBuildingOrLandmark(), address.isDefault(), address.getCreatedAt()); }
	private ReviewResponse reviewResponse(CustomerProductReview review) { return new ReviewResponse(review.getId(), review.getProduct().getId(), review.getProduct().getSlug(), review.getProduct().getName(), review.getOrder().getOrderReference(), review.getRating(), review.getTitle(), review.getReviewText(), review.getModerationStatus(), review.getCreatedAt()); }
	private String clean(String value) { return value == null ? "" : value.trim(); }
}
