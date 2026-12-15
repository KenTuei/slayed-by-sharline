package com.slayedbysharline.backend.orders;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;
import java.time.Instant;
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
import com.slayedbysharline.backend.admin.persistence.AdminReportsRepository;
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
import com.slayedbysharline.backend.orders.domain.OrderPaymentMethod;
import com.slayedbysharline.backend.orders.api.RecordManualPaymentRequest;
import com.slayedbysharline.backend.orders.persistence.CustomerOrderPaymentAuditRepository;
import com.slayedbysharline.backend.orders.persistence.CustomerOrderRepository;
import com.slayedbysharline.backend.orders.service.CustomerOrderService;
import com.slayedbysharline.backend.orders.service.OrderPaymentService;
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
	private AdminReportsRepository adminReportsRepository;

	@Autowired
	private OperationsOrderService operationsOrderService;

	@Autowired
	private OrderPaymentService orderPaymentService;

	@Autowired
	private CustomerOrderPaymentAuditRepository paymentAuditRepository;

	@Autowired
	private CustomerOrderRepository customerOrderRepository;

	@PersistenceContext
	private EntityManager entityManager;

	@Test
	@Transactional
	void checkoutRejectsAProductHiddenFromTheStorefront() {
		String token = UUID.randomUUID().toString();
		UserAccount customer = userAccountRepository.saveAndFlush(new UserAccount(
			"Hidden Product Customer", "hidden-" + token + "@example.test",
			"test-password-hash", UserRole.CUSTOMER));
		customer.verifyEmail(); customer.setPhoneNumber("+254712345678");
		ProductCategory category = categoryRepository.findBySlugAndActiveTrue("womens-shoes").orElseThrow();
		Product product = new Product(category, "hidden-product-" + token, "Hidden product",
			"Test listing", ProductStatus.ACTIVE);
		product.updateContent(null, null, null, null, null, null, null, false, false, false);
		product = productRepository.saveAndFlush(product);
		ProductVariant variant = variantRepository.saveAndFlush(new ProductVariant(product,
			"hidden-variant-" + token, "40", null, new BigDecimal("1000.00"), 5, false));

		assertThatThrownBy(() -> cartService.addItem(customer.getId(),
			new CartItemRequest(variant.getId(), 1)))
			.isInstanceOf(ResponseStatusException.class)
			.satisfies(error -> assertThat(((ResponseStatusException) error).getStatusCode())
				.isEqualTo(HttpStatus.CONFLICT));
	}

	@Test
	@Transactional
	void cartRejectsAnUnavailableVariantBeforeCheckout() {
		String token = UUID.randomUUID().toString();
		UserAccount customer = userAccountRepository.saveAndFlush(new UserAccount(
			"Unavailable Stock Customer", "unavailable-" + token + "@example.test",
			"test-password-hash", UserRole.CUSTOMER));
		customer.verifyEmail(); customer.setPhoneNumber("+254712345678");
		ProductCategory category = categoryRepository.findBySlugAndActiveTrue("womens-shoes").orElseThrow();
		Product product = productRepository.saveAndFlush(new Product(category,
			"unavailable-product-" + token, "Unavailable product", "Test listing", ProductStatus.ACTIVE));
		ProductVariant variant = variantRepository.saveAndFlush(new ProductVariant(product,
			"unavailable-variant-" + token, "40", null, new BigDecimal("1000.00"), 0, false));
		assertThatThrownBy(() -> cartService.addItem(
			customer.getId(), new CartItemRequest(variant.getId(), 1)))
			.isInstanceOf(ResponseStatusException.class)
			.satisfies(error -> assertThat(((ResponseStatusException) error).getStatusCode())
				.isEqualTo(HttpStatus.CONFLICT));
		assertThat(cartService.getCart(customer.getId()).items()).isEmpty();
	}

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
		customer.verifyEmail(); customer.setPhoneNumber("+254712345678");
		ProductCategory category = categoryRepository
			.findBySlugAndActiveTrue("womens-shoes")
			.orElseThrow();
		Product product = productRepository.save(new Product(
			category,
			"cart-integration-" + token,
			"Cart integration product",
			"Test product for order integration coverage.",
			ProductStatus.ACTIVE));
		ProductVariant variant = new ProductVariant(
			product,
			"cart-integration-" + token,
			"40",
			"Mocha",
			new BigDecimal("1500.00"),
			2,
			true);
		variant.updateUnitCostKes(new BigDecimal("800.00"));
		variant = variantRepository.saveAndFlush(variant);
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
		assertThat(customerOrderRepository.findByOrderReferenceForUpdate(order.orderReference())
			.orElseThrow()
			.getItems())
			.allSatisfy(item ->
				assertThat(item.getUnitCostKes()).isEqualByComparingTo("800.00"));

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
		var totalsBeforeCancelledOrder = adminReportsRepository.getPeriodTotals(
			Instant.now().minusSeconds(31L * 86_400),
			Instant.now().plusSeconds(1));
		var overviewAfterCancellation = adminOverviewService.getOverview();
		assertThat(overviewAfterCancellation.ordersAwaitingConfirmationCount())
			.isEqualTo(initialOverview.ordersAwaitingConfirmationCount());
		assertThat(overviewAfterCancellation.availableReadyStockUnits())
			.isEqualTo(initialOverview.availableReadyStockUnits() + 2);
		var totalsAfterCancelledOrder = adminReportsRepository.getPeriodTotals(
			Instant.now().minusSeconds(31L * 86_400),
			Instant.now().plusSeconds(1));
		assertThat(totalsAfterCancelledOrder.salesValueKes())
			.isEqualByComparingTo(totalsBeforeCancelledOrder.salesValueKes());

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
		UserAccount staff = userAccountRepository.saveAndFlush(new UserAccount(
			"Cart Integration Operator",
			"cart-operator-" + token + "@example.com",
			"test-password-hash",
			UserRole.OPERATIONS));
		assertThatThrownBy(() ->
			operationsOrderService.updateStatus(
				nextOrder.orderReference(),
				CustomerOrderStatus.CONFIRMED,
				staff.getId()))
			.isInstanceOf(ResponseStatusException.class)
			.satisfies(exception -> assertThat(((ResponseStatusException) exception).getStatusCode())
				.isEqualTo(HttpStatus.CONFLICT));
		var pricedOrder = operationsOrderService.setDeliveryFee(
			nextOrder.orderReference(),
			new BigDecimal("350.00"));
		assertThat(pricedOrder.deliveryFeeKes()).isEqualByComparingTo("350.00");
		assertThat(pricedOrder.orderTotalKes()).isEqualByComparingTo(
			pricedOrder.itemSubtotalKes().add(new BigDecimal("350.00")));
		assertThat(operationsOrderService.updateStatus(
			nextOrder.orderReference(),
			CustomerOrderStatus.CONFIRMED,
			staff.getId()).status())
			.isEqualTo(CustomerOrderStatus.CONFIRMED);
		assertThat(operationsOrderService.updateStatus(
			nextOrder.orderReference(),
			CustomerOrderStatus.PROCESSING,
			staff.getId()).status())
			.isEqualTo(CustomerOrderStatus.PROCESSING);
		assertThat(operationsOrderService.updateStatus(
			nextOrder.orderReference(),
			CustomerOrderStatus.READY_FOR_DISPATCH,
			staff.getId()).status())
			.isEqualTo(CustomerOrderStatus.READY_FOR_DISPATCH);

		Instant reportStart = Instant.now().minusSeconds(60);
		Instant reportEnd = Instant.now().plusSeconds(300);
		entityManager.flush();
		var metricsBeforePayment = adminReportsRepository.getPeriodTotals(
			reportStart,
			reportEnd);
		RecordManualPaymentRequest cashOnDeliveryBeforeDelivery =
			new RecordManualPaymentRequest(
			new BigDecimal("100.00"),
			OrderPaymentMethod.CASH_ON_DELIVERY,
			null,
			UUID.randomUUID());
		assertThatThrownBy(() -> orderPaymentService.recordManualPayment(
			nextOrder.orderReference(),
			staff.getId(),
			cashOnDeliveryBeforeDelivery))
			.isInstanceOf(ResponseStatusException.class)
			.satisfies(exception -> assertThat(((ResponseStatusException) exception).getStatusCode())
			.isEqualTo(HttpStatus.CONFLICT));

		long auditCountBeforePayment = paymentAuditRepository.count();
		RecordManualPaymentRequest deposit = new RecordManualPaymentRequest(
			new BigDecimal("300.00"),
			OrderPaymentMethod.MPESA_MANUAL,
			"MANUAL-" + token,
			UUID.randomUUID());
		var depositSummary = orderPaymentService.recordManualPayment(
			nextOrder.orderReference(),
			staff.getId(),
			deposit);
		assertThat(depositSummary.collectedKes()).isEqualByComparingTo("300.00");
		assertThat(depositSummary.outstandingKes()).isEqualByComparingTo("1550.00");
		var retriedDeposit = orderPaymentService.recordManualPayment(
			nextOrder.orderReference(),
			staff.getId(),
			deposit);
		assertThat(retriedDeposit.payments()).hasSize(1);
		var metricsAfterDeposit = adminReportsRepository.getPeriodTotals(
			reportStart,
			reportEnd);
		assertThat(metricsAfterDeposit.collectionsKes().subtract(
			metricsBeforePayment.collectionsKes())).isEqualByComparingTo("300.00");

		RecordManualPaymentRequest overpayment = new RecordManualPaymentRequest(
			new BigDecimal("1550.01"),
			OrderPaymentMethod.BANK_TRANSFER,
			null,
			UUID.randomUUID());
		assertThatThrownBy(() -> orderPaymentService.recordManualPayment(
			nextOrder.orderReference(),
			staff.getId(),
			overpayment))
			.isInstanceOf(ResponseStatusException.class)
			.satisfies(exception -> assertThat(((ResponseStatusException) exception).getStatusCode())
			.isEqualTo(HttpStatus.CONFLICT));

		entityManager.flush();
		assertThat(operationsOrderService.updateStatus(
			nextOrder.orderReference(),
			CustomerOrderStatus.OUT_FOR_DELIVERY,
			staff.getId()).status())
			.isEqualTo(CustomerOrderStatus.OUT_FOR_DELIVERY);
		var delivered = operationsOrderService.updateStatus(
			nextOrder.orderReference(),
			CustomerOrderStatus.DELIVERED,
			staff.getId());
		assertThat(delivered.status()).isEqualTo(CustomerOrderStatus.DELIVERED);
		assertThat(delivered.deliveredAt()).isNotNull();
		entityManager.flush();
		var metricsAfterDelivery = adminReportsRepository.getPeriodTotals(
			reportStart,
			reportEnd);
		assertThat(metricsAfterDelivery.salesValueKes())
			.isEqualByComparingTo(metricsAfterDeposit.salesValueKes());
		assertThat(metricsAfterDelivery.collectionsKes())
			.isEqualByComparingTo(metricsAfterDeposit.collectionsKes());

		RecordManualPaymentRequest cashOnDelivery = new RecordManualPaymentRequest(
			new BigDecimal("1550.00"),
			OrderPaymentMethod.CASH_ON_DELIVERY,
			null,
			UUID.randomUUID());
		var settledSummary = orderPaymentService.recordManualPayment(
			nextOrder.orderReference(),
			staff.getId(),
			cashOnDelivery);
		assertThat(settledSummary.collectedKes()).isEqualByComparingTo("1850.00");
		assertThat(settledSummary.outstandingKes()).isEqualByComparingTo("0.00");
		assertThat(settledSummary.payments()).hasSize(2);
		assertThat(paymentAuditRepository.count()).isEqualTo(auditCountBeforePayment + 2);
		var metricsAfterSettlement = adminReportsRepository.getPeriodTotals(
			reportStart,
			reportEnd);
		assertThat(metricsAfterSettlement.salesValueKes().subtract(
			metricsAfterDelivery.salesValueKes())).isEqualByComparingTo("1850.00");

		entityManager.flush();
		entityManager.clear();
		var savedDeliveredOrder = customerOrderRepository
			.findByOrderReferenceForUpdate(nextOrder.orderReference())
			.orElseThrow();
		assertThat(savedDeliveredOrder.getDeliveredAt()).isNotNull();
		var monthlyReports = adminReportsRepository.getGrossProfit(
			reportStart,
			reportEnd);
		assertThat(monthlyReports.missingCostOrderCount()).isGreaterThanOrEqualTo(1);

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
