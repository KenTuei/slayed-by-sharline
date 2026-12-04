package com.slayedbysharline.backend.orders;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;
import java.util.UUID;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.slayedbysharline.backend.admin.service.AdminOverviewService;
import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.domain.UserRole;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;
import com.slayedbysharline.backend.cart.api.CartAvailability;
import com.slayedbysharline.backend.cart.api.CartItemRequest;
import com.slayedbysharline.backend.cart.api.CartMergeRequest;
import com.slayedbysharline.backend.cart.service.CustomerCartService;
import com.slayedbysharline.backend.catalogue.domain.Product;
import com.slayedbysharline.backend.catalogue.domain.ProductCategory;
import com.slayedbysharline.backend.catalogue.domain.ProductStatus;
import com.slayedbysharline.backend.catalogue.domain.ProductVariant;
import com.slayedbysharline.backend.catalogue.persistence.ProductCategoryRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductVariantRepository;
import com.slayedbysharline.backend.orders.api.PlaceOrderRequest;
import com.slayedbysharline.backend.orders.domain.CustomerOrderStatus;
import com.slayedbysharline.backend.orders.domain.OrderFulfillmentType;
import com.slayedbysharline.backend.orders.service.CustomerOrderService;
import com.slayedbysharline.backend.orders.service.OperationsOrderService;

@SpringBootTest
@EnabledIfEnvironmentVariable(
	named = "RUN_POSTGRES_INTEGRATION_TESTS",
	matches = "true")
class CustomerOrderPostgresIntegrationTest {

	@Autowired
	private UserAccountRepository userAccountRepository;

	@Autowired
	private ProductCategoryRepository categoryRepository;

	@Autowired
	private ProductRepository productRepository;

	@Autowired
	private ProductVariantRepository variantRepository;

	@Autowired
	private CustomerCartService cartService;

	@Autowired
	private CustomerOrderService orderService;

	@Autowired
	private AdminOverviewService adminOverviewService;

	@Autowired
	private OperationsOrderService operationsOrderService;

	@PersistenceContext
	private EntityManager entityManager;

