package com.slayedbysharline.backend.catalogue.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;

import java.math.BigDecimal;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageRequest;
import org.springframework.web.server.ResponseStatusException;

import com.slayedbysharline.backend.catalogue.persistence.CuratedCombinationRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductCategoryRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductImageRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductVariantRepository;

class CatalogueQueryServiceTest {

	private ProductRepository productRepository;
	private CatalogueQueryService catalogueQueryService;

	@BeforeEach
	void setUp() {
		productRepository = mock(ProductRepository.class);
		catalogueQueryService = new CatalogueQueryService(
			mock(ProductCategoryRepository.class),
			productRepository,
			mock(ProductVariantRepository.class),
			mock(ProductImageRepository.class),
			mock(CuratedCombinationRepository.class),
			mock(com.slayedbysharline.backend.catalogue.storage.ImageStorageService.class));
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
}
