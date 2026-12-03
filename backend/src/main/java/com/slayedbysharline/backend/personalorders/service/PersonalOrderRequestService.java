package com.slayedbysharline.backend.personalorders.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.slayedbysharline.backend.personalorders.api.CreatePersonalOrderRequest;
import com.slayedbysharline.backend.personalorders.domain.PersonalOrderRequest;
import com.slayedbysharline.backend.personalorders.persistence.PersonalOrderRequestRepository;

@Service
public class PersonalOrderRequestService {

	private final PersonalOrderRequestRepository personalOrderRequestRepository;

	public PersonalOrderRequestService(
			PersonalOrderRequestRepository personalOrderRequestRepository) {
		this.personalOrderRequestRepository = personalOrderRequestRepository;
	}

	@Transactional
	public PersonalOrderRequest createRequest(CreatePersonalOrderRequest request) {
		PersonalOrderRequest personalOrderRequest = new PersonalOrderRequest(
			request.fullName(),
			request.phoneNumber(),
			request.email(),
			request.description(),
			request.referenceUrl());

		return personalOrderRequestRepository.save(personalOrderRequest);
	}
}
