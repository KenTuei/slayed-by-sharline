package com.slayedbysharline.backend.operations.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.never;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;
import com.slayedbysharline.backend.catalogue.domain.Product;
import com.slayedbysharline.backend.catalogue.domain.ProductCategory;
import com.slayedbysharline.backend.catalogue.domain.ProductStatus;
import com.slayedbysharline.backend.catalogue.domain.ProductVariant;
import com.slayedbysharline.backend.catalogue.persistence.ProductRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductVariantRepository;
import com.slayedbysharline.backend.operations.domain.OperationsOffer;
import com.slayedbysharline.backend.operations.api.OperationsOfferRequest;
import com.slayedbysharline.backend.operations.persistence.OperationsOfferEventRepository;
import com.slayedbysharline.backend.operations.persistence.OperationsOfferRepository;

class OperationsOfferServiceTest {
	private static final Instant NOW = Instant.parse("2026-12-10T12:00:00Z");

	@Test
	void overlappingOfferIsCheckedAfterLockingItsProduct() {
		var offers = mock(OperationsOfferRepository.class);
		var products = mock(ProductRepository.class);
		var variants = mock(ProductVariantRepository.class);
		var product = variant("locking", "1250.00").getProduct();
		var productId = product.getId();
		var existing = new OperationsOffer("Existing", "PERCENT", new BigDecimal("10.00"),
			product, null, NOW.minusSeconds(60), NOW.plusSeconds(600), null);
		when(products.findByIdForUpdate(productId)).thenReturn(java.util.Optional.of(product));
		when(offers.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(existing));
		var service = new OperationsOfferService(offers, products, variants,
			mock(UserAccountRepository.class), mock(OperationsOfferEventRepository.class));
		var request = new OperationsOfferRequest("Concurrent offer", "PERCENT",
			new BigDecimal("5.00"), productId, null, NOW, NOW.plusSeconds(300));

		assertThatThrownBy(() -> service.create(UUID.randomUUID(), request))
			.isInstanceOf(org.springframework.web.server.ResponseStatusException.class)
			.hasMessageContaining("overlaps this period");

		verify(products).findByIdForUpdate(productId);
		verify(offers, never()).save(org.mockito.ArgumentMatchers.any());
	}

	@Test
	void quotesActiveScheduledInactiveAndExpiredOffersFromServerTime() {
		OperationsOfferRepository offers = mock(OperationsOfferRepository.class);
		OperationsOfferService service = new OperationsOfferService(offers,
			mock(ProductRepository.class), mock(ProductVariantRepository.class),
			mock(UserAccountRepository.class), mock(OperationsOfferEventRepository.class));

		ProductVariant discounted = variant("active", "1250.00");
		ProductVariant scheduled = variant("scheduled", "500.00");
		ProductVariant inactive = variant("inactive", "800.00");
		ProductVariant expired = variant("expired", "900.00");
		OperationsOffer activeOffer = offer(discounted, NOW.minusSeconds(60), NOW.plusSeconds(600), true);
		OperationsOffer scheduledOffer = offer(scheduled, NOW.plusSeconds(300), NOW.plusSeconds(900), true);
		OperationsOffer inactiveOffer = offer(inactive, NOW.minusSeconds(60), NOW.plusSeconds(600), false);
		OperationsOffer expiredOffer = offer(expired, NOW.minusSeconds(900), NOW.minusSeconds(1), true);
		List<ProductVariant> variants = List.of(discounted, scheduled, inactive, expired);
		when(offers.findActiveRelevant(variants.stream().map(v -> v.getProduct().getId()).toList(), NOW))
			.thenReturn(List.of(activeOffer, scheduledOffer, inactiveOffer, expiredOffer));

		var quotes = service.priceQuotes(variants, NOW);

		assertThat(quotes.get(discounted.getId()).sellingPriceKes()).isEqualByComparingTo("1125.00");
		assertThat(quotes.get(discounted.getId()).originalPriceKes()).isEqualByComparingTo("1250.00");
		assertThat(quotes.get(discounted.getId()).onOffer()).isTrue();
		assertThat(quotes.get(discounted.getId()).revalidateAfterMs()).isEqualTo(600_000L);
		assertThat(quotes.get(scheduled.getId()).sellingPriceKes()).isEqualByComparingTo("500.00");
		assertThat(quotes.get(scheduled.getId()).onOffer()).isFalse();
		assertThat(quotes.get(scheduled.getId()).revalidateAfterMs()).isEqualTo(300_000L);
		assertThat(quotes.get(inactive.getId()).onOffer()).isFalse();
		assertThat(quotes.get(inactive.getId()).revalidateAfterMs()).isNull();
		assertThat(quotes.get(expired.getId()).onOffer()).isFalse();
		assertThat(quotes.get(expired.getId()).revalidateAfterMs()).isNull();
	}

	private ProductVariant variant(String suffix, String price) {
		var category = new ProductCategory("test-" + suffix, "Test", 1);
		var product = new Product(category, "test-" + suffix, "Test " + suffix,
			"Test product", ProductStatus.ACTIVE);
		ReflectionTestUtils.setField(product, "id", UUID.randomUUID());
		var variant = new ProductVariant(product, "TEST-" + suffix, null, null,
			new BigDecimal(price), 1, false);
		ReflectionTestUtils.setField(variant, "id", UUID.randomUUID());
		return variant;
	}

	private OperationsOffer offer(ProductVariant variant, Instant startsAt, Instant endsAt, boolean active) {
		var offer = new OperationsOffer("Test offer", "PERCENT", new BigDecimal("10.00"),
			variant.getProduct(), variant, startsAt, endsAt, null);
		offer.setActive(active);
		return offer;
	}
}
