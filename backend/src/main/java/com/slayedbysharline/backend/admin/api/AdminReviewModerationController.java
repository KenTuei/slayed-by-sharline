package com.slayedbysharline.backend.admin.api;

import java.util.List;
import java.util.UUID;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import com.slayedbysharline.backend.customer.api.CustomerPortalDtos.ReviewModerationRequest;
import com.slayedbysharline.backend.customer.api.CustomerPortalDtos.ReviewResponse;
import com.slayedbysharline.backend.customer.service.CustomerPortalService;

@RestController
@RequestMapping("/api/admin/reviews")
public class AdminReviewModerationController {
	private final CustomerPortalService service;
	public AdminReviewModerationController(CustomerPortalService service) { this.service=service; }
	@GetMapping("/pending") public List<ReviewResponse> pending() { return service.pendingReviews(); }
	@PatchMapping("/{reviewId}/moderation") public ReviewResponse moderate(@PathVariable UUID reviewId, @Valid @RequestBody ReviewModerationRequest request) { return service.moderateReview(reviewId, request.status()); }
}
