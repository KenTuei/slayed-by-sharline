package com.slayedbysharline.backend.personalorders.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.context.ApplicationEventPublisher;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.slayedbysharline.backend.personalorders.api.CreatePersonalOrderRequest;
import com.slayedbysharline.backend.personalorders.domain.PersonalOrderRequest;
import com.slayedbysharline.backend.personalorders.persistence.PersonalOrderRequestRepository;

@ExtendWith(MockitoExtension.class)
class PersonalOrderRequestServiceTest {

	@Mock
	private PersonalOrderRequestRepository personalOrderRequestRepository;

	@Mock
	private ApplicationEventPublisher eventPublisher;

	@InjectMocks
	private PersonalOrderRequestService personalOrderRequestService;

	@Test
	void createsAndPersistsAnEnquiryWithoutAnOptionalReferenceUrl() {
		when(personalOrderRequestRepository.save(any(PersonalOrderRequest.class)))
			.thenAnswer(invocation -> invocation.getArgument(0));
		CreatePersonalOrderRequest request = new CreatePersonalOrderRequest(
			"Amina Customer",
			"+254700000000",
			null,
			"A tan leather shoulder bag",
			null);

		PersonalOrderRequest saved = personalOrderRequestService.createRequest(request);

		assertThat(saved.getFullName()).isEqualTo("Amina Customer");
		assertThat(saved.getPhoneNumber()).isEqualTo("+254700000000");
		assertThat(saved.getEmail()).isNull();
		assertThat(saved.getDescription()).isEqualTo("A tan leather shoulder bag");
		assertThat(saved.getReferenceUrl()).isNull();
		verify(personalOrderRequestRepository).save(any(PersonalOrderRequest.class));
	}
}
