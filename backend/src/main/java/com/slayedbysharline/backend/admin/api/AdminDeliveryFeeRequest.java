package com.slayedbysharline.backend.admin.api;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;

public record AdminDeliveryFeeRequest(
		@NotNull @DecimalMin("0.00") @Digits(integer = 10, fraction = 2)
		BigDecimal deliveryFeeKes) {
}
