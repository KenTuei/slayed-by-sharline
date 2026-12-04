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
import com.slayedbysharline.backend.admin.api.AdminStaffRequest;
import com.slayedbysharline.backend.admin.service.AdminCustomerService;
import com.slayedbysharline.backend.admin.service.AdminProductService;
import com.slayedbysharline.backend.admin.service.AdminStaffService;
import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.domain.UserRole;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;
import com.slayedbysharline.backend.catalogue.domain.ProductStatus;
import com.slayedbysharline.backend.catalogue.persistence.ProductCategoryRepository;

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
		AdminProductRequest productRequest = new AdminProductRequest(
			"Admin integration product",
			"admin-integration-" + token,
			"Temporary admin integration-test product.",
			category.getSlug());

		var draft = adminProductService.createProduct(productRequest);
		assertThat(draft.status()).isEqualTo(ProductStatus.DRAFT);
		assertThat(draft.variants()).isEmpty();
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
				true));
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
				true));
		assertThat(updated.variants()).singleElement()
			.satisfies(variant -> {
				assertThat(variant.priceKes()).isEqualByComparingTo("1400.00");
				assertThat(variant.unitCostKes()).isEqualByComparingTo("800.00");
				assertThat(variant.stockOnHand()).isEqualTo(3);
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
					false)))
			.isInstanceOf(ResponseStatusException.class)
			.satisfies(error -> assertThat(
				((ResponseStatusException) error).getStatusCode())
				.isEqualTo(HttpStatus.CONFLICT));

		var inactiveProduct = adminProductService.updateProduct(
			draft.id(),
			new AdminProductUpdateRequest(productRequest, ProductStatus.INACTIVE));
		assertThat(inactiveProduct.status()).isEqualTo(ProductStatus.INACTIVE);
		assertThat(adminProductService.listProducts())
			.anySatisfy(product -> {
				assertThat(product.id()).isEqualTo(draft.id());
				assertThat(product.variants()).hasSize(1);
			});
	}
}
