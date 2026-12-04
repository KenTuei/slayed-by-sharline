package com.slayedbysharline.backend.orders.api;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import com.slayedbysharline.backend.orders.domain.OrderPaymentMethod;

public record ManualPaymentRecordResponse(
		UUID id,
		OrderPaymentMethod method,
		BigDecimal amountKes,
		String transactionReference,
		String recordedBy,
		Instant confirmedAt) {
}
