package com.slayedbysharline.backend.admin.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.slayedbysharline.backend.admin.persistence.AdminReportsRepository;
import com.slayedbysharline.backend.admin.persistence.AdminReportsRepository.CustomerTotals;
import com.slayedbysharline.backend.admin.persistence.AdminReportsRepository.DailySalesTotals;
import com.slayedbysharline.backend.admin.persistence.AdminReportsRepository.GrossProfitTotals;
import com.slayedbysharline.backend.admin.persistence.AdminReportsRepository.OperatorTotals;
import com.slayedbysharline.backend.admin.persistence.AdminReportsRepository.PeriodTotals;

class AdminReportsServiceTest {

	private AdminReportsRepository reportsRepository;
	private AdminReportsService reportsService;

	@BeforeEach
	void setUp() {
		reportsRepository = mock(AdminReportsRepository.class);
		reportsService = new AdminReportsService(
			reportsRepository,
			Clock.fixed(Instant.parse("2025-01-05T22:30:00Z"), ZoneOffset.UTC));
		when(reportsRepository.getPeriodTotals(any(), any()))
			.thenReturn(new PeriodTotals(
				2,
				new BigDecimal("1000.00"),
				new BigDecimal("600.00")));
		when(reportsRepository.getDailySales(any(), any()))
			.thenReturn(List.of(new DailySalesTotals(
				LocalDate.parse("2025-01-05"),
				1,
				new BigDecimal("450.00"))));
		when(reportsRepository.getBestSellingProducts(any(), any())).thenReturn(List.of());
		when(reportsRepository.getBestSellingCategories(any(), any())).thenReturn(List.of());
		when(reportsRepository.getGrossProfit(any(), any()))
			.thenReturn(new GrossProfitTotals(new BigDecimal("200.00"), 1, 1));
		when(reportsRepository.getCustomerActivity(any(), any()))
			.thenReturn(new CustomerTotals(2, 1));
		when(reportsRepository.getOperatorActivity(any(), any()))
			.thenReturn(List.of(new OperatorTotals(UUID.fromString("9e3b2fb0-2da6-40df-a2a5-a6d196ce9841"), "Operations Staff", 1)));
	}

	@Test
	void buildsNairobiDayWeekAndMonthWindowsAndFillsMissingChartDays() {
		var reports = reportsService.getReports();

		assertThat(reports.dailySales()).hasSize(30);
		assertThat(reports.dailySales().get(27).salesValueKes())
			.isEqualByComparingTo("0.00");
		assertThat(reports.dailySales().get(28).salesValueKes())
			.isEqualByComparingTo("450.00");
		assertThat(reports.today().salesValueKes()).isEqualByComparingTo("1000.00");
		assertThat(reports.grossProfit().missingCostOrderCount()).isEqualTo(1);
		assertThat(reports.customerActivity().repeatCustomers()).isEqualTo(1);
		assertThat(reports.operatorActivity().get(0).operatorId())
			.isEqualTo(UUID.fromString("9e3b2fb0-2da6-40df-a2a5-a6d196ce9841"));

		verify(reportsRepository).getPeriodTotals(
			Instant.parse("2025-01-05T21:00:00Z"),
			Instant.parse("2025-01-06T21:00:00Z"));
		verify(reportsRepository).getPeriodTotals(
			Instant.parse("2025-01-04T21:00:00Z"),
			Instant.parse("2025-01-05T21:00:00Z"));
		verify(reportsRepository).getPeriodTotals(
			Instant.parse("2025-01-05T21:00:00Z"),
			Instant.parse("2025-01-12T21:00:00Z"));
		verify(reportsRepository).getPeriodTotals(
			Instant.parse("2024-12-29T21:00:00Z"),
			Instant.parse("2025-01-05T21:00:00Z"));
		verify(reportsRepository).getPeriodTotals(
			Instant.parse("2024-12-31T21:00:00Z"),
			Instant.parse("2025-01-31T21:00:00Z"));
		verify(reportsRepository).getPeriodTotals(
			Instant.parse("2024-11-30T21:00:00Z"),
			Instant.parse("2024-12-31T21:00:00Z"));
	}
}
