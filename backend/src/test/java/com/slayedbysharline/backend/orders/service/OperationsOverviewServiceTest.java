package com.slayedbysharline.backend.orders.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.slayedbysharline.backend.orders.domain.CustomerOrderStatus;
import com.slayedbysharline.backend.orders.persistence.CustomerOrderRepository;

class OperationsOverviewServiceTest {

	private CustomerOrderRepository orderRepository;
	private OperationsOverviewService operationsOverviewService;

	@BeforeEach
	void setUp() {
		orderRepository = mock(CustomerOrderRepository.class);
		operationsOverviewService = new OperationsOverviewService(orderRepository);
	}

	@Test
	void returnsCountsForEachOpenFulfilmentStage() {
		when(orderRepository.countByStatus(CustomerOrderStatus.PENDING_CONFIRMATION)).thenReturn(3L);
		when(orderRepository.countByStatus(CustomerOrderStatus.CONFIRMED)).thenReturn(2L);
		when(orderRepository.countByStatus(CustomerOrderStatus.PROCESSING)).thenReturn(1L);
		when(orderRepository.countByStatus(CustomerOrderStatus.READY_FOR_DISPATCH)).thenReturn(4L);
		when(orderRepository.countByStatus(CustomerOrderStatus.OUT_FOR_DELIVERY)).thenReturn(2L);
		when(orderRepository.countByStatus(CustomerOrderStatus.DELIVERED)).thenReturn(5L);

		var overview = operationsOverviewService.getOverview();

		assertThat(overview.ordersAwaitingConfirmationCount()).isEqualTo(3L);
		assertThat(overview.confirmedOrdersCount()).isEqualTo(2L);
		assertThat(overview.ordersInPreparationCount()).isEqualTo(1L);
		assertThat(overview.ordersReadyForDispatchCount()).isEqualTo(4L);
		assertThat(overview.ordersOutForDeliveryCount()).isEqualTo(2L);
		assertThat(overview.deliveredOrdersCount()).isEqualTo(5L);
	}
}
