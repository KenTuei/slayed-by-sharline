package com.slayedbysharline.backend.catalogue;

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
import org.springframework.data.domain.PageRequest;
import org.springframework.transaction.annotation.Transactional;

import com.slayedbysharline.backend.catalogue.api.CuratedCombinationResponse;
import com.slayedbysharline.backend.catalogue.api.ProductDetailResponse;
import com.slayedbysharline.backend.catalogue.api.ProductSummaryResponse;
import com.slayedbysharline.backend.catalogue.domain.CuratedCombination;
import com.slayedbysharline.backend.catalogue.domain.Product;
import com.slayedbysharline.backend.catalogue.domain.ProductCategory;
import com.slayedbysharline.backend.catalogue.domain.ProductImage;
import com.slayedbysharline.backend.catalogue.domain.ProductStatus;
import com.slayedbysharline.backend.catalogue.domain.ProductVariant;
import com.slayedbysharline.backend.catalogue.persistence.CuratedCombinationRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductCategoryRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductImageRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductVariantRepository;
import com.slayedbysharline.backend.catalogue.service.CatalogueQueryService;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

@SpringBootTest
@EnabledIfEnvironmentVariable(
	named = "RUN_POSTGRES_INTEGRATION_TESTS",
	matches = "true")
class CataloguePostgresIntegrationTest {

	@Autowired
	private ProductCategoryRepository productCategoryRepository;

	@Autowired
	private ProductRepository productRepository;

	@Autowired
	private ProductVariantRepository productVariantRepository;

	@Autowired
	private ProductImageRepository productImageRepository;

	@Autowired
	private CuratedCombinationRepository curatedCombinationRepository;

	@Autowired
	private CatalogueQueryService catalogueQueryService;

	@PersistenceContext
	private EntityManager entityManager;

