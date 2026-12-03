package com.slayedbysharline.backend.catalogue;

import static org.assertj.core.api.Assertions.assertThat;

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
			null,
			null,
			BigDecimal.ONE,
			0,
			true));
		productVariantRepository.save(new ProductVariant(
			handbag,
			"catalogue-test-handbag-" + testToken,
			null,
			null,
			BigDecimal.ONE,
			0,
			true));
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
			.containsExactly(variant);
		assertThat(productImageRepository.findAllByProduct_IdOrderByDisplayOrderAsc(shoe.getId()))
			.containsExactly(image);
		assertThat(curatedCombinationRepository.findById(combination.getId()))
			.contains(combination);
		assertThat(variant.isPreorderEnabled()).isTrue();
		assertThat(variant.getStockOnHand()).isZero();

		assertThat(catalogueQueryService.listProducts(
				"womens-shoes",
				PageRequest.of(0, 20))
			.content())
			.extracting(ProductSummaryResponse::id)
			.contains(shoe.getId());

		ProductDetailResponse productDetail = catalogueQueryService.getProduct(shoe.getSlug());
		assertThat(productDetail.variants()).hasSize(1);
		assertThat(productDetail.variants().get(0).readyStockAvailable()).isFalse();
		assertThat(productDetail.variants().get(0).preorderAvailable()).isTrue();
		assertThat(productDetail.images()).hasSize(1);

		assertThat(catalogueQueryService.listCuratedCombinations())
			.extracting(CuratedCombinationResponse::id)
			.contains(combination.getId());
	}
}
