package com.slayedbysharline.backend.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.slayedbysharline.backend.admin.api.AdminProductRequest;
import com.slayedbysharline.backend.admin.api.AdminProductUpdateRequest;
import com.slayedbysharline.backend.admin.api.AdminProductVariantRequest;
import com.slayedbysharline.backend.admin.api.AdminBulkProductCreateRequest;
import com.slayedbysharline.backend.admin.api.AdminProductVariantBulkItemRequest;
import com.slayedbysharline.backend.admin.api.AdminProductVariantBulkUpdateRequest;
import com.slayedbysharline.backend.admin.api.AdminStaffRequest;
import com.slayedbysharline.backend.admin.service.AdminCustomerService;
import com.slayedbysharline.backend.admin.service.AdminProductService;
import com.slayedbysharline.backend.admin.service.AdminStaffService;
import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.domain.UserRole;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;
import com.slayedbysharline.backend.catalogue.domain.ProductStatus;
import com.slayedbysharline.backend.catalogue.persistence.ProductCategoryRepository;
import com.slayedbysharline.backend.catalogue.persistence.InventoryAdjustmentRepository;

@SpringBootTest
@EnabledIfEnvironmentVariable(
	named = "RUN_POSTGRES_INTEGRATION_TESTS",
	matches = "true")
class AdminProductPostgresIntegrationTest {

	@Autowired
	private ProductCategoryRepository categoryRepository;

	@Autowired
	private AdminProductService adminProductService;

	@Autowired
	private AdminCustomerService adminCustomerService;

	@Autowired
	private AdminStaffService adminStaffService;

	@Autowired
	private UserAccountRepository userAccountRepository;

	@Autowired
	private InventoryAdjustmentRepository inventoryAdjustmentRepository;

	@Test
	@Transactional
	void listsCustomerAccountsWithoutIncludingOtherRoles() {
		String token = UUID.randomUUID().toString();
		UserAccount customer = userAccountRepository.saveAndFlush(new UserAccount(
			"Directory Customer",
			"customer-" + token + "@example.test",
			"not-returned-password-hash",
			UserRole.CUSTOMER));
		userAccountRepository.saveAndFlush(new UserAccount(
			"Directory Operations",
			"operations-" + token + "@example.test",
			"not-returned-password-hash",
			UserRole.OPERATIONS));

		var customers = adminCustomerService.listCustomers();

		assertThat(customers).anySatisfy(response -> {
			assertThat(response.id()).isEqualTo(customer.getId());
			assertThat(response.fullName()).isEqualTo("Directory Customer");
			assertThat(response.email()).isEqualTo(customer.getEmail());
			assertThat(response.registeredAt()).isNotNull();
		});
		assertThat(customers)
			.noneMatch(response -> response.email().startsWith("operations-" + token));
	}

	@Test
	@Transactional
	void createsAndListsOperationsStaffWithoutReturningCredentialData() {
		String token = UUID.randomUUID().toString();
		String email = "staff-" + token + "@example.test";
		var created = adminStaffService.createStaff(new AdminStaffRequest(
			"Operations Integration Staff",
			email,
			"secure-initial-password"));

		assertThat(created.email()).isEqualTo(email);
		assertThat(created.createdAt()).isNotNull();
		assertThat(adminStaffService.listStaff())
			.anySatisfy(response -> {
				assertThat(response.id()).isEqualTo(created.id());
				assertThat(response.email()).isEqualTo(email);
			});
		assertThat(userAccountRepository.findByEmail(email))
			.isPresent()
			.get()
			.extracting(account -> account.getPasswordHash())
			.isNotEqualTo("secure-initial-password");
	}

