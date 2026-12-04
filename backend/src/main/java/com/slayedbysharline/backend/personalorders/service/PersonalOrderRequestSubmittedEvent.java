package com.slayedbysharline.backend.personalorders.service;

import com.slayedbysharline.backend.personalorders.domain.PersonalOrderRequest;

public record PersonalOrderRequestSubmittedEvent(PersonalOrderRequest request) {
}
