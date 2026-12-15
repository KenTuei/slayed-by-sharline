package com.slayedbysharline.backend.admin.api;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record AdminReportsResponse(
		PeriodSummary today,
		PeriodSummary thisWeek,
		PeriodSummary thisMonth,
		List<DailySalesPoint> dailySales,
		List<ProductSales> bestSellingProducts,
		List<CategorySales> bestSellingCategories,
		GrossProfitSummary grossProfit,
		CustomerActivity customerActivity,
		List<OperatorActivity> operatorActivity) {

	public record PeriodSummary(
			BigDecimal salesValueKes,
			BigDecimal previousSalesValueKes,
			BigDecimal collectionsKes,
			BigDecimal previousCollectionsKes,
			long deliveredOrderCount,
			long previousDeliveredOrderCount) {
	}

	public record DailySalesPoint(
			LocalDate date,
			BigDecimal salesValueKes,
			long deliveredOrderCount) {
	}

	public record ProductSales(
			String productName,
			long quantitySold,
			BigDecimal salesValueKes) {
	}

	public record CategorySales(
			String categoryName,
			long quantitySold,
			BigDecimal salesValueKes) {
	}

	public record GrossProfitSummary(
			BigDecimal grossProfitKes,
			long fullyCostedOrderCount,
			long missingCostOrderCount) {
	}

	public record CustomerActivity(
			long customersWithDeliveredOrders,
			long repeatCustomers) {
	}

	public record OperatorActivity(
			UUID operatorId,
			String operatorName,
			long deliveredOrderCount) {
	}
}
