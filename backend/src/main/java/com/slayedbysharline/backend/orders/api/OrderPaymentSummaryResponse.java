package com.slayedbysharline.backend.orders.api;

import java.math.BigDecimal;
import java.util.List;

public record OrderPaymentSummaryResponse(
		String orderReference,
		BigDecimal orderTotalKes,
		BigDecimal collectedKes,
		BigDecimal outstandingKes,
		List<ManualPaymentRecordResponse> payments) {
}
