package com.slayedbysharline.backend.personalorders.persistence;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.slayedbysharline.backend.personalorders.domain.PersonalOrderRequest;

public interface PersonalOrderRequestRepository extends JpaRepository<PersonalOrderRequest, UUID> {
}
