package com.slayedbysharline.backend.admin.service;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.slayedbysharline.backend.admin.api.AdminReportsResponse;
import com.slayedbysharline.backend.admin.persistence.AdminReportsRepository;
import com.slayedbysharline.backend.admin.persistence.AdminReportsRepository.DailySalesTotals;
import com.slayedbysharline.backend.admin.persistence.AdminReportsRepository.PeriodTotals;

@Service
public class AdminReportsService {

	private static final ZoneId BUSINESS_ZONE = ZoneId.of("Africa/Nairobi");
	private final AdminReportsRepository reportsRepository;
	private final Clock clock;

	public AdminReportsService(
			AdminReportsRepository reportsRepository,
			Clock clock) {
		this.reportsRepository = reportsRepository;
		this.clock = clock;
	}

	@Transactional(readOnly = true)
	public AdminReportsResponse getReports() {
		LocalDate today = LocalDate.now(clock.withZone(BUSINESS_ZONE));
		PeriodWindow todayWindow = window(today, today.plusDays(1));
		LocalDate weekStart = today.with(DayOfWeek.MONDAY);
		PeriodWindow weekWindow = window(weekStart, weekStart.plusWeeks(1));
		LocalDate monthStart = today.withDayOfMonth(1);
		PeriodWindow monthWindow = window(monthStart, monthStart.plusMonths(1));
		PeriodWindow previousDayWindow = window(today.minusDays(1), today);
		PeriodWindow previousWeekWindow = window(weekStart.minusWeeks(1), weekStart);
		PeriodWindow previousMonthWindow =
			window(monthStart.minusMonths(1), monthStart);

		PeriodTotals currentDay = reportsRepository.getPeriodTotals(
			todayWindow.start(),
			todayWindow.end());
		PeriodTotals previousDay = reportsRepository.getPeriodTotals(
			previousDayWindow.start(),
			previousDayWindow.end());
		PeriodTotals currentWeek = reportsRepository.getPeriodTotals(
			weekWindow.start(),
			weekWindow.end());
		PeriodTotals previousWeek = reportsRepository.getPeriodTotals(
			previousWeekWindow.start(),
			previousWeekWindow.end());
		PeriodTotals currentMonth = reportsRepository.getPeriodTotals(
			monthWindow.start(),
			monthWindow.end());
		PeriodTotals previousMonth = reportsRepository.getPeriodTotals(
			previousMonthWindow.start(),
			previousMonthWindow.end());

		LocalDate chartStart = today.minusDays(29);
		PeriodWindow chartWindow = window(chartStart, today.plusDays(1));
		Map<LocalDate, DailySalesTotals> dailyTotals =
			reportsRepository.getDailySales(chartWindow.start(), chartWindow.end())
				.stream()
				.collect(Collectors.toMap(DailySalesTotals::date, totals -> totals));
		List<AdminReportsResponse.DailySalesPoint> dailySales = IntStream.range(0, 30)
			.mapToObj(chartStart::plusDays)
			.map(date -> {
				DailySalesTotals totals = dailyTotals.get(date);
				return new AdminReportsResponse.DailySalesPoint(
					date,
					totals == null ? BigDecimal.ZERO : totals.salesValueKes(),
					totals == null ? 0 : totals.deliveredOrderCount());
			})
			.toList();

		var grossProfit = reportsRepository.getGrossProfit(
			monthWindow.start(),
			monthWindow.end());
		var customerActivity = reportsRepository.getCustomerActivity(
			monthWindow.start(),
			monthWindow.end());
		return new AdminReportsResponse(
			summary(currentDay, previousDay),
			summary(currentWeek, previousWeek),
			summary(currentMonth, previousMonth),
			dailySales,
			reportsRepository.getBestSellingProducts(
				monthWindow.start(),
				monthWindow.end())
				.stream()
				.map(product -> new AdminReportsResponse.ProductSales(
					product.productName(),
					product.quantitySold(),
					product.salesValueKes()))
				.toList(),
			reportsRepository.getBestSellingCategories(
				monthWindow.start(),
				monthWindow.end())
				.stream()
				.map(category -> new AdminReportsResponse.CategorySales(
					category.categoryName(),
					category.quantitySold(),
					category.salesValueKes()))
				.toList(),
			new AdminReportsResponse.GrossProfitSummary(
				grossProfit.grossProfitKes(),
				grossProfit.fullyCostedOrderCount(),
				grossProfit.missingCostOrderCount()),
			new AdminReportsResponse.CustomerActivity(
				customerActivity.customersWithDeliveredOrders(),
				customerActivity.repeatCustomers()),
			reportsRepository.getOperatorActivity(
				monthWindow.start(),
				monthWindow.end())
				.stream()
				.map(operator -> new AdminReportsResponse.OperatorActivity(
					operator.operatorId(),
					operator.operatorName(),
					operator.deliveredOrderCount()))
				.toList());
	}

	private AdminReportsResponse.PeriodSummary summary(
			PeriodTotals current,
			PeriodTotals previous) {
		return new AdminReportsResponse.PeriodSummary(
			current.salesValueKes(),
			previous.salesValueKes(),
			current.collectionsKes(),
			previous.collectionsKes(),
			current.deliveredOrderCount(),
			previous.deliveredOrderCount());
	}

	private PeriodWindow window(LocalDate start, LocalDate end) {
		return new PeriodWindow(
			start.atStartOfDay(BUSINESS_ZONE).toInstant(),
			end.atStartOfDay(BUSINESS_ZONE).toInstant());
	}

	private record PeriodWindow(Instant start, Instant end) {
	}
}
