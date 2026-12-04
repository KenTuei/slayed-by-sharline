package com.slayedbysharline.backend.orders.api;

import java.math.BigDecimal;
import java.util.UUID;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import com.slayedbysharline.backend.orders.domain.OrderPaymentMethod;

public record RecordManualPaymentRequest(
		@NotNull
		@DecimalMin("0.01")
		@Digits(integer = 10, fraction = 2)
		BigDecimal amountKes,
		@NotNull
		OrderPaymentMethod method,
		@Size(max = 150)
		String transactionReference,
		@NotNull
		UUID idempotencyKey) {
}