	@Test
	@Transactional
	void managesDraftProductVariantsAndSafePublishing() {
		var category = categoryRepository
			.findBySlugAndActiveTrue("womens-shoes")
			.orElseThrow();
		String token = UUID.randomUUID().toString();
		UserAccount administrator = userAccountRepository.saveAndFlush(new UserAccount(
			"Inventory Administrator", "inventory-admin-" + token + "@example.test",
			"test-password-hash", UserRole.ADMIN));
		AdminProductRequest productRequest = new AdminProductRequest(
			"Admin integration product",
			"admin-integration-" + token,
			"Temporary admin integration-test product.",
			category.getSlug(),
			"Approved short copy",
			null, "Mocha", null, null, null, null,
			true, true, true);

		var draft = adminProductService.createProduct(productRequest);
		assertThat(draft.status()).isEqualTo(ProductStatus.DRAFT);
		assertThat(draft.shortDescription()).isEqualTo("Approved short copy");
		assertThat(draft.newArrival()).isTrue();
		assertThat(draft.featured()).isTrue();
		assertThat(draft.storefrontVisible()).isTrue();
		assertThat(draft.variants()).isEmpty();
		assertThat(adminProductService.lowStockThreshold()).isBetween(0, 100_000);
		assertThat(adminProductService.updateLowStockThreshold(2)).isEqualTo(2);
		assertThat(adminProductService.lowStockThreshold()).isEqualTo(2);
		assertThatThrownBy(() -> adminProductService.updateProduct(
				draft.id(),
				new AdminProductUpdateRequest(productRequest, ProductStatus.ACTIVE)))
			.isInstanceOf(ResponseStatusException.class)
			.satisfies(error -> assertThat(
				((ResponseStatusException) error).getStatusCode())
				.isEqualTo(HttpStatus.CONFLICT));

		var createdVariant = adminProductService.addVariant(
			draft.id(),
			new AdminProductVariantRequest(
				"admin-sku-" + token,
				"40",
				"Mocha",
				new BigDecimal("1250.00"),
				new BigDecimal("800.00"),
				5,
				true,
				true,
				"Initial approved stock"),
			administrator.getId());
		assertThat(createdVariant.variants()).singleElement()
			.satisfies(variant -> {
				assertThat(variant.stockOnHand()).isEqualTo(5);
				assertThat(variant.unitCostKes()).isEqualByComparingTo("800.00");
				assertThat(variant.preorderEnabled()).isTrue();
			});

		var published = adminProductService.updateProduct(
			draft.id(),
			new AdminProductUpdateRequest(productRequest, ProductStatus.ACTIVE));
		assertThat(published.status()).isEqualTo(ProductStatus.ACTIVE);

		var updated = adminProductService.updateVariant(
			draft.id(),
			createdVariant.variants().getFirst().id(),
			new AdminProductVariantRequest(
				"admin-sku-" + token,
				"40",
				"Mocha",
				new BigDecimal("1400.00"),
				new BigDecimal("800.00"),
				3,
				false,
				true,
				"Cycle count correction"),
			administrator.getId());
		assertThat(updated.variants()).singleElement()
			.satisfies(variant -> {
				assertThat(variant.priceKes()).isEqualByComparingTo("1400.00");
				assertThat(variant.unitCostKes()).isEqualByComparingTo("800.00");
				assertThat(variant.stockOnHand()).isEqualTo(3);
			});
		assertThat(inventoryAdjustmentRepository.findTop50ByVariant_IdOrderByAdjustedAtDesc(
			createdVariant.variants().getFirst().id()))
			.hasSize(2)
			.first()
			.satisfies(adjustment -> {
				assertThat(adjustment.getPreviousStock()).isEqualTo(5);
				assertThat(adjustment.getNewStock()).isEqualTo(3);
				assertThat(adjustment.getReason()).isEqualTo("Cycle count correction");
				assertThat(adjustment.getAdjustedBy().getId()).isEqualTo(administrator.getId());
			});

		assertThatThrownBy(() -> adminProductService.updateVariant(
				draft.id(),
				createdVariant.variants().getFirst().id(),
				new AdminProductVariantRequest(
					"admin-sku-" + token,
					"40",
					"Mocha",
					new BigDecimal("1400.00"),
					new BigDecimal("800.00"),
					3,
					false,
					false,
					"Attempt to deactivate last option"),
				administrator.getId()))
			.isInstanceOf(ResponseStatusException.class)
			.satisfies(error -> assertThat(
				((ResponseStatusException) error).getStatusCode())
				.isEqualTo(HttpStatus.CONFLICT));

		var inactiveProduct = adminProductService.updateProduct(
			draft.id(),
			new AdminProductUpdateRequest(productRequest, ProductStatus.INACTIVE));
		assertThat(inactiveProduct.status()).isEqualTo(ProductStatus.INACTIVE);
		var archivedProduct = adminProductService.updateProduct(
			draft.id(), new AdminProductUpdateRequest(productRequest, ProductStatus.ARCHIVED));
		assertThat(archivedProduct.status()).isEqualTo(ProductStatus.ARCHIVED);
		assertThat(adminProductService.listProducts())
			.anySatisfy(product -> {
				assertThat(product.id()).isEqualTo(draft.id());
				assertThat(product.variants()).hasSize(1);
			});

		var size41 = adminProductService.addVariant(
			draft.id(),
			new AdminProductVariantRequest(
				"admin-sku-41-" + token,
				"41",
				null,
				new BigDecimal("1400.00"),
				new BigDecimal("800.00"),
				2,
				false,
				true,
				"Initial approved stock for EU 41"),
			administrator.getId());
		assertThat(size41.variants()).hasSize(2);
		assertThat(size41.variants()).anySatisfy(variant -> {
			assertThat(variant.sizeLabel()).isEqualTo("40");
			assertThat(variant.stockOnHand()).isEqualTo(3);
		});
		assertThat(size41.variants()).anySatisfy(variant -> {
			assertThat(variant.sizeLabel()).isEqualTo("41");
			assertThat(variant.stockOnHand()).isEqualTo(2);
			assertThat(variant.active()).isTrue();
		});
	}