	@Test
	@Transactional
	void pricesOrdersOnTheServerReservesReadyStockAndRestoresItWhenCancelled() {
		var initialOverview = adminOverviewService.getOverview();
		String token = UUID.randomUUID().toString();
		UserAccount customer = userAccountRepository.saveAndFlush(new UserAccount(
			"Cart Integration Customer",
			"cart-integration-" + token + "@example.com",
			"test-password-hash",
			UserRole.CUSTOMER));
		ProductCategory category = categoryRepository
			.findBySlugAndActiveTrue("womens-shoes")
			.orElseThrow();
		Product product = productRepository.save(new Product(
			category,
			"cart-integration-" + token,
			"Cart integration product",
			"Test product for order integration coverage.",
			ProductStatus.ACTIVE));
		ProductVariant variant = variantRepository.saveAndFlush(new ProductVariant(
			product,
			"cart-integration-" + token,
			"40",
			"Mocha",
			new BigDecimal("1500.00"),
			2,
			true));
		var overviewWithProduct = adminOverviewService.getOverview();
		assertThat(overviewWithProduct.activeProductCount())
			.isEqualTo(initialOverview.activeProductCount() + 1);
		assertThat(overviewWithProduct.availableReadyStockUnits())
			.isEqualTo(initialOverview.availableReadyStockUnits() + 2);

		var added = cartService.addItem(
			customer.getId(),
			new CartItemRequest(variant.getId(), 3));
		assertThat(added.items()).singleElement()
			.satisfies(line -> {
				assertThat(line.availability()).isEqualTo(CartAvailability.MIXED);
				assertThat(line.readyStockQuantity()).isEqualTo(2);
				assertThat(line.preorderQuantity()).isEqualTo(1);
				assertThat(line.lineTotalKes()).isEqualByComparingTo("4500.00");
			});

		UUID mergeId = UUID.randomUUID();
		var guestCart = new CartMergeRequest(
			mergeId,
			java.util.List.of(new CartItemRequest(variant.getId(), 1)));
		var merged = cartService.mergeGuestCart(customer.getId(), guestCart);
		assertThat(merged.items()).singleElement()
			.satisfies(line -> {
				assertThat(line.quantity()).isEqualTo(4);
				assertThat(line.lineTotalKes()).isEqualByComparingTo("6000.00");
			});
		var retriedMerge = cartService.mergeGuestCart(customer.getId(), guestCart);
		assertThat(retriedMerge.items()).singleElement()
			.satisfies(line -> assertThat(line.quantity()).isEqualTo(4));

		var order = orderService.placeOrder(
			customer.getId(),
			new PlaceOrderRequest(
				"Cart Integration Customer",
				"cart-integration-" + token + "@example.com",
				"+254700000000",
				"Test Street",
				"Test Estate",
				"Test Building"));
		assertThat(order.status()).isEqualTo(CustomerOrderStatus.PENDING_CONFIRMATION);
		assertThat(order.itemSubtotalKes()).isEqualByComparingTo("6000.00");
		assertThat(order.deliveryFeeKes()).isNull();
		assertThat(order.orderTotalKes()).isNull();
		var overviewWithOrder = adminOverviewService.getOverview();
		assertThat(overviewWithOrder.ordersAwaitingConfirmationCount())
			.isEqualTo(initialOverview.ordersAwaitingConfirmationCount() + 1);
		assertThat(overviewWithOrder.availableReadyStockUnits())
			.isEqualTo(initialOverview.availableReadyStockUnits());
		assertThat(order.items())
			.extracting("fulfillmentType")
			.containsExactlyInAnyOrder(
				OrderFulfillmentType.READY_STOCK,
				OrderFulfillmentType.PREORDER);

		entityManager.flush();
		entityManager.clear();
		assertThat(variantRepository.findById(variant.getId()).orElseThrow().getStockOnHand())
			.isZero();
		assertThat(cartService.getCart(customer.getId()).items()).isEmpty();
		assertThat(orderService.listOrders(customer.getId()))
			.extracting("orderReference")
			.containsExactly(order.orderReference());

		var cancelled = orderService.cancelOrder(customer.getId(), order.orderReference());
		assertThat(cancelled.status()).isEqualTo(CustomerOrderStatus.CANCELLED);
		assertThat(variantRepository.findById(variant.getId()).orElseThrow().getStockOnHand())
			.isEqualTo(2);
		var overviewAfterCancellation = adminOverviewService.getOverview();
		assertThat(overviewAfterCancellation.ordersAwaitingConfirmationCount())
			.isEqualTo(initialOverview.ordersAwaitingConfirmationCount());
		assertThat(overviewAfterCancellation.availableReadyStockUnits())
			.isEqualTo(initialOverview.availableReadyStockUnits() + 2);

		cartService.addItem(customer.getId(), new CartItemRequest(variant.getId(), 1));
		cartService.removeItem(customer.getId(), variant.getId());
		assertThat(cartService.getCart(customer.getId()).items()).isEmpty();

		ProductVariant workflowVariant = variantRepository.saveAndFlush(new ProductVariant(
			product,
			"cart-workflow-" + token,
			"41",
			"Mocha",
			new BigDecimal("1500.00"),
			1,
			false));
		cartService.addItem(
			customer.getId(),
			new CartItemRequest(workflowVariant.getId(), 1));
		var nextOrder = orderService.placeOrder(
			customer.getId(),
			new PlaceOrderRequest(
				"Cart Integration Customer",
				"cart-integration-" + token + "@example.com",
				"+254700000000",
				"Test Street",
				"Test Estate",
				"Test Building"));
		assertThatThrownBy(() ->
			operationsOrderService.updateStatus(
				nextOrder.orderReference(),
				CustomerOrderStatus.PROCESSING))
			.isInstanceOf(ResponseStatusException.class)
			.satisfies(exception -> assertThat(((ResponseStatusException) exception).getStatusCode())
				.isEqualTo(HttpStatus.CONFLICT));
		assertThat(operationsOrderService.updateStatus(
			nextOrder.orderReference(),
			CustomerOrderStatus.CONFIRMED).status())
			.isEqualTo(CustomerOrderStatus.CONFIRMED);
		assertThat(operationsOrderService.updateStatus(
			nextOrder.orderReference(),
			CustomerOrderStatus.PROCESSING).status())
			.isEqualTo(CustomerOrderStatus.PROCESSING);
		assertThat(operationsOrderService.updateStatus(
			nextOrder.orderReference(),
			CustomerOrderStatus.READY_FOR_DISPATCH).status())
			.isEqualTo(CustomerOrderStatus.READY_FOR_DISPATCH);

		UserAccount otherCustomer = userAccountRepository.saveAndFlush(new UserAccount(
			"Other Integration Customer",
			"cart-other-" + token + "@example.com",
			"test-password-hash",
			UserRole.CUSTOMER));
		assertThat(orderService.listOrders(otherCustomer.getId())).isEmpty();
		assertThatThrownBy(() ->
			orderService.getOrder(otherCustomer.getId(), order.orderReference()))
			.isInstanceOf(ResponseStatusException.class)
			.satisfies(exception -> assertThat(((ResponseStatusException) exception).getStatusCode())
				.isEqualTo(HttpStatus.NOT_FOUND));
	}
}
