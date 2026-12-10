package com.slayedbysharline.backend.catalogue.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.verify;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import com.slayedbysharline.backend.catalogue.api.ProductDetailResponse;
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
import com.slayedbysharline.backend.catalogue.storage.ImageStorageService;
import com.slayedbysharline.backend.operations.service.OperationsOfferService;

class CatalogueQueryServiceTest {

	private ProductRepository productRepository;
	private ProductImageRepository productImageRepository;
	private ProductVariantRepository productVariantRepository;
	private ImageStorageService imageStorage;
	private CatalogueQueryService catalogueQueryService;

	@BeforeEach
	void setUp() {
		productRepository = mock(ProductRepository.class);
		productImageRepository = mock(ProductImageRepository.class);
		productVariantRepository = mock(ProductVariantRepository.class);
		imageStorage = mock(ImageStorageService.class);
		catalogueQueryService = new CatalogueQueryService(
			mock(ProductCategoryRepository.class),
			productRepository,
			productVariantRepository,
			productImageRepository,
			mock(CuratedCombinationRepository.class),
			imageStorage);
	}

	@Test
	void rejectsInvertedPriceRangeBeforeQueryingProducts() {
		assertThatThrownBy(() -> catalogueQueryService.listProducts(
				null,
				null,
				null,
				null,
				new BigDecimal("2000"),
				new BigDecimal("1000"),
				null,
				"newest",
				PageRequest.of(0, 20)))
			.isInstanceOf(ResponseStatusException.class)
			.satisfies(error -> assertThat(
				((ResponseStatusException) error).getStatusCode().value())
				.isEqualTo(400));

		verifyNoInteractions(productRepository);
	}

	@Test
	void rejectsUnsupportedSortOptionBeforeQueryingProducts() {
		assertThatThrownBy(() -> catalogueQueryService.listProducts(
				null,
				null,
				null,
				null,
				null,
				null,
				null,
				"random",
				PageRequest.of(0, 20)))
			.isInstanceOf(ResponseStatusException.class)
			.satisfies(error -> assertThat(
				((ResponseStatusException) error).getStatusCode().value())
				.isEqualTo(400));

		verifyNoInteractions(productRepository);
	}

	@Test
	void forwardsFeaturedAndNewArrivalFlagsToThePublicCatalogueQuery() {
		var pageable = PageRequest.of(0, 20);
		when(productRepository.findPublicProducts(ProductStatus.ACTIVE, true, false,
			null, "", "", "", null, null, null, "newest", pageable))
			.thenReturn(Page.empty(pageable));

		catalogueQueryService.listProducts(null, null, null, null, null, null,
			null, "newest", true, false, pageable);

		verify(productRepository).findPublicProducts(ProductStatus.ACTIVE, true, false,
			null, "", "", "", null, null, null, "newest", pageable);
	}

	@Test
	void excludesLegacyPlaceholderPhotosFromProductDetailAndPrimaryImage() {
		UUID productId = UUID.randomUUID();
		ProductCategory category = new ProductCategory("sporty-footwear", "Sporty Footwear", 3);
		Product product = new Product(
			category, "test-running-shoe", "Test Running Shoe", "A test product.", ProductStatus.ACTIVE);
		ReflectionTestUtils.setField(product, "id", productId);
		ProductVariant variant = new ProductVariant(
			product,
			"SBS-TESTRUNNINGSHOE-36",
			"36",
			null,
			new BigDecimal("4200"),
			1,
			false);
		ProductImage placeholder = new ProductImage(
			product,
			"https://images.example.test/old-photo.webp",
			ProductImage.LEGACY_PLACEHOLDER_ALT_PREFIX + " shoes",
			0);
		ProductImage approvedImage = new ProductImage(
			product,
			"https://images.example.test/front-view.webp",
			"Front view of the product",
			1);

		when(productRepository.findPublicProductBySlug("test-running-shoe", ProductStatus.ACTIVE))
			.thenReturn(Optional.of(product));
		when(productVariantRepository.findAllByProduct_IdAndActiveTrueOrderBySkuAsc(productId))
			.thenReturn(List.of(variant));
		when(productImageRepository.findAllByProduct_IdOrderByDisplayOrderAsc(productId))
			.thenReturn(List.of(placeholder, approvedImage));
		when(imageStorage.getUrl("https://images.example.test/front-view.webp"))
			.thenReturn("https://images.example.test/front-view.webp");

		ProductDetailResponse response = catalogueQueryService.getProduct("test-running-shoe");

		assertThat(response.images()).extracting("altText")
			.containsExactly("Front view of the product");
		assertThat(response.product().primaryImage().altText())
			.isEqualTo("Front view of the product");
	}

