package com.slayedbysharline.backend.customer.api;

import java.time.Instant;
import java.util.UUID;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class CustomerPortalDtos {
	private CustomerPortalDtos() {}
	public record WishlistItemResponse(UUID productId, String productSlug, String productName, Instant createdAt) {}
	public record AddressRequest(@NotBlank @Size(max=60) String label, @NotBlank @Size(max=30) String customerPhone, @NotBlank @Size(max=255) String streetAddress, @NotBlank @Size(max=160) String areaEstate, @NotBlank @Size(max=160) String buildingOrLandmark, boolean isDefault) {}
	public record AddressResponse(UUID id, String label, String customerPhone, String streetAddress, String areaEstate, String buildingOrLandmark, boolean isDefault, Instant createdAt) {}
	public record ReviewRequest(@NotBlank String orderReference, @NotNull UUID productId, @Min(1) @Max(5) int rating, @NotBlank @Size(max=120) String title, @NotBlank @Size(max=2000) String reviewText) {}
	public record ReviewResponse(UUID id, UUID productId, String productSlug, String productName, String orderReference, int rating, String title, String reviewText, String moderationStatus, Instant createdAt) {}
	public record EligibleReviewResponse(UUID productId, String productSlug, String productName, String orderReference) {}
	public record ReviewModerationRequest(@NotBlank String status) {}
	public record OrderUpdateResponse(String fromStatus, String toStatus, Instant changedAt) {}
}
