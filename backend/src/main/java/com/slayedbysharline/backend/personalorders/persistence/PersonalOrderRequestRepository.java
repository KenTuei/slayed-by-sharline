package com.slayedbysharline.backend.personalorders.persistence;

import java.util.UUID;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.slayedbysharline.backend.personalorders.domain.PersonalOrderRequest;

public interface PersonalOrderRequestRepository extends JpaRepository<PersonalOrderRequest, UUID> {

	@Query("""
		select request
		from PersonalOrderRequest request
		order by case when request.reviewedAt is null then 0 else 1 end,
			request.submittedAt desc
		""")
	List<PersonalOrderRequest> findAllForAdminReview();

	long countByReviewedAtIsNull();
}
