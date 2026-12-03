package com.slayedbysharline.backend.orders.api;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PlaceOrderRequest(
	@NotBlank @Size(max = 150) String customerName,
	@NotBlank @Email @Size(max = 254) String customerEmail,
	@NotBlank @Size(max = 30) String customerPhone,
	@NotBlank @Size(max = 200) String streetAddress,
	@NotBlank @Size(max = 120) String areaEstate,
	@NotBlank @Size(max = 200) String buildingOrLandmark) {
}