	@Test
	void keepsOfferFlagsAndRefreshBoundaryScopedToEachProductAndPairsDiscountPriceWithItsOwnOriginal() {
		var pageable = PageRequest.of(0, 20);
		var category = new ProductCategory("women-shoes", "Women's Shoes", 1);
		var offeredProduct = product(category, "offered-product");
		var regularProduct = product(category, "regular-product");
		var offeredProductRegularVariant = variant(offeredProduct, "OFFERED-REGULAR", "50.00");
		var offeredProductDiscountedVariant = variant(offeredProduct, "OFFERED-SALE", "120.00");
		var regularProductVariant = variant(regularProduct, "REGULAR", "200.00");
		var variants = List.of(offeredProductRegularVariant, offeredProductDiscountedVariant, regularProductVariant);
		var offeredQuote = new OperationsOfferService.PriceQuote(
			new BigDecimal("50.00"), new BigDecimal("50.00"), false, null);
		var discountedQuote = new OperationsOfferService.PriceQuote(
			new BigDecimal("120.00"), new BigDecimal("90.00"), true, 3_000L);
		var regularQuote = new OperationsOfferService.PriceQuote(
			new BigDecimal("200.00"), new BigDecimal("200.00"), false, 1_000L);
		var offerService = mock(OperationsOfferService.class);
		when(productRepository.findPublicProducts(ProductStatus.ACTIVE, null, null,
			null, "", "", "", null, null, null, "newest", pageable))
			.thenReturn(new PageImpl<>(List.of(offeredProduct, regularProduct), pageable, 2));
		when(productVariantRepository.findAllByProduct_IdInAndActiveTrueOrderByProduct_IdAscSkuAsc(
			List.of(offeredProduct.getId(), regularProduct.getId())))
			.thenReturn(variants);
		when(productImageRepository.findAllByProduct_IdInOrderByProduct_IdAscDisplayOrderAsc(
			List.of(offeredProduct.getId(), regularProduct.getId())))
			.thenReturn(List.of());
		when(offerService.priceQuotes(org.mockito.ArgumentMatchers.anyCollection(),
			org.mockito.ArgumentMatchers.any()))
			.thenReturn(Map.of(
				offeredProductRegularVariant.getId(), offeredQuote,
				offeredProductDiscountedVariant.getId(), discountedQuote,
				regularProductVariant.getId(), regularQuote));
		ReflectionTestUtils.setField(catalogueQueryService, "offerService", offerService);

		var result = catalogueQueryService.listProducts(null, null, null, null, null, null,
			null, "newest", null, null, pageable);

		var offeredSummary = result.content().get(0);
		assertThat(offeredSummary.hasPromotionalVariants()).isTrue();
		assertThat(offeredSummary.promotionRevalidateAfterMs()).isEqualTo(3_000L);
		assertThat(offeredSummary.priceFromKes()).isEqualByComparingTo("50.00");
		assertThat(offeredSummary.promotionalPriceFromKes()).isEqualByComparingTo("90.00");
		assertThat(offeredSummary.promotionalPriceFromOriginalKes()).isEqualByComparingTo("120.00");

		var regularSummary = result.content().get(1);
		assertThat(regularSummary.hasPromotionalVariants()).isFalse();
		assertThat(regularSummary.promotionRevalidateAfterMs()).isEqualTo(1_000L);
		assertThat(regularSummary.promotionalPriceFromKes()).isNull();
	}

	private Product product(ProductCategory category, String slug) {
		var product = new Product(category, slug, slug, "Test product", ProductStatus.ACTIVE);
		ReflectionTestUtils.setField(product, "id", UUID.randomUUID());
		return product;
	}

	private ProductVariant variant(Product product, String sku, String price) {
		var variant = new ProductVariant(product, sku, null, null,
			new BigDecimal(price), 1, false);
		ReflectionTestUtils.setField(variant, "id", UUID.randomUUID());
		return variant;
	}
}
