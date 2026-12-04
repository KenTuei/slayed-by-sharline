package com.slayedbysharline.backend.admin.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.slayedbysharline.backend.admin.api.AdminOverviewResponse;
import com.slayedbysharline.backend.catalogue.domain.ProductStatus;
import com.slayedbysharline.backend.catalogue.persistence.ProductRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductVariantRepository;
import com.slayedbysharline.backend.orders.domain.CustomerOrderStatus;
import com.slayedbysharline.backend.orders.persistence.CustomerOrderRepository;
import com.slayedbysharline.backend.personalorders.persistence.PersonalOrderRequestRepository;

@Service
public class AdminOverviewService {

	private final ProductRepository productRepository;
	private final ProductVariantRepository productVariantRepository;
	private final CustomerOrderRepository customerOrderRepository;
	private final PersonalOrderRequestRepository personalOrderRequestRepository;

	public AdminOverviewService(
			ProductRepository productRepository,
			ProductVariantRepository productVariantRepository,
			CustomerOrderRepository customerOrderRepository,
			PersonalOrderRequestRepository personalOrderRequestRepository) {
		this.productRepository = productRepository;
		this.productVariantRepository = productVariantRepository;
		this.customerOrderRepository = customerOrderRepository;
		this.personalOrderRequestRepository = personalOrderRequestRepository;
	}

	@Transactional(readOnly = true)
	public AdminOverviewResponse getOverview() {
		return new AdminOverviewResponse(
			productRepository.countPublicProducts(ProductStatus.ACTIVE),
			productRepository.countByStatus(ProductStatus.DRAFT),
			productRepository.countByStatus(ProductStatus.INACTIVE),
			productVariantRepository.sumReadyStockForActiveProducts(ProductStatus.ACTIVE),
			customerOrderRepository.countByStatus(CustomerOrderStatus.PENDING_CONFIRMATION),
			personalOrderRequestRepository.countByReviewedAtIsNull());
	}
}
