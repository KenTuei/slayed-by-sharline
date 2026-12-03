package com.slayedbysharline.backend.personalorders.api;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.slayedbysharline.backend.personalorders.service.PersonalOrderRequestService;

@RestController
@RequestMapping("/api/personal-orders")
public class PersonalOrderRequestController {

	private final PersonalOrderRequestService personalOrderRequestService;

	public PersonalOrderRequestController(PersonalOrderRequestService personalOrderRequestService) {
		this.personalOrderRequestService = personalOrderRequestService;
	}

	@PostMapping
	public ResponseEntity<PersonalOrderSubmissionResponse> submit(
			@Valid @RequestBody CreatePersonalOrderRequest request) {
		personalOrderRequestService.createRequest(request);

		return ResponseEntity.status(HttpStatus.CREATED).body(
			new PersonalOrderSubmissionResponse(
				"Your enquiry has been received. This is not a confirmed purchase. We will contact you to discuss availability, pricing, sourcing, shipping and delivery."));
	}
}