	@Test
	@Transactional
	void createsAndUpdatesShoeSizeColourMatrixWithoutRemovingHistoricalVariants() {
		var category = categoryRepository.findBySlugAndActiveTrue("womens-shoes").orElseThrow();
		String token = UUID.randomUUID().toString();
		UserAccount administrator = userAccountRepository.saveAndFlush(new UserAccount(
			"Bulk Inventory Administrator", "bulk-admin-" + token + "@example.test",
			"test-password-hash", UserRole.ADMIN));
		AdminProductRequest product = new AdminProductRequest(
			"Bulk matrix product", "bulk-matrix-" + token,
			"Bulk inventory integration test product.", category.getSlug());
		var request = new AdminBulkProductCreateRequest(product, java.util.List.of(
			new AdminProductVariantRequest("", "36", "Black", new BigDecimal("2400.00"),
				null, 3, false, true, "Opening stock"),
			new AdminProductVariantRequest("", "36", "Brown", new BigDecimal("2400.00"),
				null, 0, false, true, null),
			new AdminProductVariantRequest("", "37", "Black", new BigDecimal("2400.00"),
				null, 5, false, true, "Opening stock")));

		var created = adminProductService.createProductWithVariants(request, administrator.getId());
		assertThat(created.variants()).hasSize(3);
		assertThat(created.totalAvailableStock()).isEqualTo(8);
		assertThat(created.variants()).extracting(variant -> variant.sku()).doesNotHaveDuplicates();
		assertThat(created.variants()).anySatisfy(variant -> {
			assertThat(variant.sizeLabel()).isEqualTo("36");
			assertThat(variant.colorName()).isEqualTo("Brown");
			assertThat(variant.stockOnHand()).isZero();
			assertThat(variant.active()).isTrue();
		});

		var first = created.variants().stream().filter(v -> v.sizeLabel().equals("36")
			&& v.colorName().equals("Black")).findFirst().orElseThrow();
		var second = created.variants().stream().filter(v -> v.sizeLabel().equals("36")
			&& v.colorName().equals("Brown")).findFirst().orElseThrow();
		var omitted = created.variants().stream().filter(v -> v.sizeLabel().equals("37")).findFirst().orElseThrow();
		var update = new AdminProductVariantBulkUpdateRequest(java.util.List.of(
			new AdminProductVariantBulkItemRequest(first.id(), new AdminProductVariantRequest(
				first.sku(), first.sizeLabel(), first.colorName(), first.priceKes(),
				first.unitCostKes(), 2, false, true, "Cycle count correction")),
			new AdminProductVariantBulkItemRequest(second.id(), new AdminProductVariantRequest(
				second.sku(), second.sizeLabel(), second.colorName(), second.priceKes(),
				second.unitCostKes(), 0, false, false, null))));
		var updated = adminProductService.updateVariantsInBulk(created.id(), update, administrator.getId());

		assertThat(updated.variants()).hasSize(3);
		assertThat(updated.variants()).anySatisfy(variant -> {
			assertThat(variant.id()).isEqualTo(first.id());
			assertThat(variant.stockOnHand()).isEqualTo(2);
			assertThat(variant.active()).isTrue();
		});
		assertThat(updated.variants()).anySatisfy(variant -> {
			assertThat(variant.id()).isEqualTo(second.id());
			assertThat(variant.active()).isFalse();
		});
		assertThat(updated.variants()).anySatisfy(variant -> {
			assertThat(variant.id()).isEqualTo(omitted.id());
			assertThat(variant.active()).isFalse();
		});
	}
}