	@Test
	@Transactional
	void migratesSeedCategoriesAndServesPersistedCatalogueRelationships() {
		assertThat(productCategoryRepository.findAllByActiveTrueOrderByDisplayOrderAsc())
			.extracting(ProductCategory::getSlug)
			.containsExactly("womens-shoes", "mens-shoes", "sporty-footwear", "handbags");

		ProductCategory shoeCategory = productCategoryRepository
			.findBySlugAndActiveTrue("womens-shoes")
			.orElseThrow();
		ProductCategory handbagCategory = productCategoryRepository
			.findBySlugAndActiveTrue("handbags")
			.orElseThrow();
		String testToken = UUID.randomUUID().toString();

		Product shoe = productRepository.save(new Product(
			shoeCategory,
			"catalogue-test-shoe-" + testToken,
			"Catalogue integration test shoe",
			"Temporary integration-test data.",
			ProductStatus.ACTIVE));
		Product handbag = productRepository.save(new Product(
			handbagCategory,
			"catalogue-test-handbag-" + testToken,
			"Catalogue integration test handbag",
			"Temporary integration-test data.",
			ProductStatus.ACTIVE));
		ProductVariant variant = productVariantRepository.save(new ProductVariant(
			shoe,
			"catalogue-test-" + testToken,
			"40",
			"Mocha",
			new BigDecimal("1200.00"),
			0,
			true));
		shoe.updateContent("Short approved copy", null, null, null, null, null, null,
			true, true, true);
		ProductVariant unavailableVariant = productVariantRepository.save(new ProductVariant(
			shoe,
			"catalogue-test-unavailable-" + testToken,
			"41",
			"Sand",
			new BigDecimal("1700.00"),
			0,
			false));
		productVariantRepository.save(new ProductVariant(
			handbag,
			"catalogue-test-handbag-" + testToken,
			null,
			null,
			new BigDecimal("5000.00"),
			0,
			false));
		ProductImage image = productImageRepository.save(new ProductImage(
			shoe,
			"https://example.invalid/catalogue-test.png",
			"Temporary test image",
			0));
		CuratedCombination combination = curatedCombinationRepository.save(
			new CuratedCombination(
				shoe,
				handbag,
				"Temporary integration-test pairing",
				null,
				0));
		entityManager.flush();

		assertThat(productVariantRepository
			.findAllByProduct_IdAndActiveTrueOrderBySkuAsc(shoe.getId()))
			.contains(variant, unavailableVariant)
			.hasSize(2);
		assertThat(productImageRepository.findAllByProduct_IdOrderByDisplayOrderAsc(shoe.getId()))
			.containsExactly(image);
		assertThat(curatedCombinationRepository.findById(combination.getId()))
			.contains(combination);
		assertThat(variant.isPreorderEnabled()).isTrue();
		assertThat(variant.getStockOnHand()).isZero();

		assertThat(catalogueQueryService.listProducts(
				"womens-shoes",
				null,
				null,
				null,
				null,
				null,
				null,
				"newest",
				PageRequest.of(0, 20))
			.content())
			.extracting(ProductSummaryResponse::id)
			.contains(shoe.getId());

		assertThat(catalogueQueryService.listProducts(
				"womens-shoes",
				"test shoe",
				"40",
				"mocha",
				new BigDecimal("1000.00"),
				new BigDecimal("1500.00"),
				"preorder",
				"price-asc",
				PageRequest.of(0, 20))
			.content())
			.extracting(ProductSummaryResponse::id)
			.contains(shoe.getId());

		assertThat(catalogueQueryService.listProducts(
				"womens-shoes",
				"test shoe",
				"40",
				"mocha",
				new BigDecimal("1000.00"),
				new BigDecimal("1500.00"),
				"ready-stock",
				"price-asc",
				PageRequest.of(0, 20))
			.content())
			.extracting(ProductSummaryResponse::id)
			.doesNotContain(shoe.getId());

		assertThat(catalogueQueryService.listProducts(
				"handbags",
				null,
				null,
				null,
				new BigDecimal("5000.00"),
				new BigDecimal("5000.00"),
				"unavailable",
				"price-asc",
				PageRequest.of(0, 20))
			.content())
			.extracting(ProductSummaryResponse::id)
			.contains(handbag.getId())
			.doesNotContain(shoe.getId());

		ProductDetailResponse productDetail = catalogueQueryService.getProduct(shoe.getSlug());
		assertThat(productDetail.variants()).hasSize(2);
		assertThat(productDetail.variants())
			.anySatisfy(productVariant -> {
				assertThat(productVariant.readyStockAvailable()).isFalse();
				assertThat(productVariant.preorderAvailable()).isTrue();
			});
		assertThat(productDetail.images()).hasSize(1);
		assertThat(productDetail.product().shortDescription()).isEqualTo("Short approved copy");
		assertThat(productDetail.product().featured()).isTrue();
		assertThat(productDetail.product().newArrival()).isTrue();
		assertThat(catalogueQueryService.listProducts(null, null, null, null, null, null,
			null, "newest", true, true, PageRequest.of(0, 20)).content())
			.extracting(ProductSummaryResponse::id).contains(shoe.getId());

		assertThat(catalogueQueryService.listCuratedCombinations())
			.extracting(CuratedCombinationResponse::id)
			.contains(combination.getId());

		shoe.updateContent("Short approved copy", null, null, null, null, null, null,
			true, true, false);
		entityManager.flush();
		assertThat(catalogueQueryService.listProducts("womens-shoes", null, null, null,
			null, null, null, "newest", PageRequest.of(0, 20)).content())
			.extracting(ProductSummaryResponse::id).doesNotContain(shoe.getId());
		assertThatThrownBy(() -> catalogueQueryService.getProduct(shoe.getSlug()))
			.isInstanceOf(ResponseStatusException.class)
			.satisfies(error -> assertThat(((ResponseStatusException) error).getStatusCode())
				.isEqualTo(HttpStatus.NOT_FOUND));
		assertThat(catalogueQueryService.listCuratedCombinations())
			.extracting(CuratedCombinationResponse::id)
			.doesNotContain(combination.getId());
	}
}
