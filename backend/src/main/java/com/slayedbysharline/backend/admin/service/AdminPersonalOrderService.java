package com.slayedbysharline.backend.admin.service;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.slayedbysharline.backend.admin.api.AdminPersonalOrderResponse;
import com.slayedbysharline.backend.personalorders.domain.PersonalOrderRequest;
import com.slayedbysharline.backend.personalorders.persistence.PersonalOrderRequestRepository;

@Service
public class AdminPersonalOrderService {

	private final PersonalOrderRequestRepository personalOrderRequestRepository;

	public AdminPersonalOrderService(
			PersonalOrderRequestRepository personalOrderRequestRepository) {
		this.personalOrderRequestRepository = personalOrderRequestRepository;
	}

	@Transactional(readOnly = true)
	public List<AdminPersonalOrderResponse> listRequests() {
		return personalOrderRequestRepository.findAllForAdminReview()
			.stream()
			.map(AdminPersonalOrderService::toResponse)
			.toList();
	}

	@Transactional
	public AdminPersonalOrderResponse markReviewed(UUID requestId) {
		var request = personalOrderRequestRepository.findById(requestId)
			.orElseThrow(() -> new ResponseStatusException(
				HttpStatus.NOT_FOUND,
				"Personal Orders enquiry not found."));
		request.markReviewed();
		return toResponse(request);
	}

	private static AdminPersonalOrderResponse toResponse(PersonalOrderRequest request) {
		return new AdminPersonalOrderResponse(
			request.getId(),
			request.getFullName(),
			request.getPhoneNumber(),
			request.getEmail(),
			request.getDescription(),
			request.getReferenceUrl(),
			request.getSubmittedAt(),
			request.getReviewedAt());
	}
}
