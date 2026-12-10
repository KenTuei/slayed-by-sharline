package com.slayedbysharline.backend.customer.api;

import java.util.List;
import java.util.UUID;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import com.slayedbysharline.backend.customer.api.CustomerPortalDtos.*;
import com.slayedbysharline.backend.customer.service.CustomerPortalService;

@RestController
@RequestMapping("/api/customer/reviews")
public class CustomerReviewController {
	private final CustomerPortalService service;
	public CustomerReviewController(CustomerPortalService service) { this.service=service; }
	@GetMapping public List<ReviewResponse> list(@AuthenticationPrincipal Jwt jwt) { return service.myReviews(customerId(jwt)); }
	@GetMapping("/eligible") public List<EligibleReviewResponse> eligible(@AuthenticationPrincipal Jwt jwt) { return service.eligibleReviews(customerId(jwt)); }
	@PostMapping @ResponseStatus(HttpStatus.CREATED) public ReviewResponse submit(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ReviewRequest request) { return service.submitReview(customerId(jwt), request); }
	private UUID customerId(Jwt jwt) { return UUID.fromString(jwt.getSubject()); }
}
