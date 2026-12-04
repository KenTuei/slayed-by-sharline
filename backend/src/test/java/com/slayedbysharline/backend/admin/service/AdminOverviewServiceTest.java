package com.slayedbysharline.backend.admin.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.slayedbysharline.backend.catalogue.domain.ProductStatus;
import com.slayedbysharline.backend.catalogue.persistence.ProductRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductVariantRepository;
import com.slayedbysharline.backend.orders.domain.CustomerOrderStatus;
import com.slayedbysharline.backend.orders.persistence.CustomerOrderRepository;
import com.slayedbysharline.backend.personalorders.persistence.PersonalOrderRequestRepository;

class AdminOverviewServiceTest {

	private ProductRepository productRepository;
	private ProductVariantRepository productVariantRepository;
	private CustomerOrderRepository customerOrderRepository;
	private PersonalOrderRequestRepository personalOrderRequestRepository;
	private AdminOverviewService adminOverviewService;

	@BeforeEach
	void setUp() {
		productRepository = mock(ProductRepository.class);
		productVariantRepository = mock(ProductVariantRepository.class);
		customerOrderRepository = mock(CustomerOrderRepository.class);
		personalOrderRequestRepository = mock(PersonalOrderRequestRepository.class);
		adminOverviewService = new AdminOverviewService(
			productRepository,
			productVariantRepository,
			customerOrderRepository,
			personalOrderRequestRepository);
	}

	@Test
	void returnsLiveCatalogueInventoryAndPendingOrderCounts() {
		when(productRepository.countPublicProducts(ProductStatus.ACTIVE)).thenReturn(4L);
		when(productRepository.countByStatus(ProductStatus.DRAFT)).thenReturn(2L);
		when(productRepository.countByStatus(ProductStatus.INACTIVE)).thenReturn(1L);
		when(productVariantRepository.sumReadyStockForActiveProducts(ProductStatus.ACTIVE))
			.thenReturn(9L);
		when(customerOrderRepository.countByStatus(CustomerOrderStatus.PENDING_CONFIRMATION))
			.thenReturn(3L);
		when(personalOrderRequestRepository.countByReviewedAtIsNull()).thenReturn(2L);

		var overview = adminOverviewService.getOverview();

		assertThat(overview.activeProductCount()).isEqualTo(4L);
		assertThat(overview.draftProductCount()).isEqualTo(2L);
		assertThat(overview.inactiveProductCount()).isEqualTo(1L);
		assertThat(overview.availableReadyStockUnits()).isEqualTo(9L);
		assertThat(overview.ordersAwaitingConfirmationCount()).isEqualTo(3L);
		assertThat(overview.personalOrderRequestsCount()).isEqualTo(2L);
	}
}
