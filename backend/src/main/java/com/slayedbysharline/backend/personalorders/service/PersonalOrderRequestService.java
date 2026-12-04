package com.slayedbysharline.backend.personalorders.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.context.ApplicationEventPublisher;

import com.slayedbysharline.backend.personalorders.api.CreatePersonalOrderRequest;
import com.slayedbysharline.backend.personalorders.domain.PersonalOrderRequest;
import com.slayedbysharline.backend.personalorders.persistence.PersonalOrderRequestRepository;

@Service
public class PersonalOrderRequestService {

	private final PersonalOrderRequestRepository personalOrderRequestRepository;
	private final ApplicationEventPublisher eventPublisher;

	public PersonalOrderRequestService(
			PersonalOrderRequestRepository personalOrderRequestRepository,
			ApplicationEventPublisher eventPublisher) {
		this.personalOrderRequestRepository = personalOrderRequestRepository;
		this.eventPublisher = eventPublisher;
	}

	@Transactional
	public PersonalOrderRequest createRequest(CreatePersonalOrderRequest request) {
		PersonalOrderRequest personalOrderRequest = new PersonalOrderRequest(
			request.fullName(),
			request.phoneNumber(),
			request.email(),
			request.description(),
			request.referenceUrl());

		PersonalOrderRequest saved = personalOrderRequestRepository.save(personalOrderRequest);
		eventPublisher.publishEvent(new PersonalOrderRequestSubmittedEvent(saved));
		return saved;
	}
}
