package com.slayedbysharline.backend.admin.persistence;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.sql.Timestamp;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class AdminReportsRepository {

	private final NamedParameterJdbcTemplate jdbc;

	public AdminReportsRepository(NamedParameterJdbcTemplate jdbc) {
		this.jdbc = jdbc;
	}

	public PeriodTotals getPeriodTotals(Instant from, Instant to) {
		MapSqlParameterSource parameters = dateRange(from, to);
		PeriodTotals sales = jdbc.queryForObject("""
			WITH delivered_orders AS (
				SELECT customer_order.id, customer_order.order_total_kes,
					COALESCE(SUM(payment.amount_kes), 0) AS collected_kes
				FROM customer_orders customer_order
				LEFT JOIN customer_order_payments payment ON payment.order_id = customer_order.id
				WHERE customer_order.status = 'DELIVERED'
					AND customer_order.delivered_at >= :from
					AND customer_order.delivered_at < :to
				GROUP BY customer_order.id
			)
			SELECT COUNT(*) AS order_count,
				COALESCE(SUM(order_total_kes) FILTER (WHERE collected_kes >= order_total_kes), 0) AS sales_value_kes
			FROM delivered_orders
			""", parameters, (result, row) -> new PeriodTotals(
				result.getLong("order_count"),
				result.getBigDecimal("sales_value_kes"),
				BigDecimal.ZERO));
		BigDecimal collections = jdbc.queryForObject("""
			SELECT COALESCE(SUM(amount_kes), 0)
			FROM customer_order_payments
			WHERE confirmed_at >= :from
				AND confirmed_at < :to
			""", parameters, BigDecimal.class);
		return new PeriodTotals(
			sales.deliveredOrderCount(),
			sales.salesValueKes(),
			collections);
	}

	public List<DailySalesTotals> getDailySales(Instant from, Instant to) {
		return jdbc.query("""
			WITH delivered_orders AS (
				SELECT customer_order.id, customer_order.delivered_at, customer_order.order_total_kes,
					COALESCE(SUM(payment.amount_kes), 0) AS collected_kes
				FROM customer_orders customer_order
				LEFT JOIN customer_order_payments payment ON payment.order_id = customer_order.id
				WHERE customer_order.status = 'DELIVERED'
					AND customer_order.delivered_at >= :from
					AND customer_order.delivered_at < :to
				GROUP BY customer_order.id
			)
			SELECT (delivered_at AT TIME ZONE 'Africa/Nairobi')::date AS sales_date,
				COUNT(*) AS order_count,
				COALESCE(SUM(order_total_kes) FILTER (WHERE collected_kes >= order_total_kes), 0) AS sales_value_kes
			FROM delivered_orders
			GROUP BY sales_date
			ORDER BY sales_date
			""", dateRange(from, to), (result, row) -> new DailySalesTotals(
				result.getDate("sales_date").toLocalDate(),
				result.getLong("order_count"),
				result.getBigDecimal("sales_value_kes")));
	}

	public List<ProductTotals> getBestSellingProducts(Instant from, Instant to) {
		return jdbc.query("""
			WITH paid_orders AS (
				SELECT customer_order.id
				FROM customer_orders customer_order
				LEFT JOIN customer_order_payments payment ON payment.order_id = customer_order.id
				WHERE customer_order.status = 'DELIVERED'
					AND customer_order.delivered_at >= :from AND customer_order.delivered_at < :to
				GROUP BY customer_order.id, customer_order.order_total_kes
				HAVING COALESCE(SUM(payment.amount_kes), 0) >= customer_order.order_total_kes
			)
			SELECT item.product_name,
				SUM(item.quantity) AS quantity_sold,
				COALESCE(SUM(item.line_total_kes), 0) AS sales_value_kes
			FROM customer_order_items item
			JOIN customer_orders customer_order ON customer_order.id = item.order_id
			JOIN paid_orders ON paid_orders.id = customer_order.id
			GROUP BY item.product_name
			ORDER BY quantity_sold DESC, sales_value_kes DESC, item.product_name
			LIMIT 5
			""", dateRange(from, to), (result, row) -> new ProductTotals(
				result.getString("product_name"),
				result.getLong("quantity_sold"),
				result.getBigDecimal("sales_value_kes")));
	}

	public List<CategoryTotals> getBestSellingCategories(Instant from, Instant to) {
		return jdbc.query("""
			WITH paid_orders AS (
				SELECT customer_order.id
				FROM customer_orders customer_order
				LEFT JOIN customer_order_payments payment ON payment.order_id = customer_order.id
				WHERE customer_order.status = 'DELIVERED'
					AND customer_order.delivered_at >= :from AND customer_order.delivered_at < :to
				GROUP BY customer_order.id, customer_order.order_total_kes
				HAVING COALESCE(SUM(payment.amount_kes), 0) >= customer_order.order_total_kes
			)
			SELECT item.category_name_snapshot AS category_name,
				SUM(item.quantity) AS quantity_sold,
				COALESCE(SUM(item.line_total_kes), 0) AS sales_value_kes
			FROM customer_order_items item
			JOIN customer_orders customer_order ON customer_order.id = item.order_id
			JOIN paid_orders ON paid_orders.id = customer_order.id
			WHERE item.category_name_snapshot IS NOT NULL
			GROUP BY item.category_name_snapshot
			ORDER BY quantity_sold DESC, sales_value_kes DESC, category_name
			LIMIT 5
			""", dateRange(from, to), (result, row) -> new CategoryTotals(
				result.getString("category_name"),
				result.getLong("quantity_sold"),
				result.getBigDecimal("sales_value_kes")));
	}

	public GrossProfitTotals getGrossProfit(Instant from, Instant to) {
		return jdbc.queryForObject("""
			WITH paid_orders AS (
				SELECT customer_order.id
				FROM customer_orders customer_order
				LEFT JOIN customer_order_payments payment ON payment.order_id = customer_order.id
				WHERE customer_order.status = 'DELIVERED'
					AND customer_order.delivered_at >= :from AND customer_order.delivered_at < :to
				GROUP BY customer_order.id, customer_order.order_total_kes
				HAVING COALESCE(SUM(payment.amount_kes), 0) >= customer_order.order_total_kes
			), order_costs AS (
				SELECT customer_order.id,
					BOOL_AND(item.unit_cost_kes IS NOT NULL) AS fully_costed,
					SUM(item.line_total_kes - item.unit_cost_kes * item.quantity)
						FILTER (WHERE item.unit_cost_kes IS NOT NULL) AS gross_profit_kes
				FROM customer_orders customer_order
				JOIN customer_order_items item ON item.order_id = customer_order.id
				JOIN paid_orders ON paid_orders.id = customer_order.id
				GROUP BY customer_order.id
			)
			SELECT COALESCE(SUM(gross_profit_kes) FILTER (WHERE fully_costed), 0)
					AS gross_profit_kes,
				COUNT(*) FILTER (WHERE fully_costed) AS fully_costed_order_count,
				COUNT(*) FILTER (WHERE NOT fully_costed) AS missing_cost_order_count
			FROM order_costs
			""", dateRange(from, to), (result, row) -> new GrossProfitTotals(
				result.getBigDecimal("gross_profit_kes"),
				result.getLong("fully_costed_order_count"),
				result.getLong("missing_cost_order_count")));
	}

	public CustomerTotals getCustomerActivity(Instant from, Instant to) {
		return jdbc.queryForObject("""
			WITH customer_orders_delivered AS (
				SELECT customer_id, COUNT(*) AS delivered_order_count
				FROM customer_orders
				WHERE status = 'DELIVERED'
					AND delivered_at >= :from
					AND delivered_at < :to
				GROUP BY customer_id
			)
			SELECT COUNT(*) AS customer_count,
				COUNT(*) FILTER (WHERE delivered_order_count > 1) AS repeat_customer_count
			FROM customer_orders_delivered
			""", dateRange(from, to), (result, row) -> new CustomerTotals(
				result.getLong("customer_count"),
				result.getLong("repeat_customer_count")));
	}

	public List<OperatorTotals> getOperatorActivity(Instant from, Instant to) {
		return jdbc.query("""
			SELECT account.id AS operator_id, account.full_name AS operator_name,
				COUNT(*) AS delivered_order_count
			FROM customer_order_status_history history
			JOIN user_accounts account ON account.id = history.actor_user_id
			WHERE history.to_status = 'DELIVERED'
				AND history.changed_at >= :from
				AND history.changed_at < :to
			GROUP BY account.id, account.full_name
			ORDER BY delivered_order_count DESC, operator_name, operator_id
			LIMIT 5
			""", dateRange(from, to), (result, row) -> new OperatorTotals(
				result.getObject("operator_id", java.util.UUID.class),
				result.getString("operator_name"),
				result.getLong("delivered_order_count")));
	}

	private MapSqlParameterSource dateRange(Instant from, Instant to) {
		return new MapSqlParameterSource(Map.of(
			"from",
			Timestamp.from(from),
			"to",
			Timestamp.from(to)));
	}

	public record PeriodTotals(
			long deliveredOrderCount,
			BigDecimal salesValueKes,
			BigDecimal collectionsKes) {
	}

	public record DailySalesTotals(
			LocalDate date,
			long deliveredOrderCount,
			BigDecimal salesValueKes) {
	}

	public record ProductTotals(
			String productName,
			long quantitySold,
			BigDecimal salesValueKes) {
	}

	public record CategoryTotals(
			String categoryName,
			long quantitySold,
			BigDecimal salesValueKes) {
	}

	public record GrossProfitTotals(
			BigDecimal grossProfitKes,
			long fullyCostedOrderCount,
			long missingCostOrderCount) {
	}

	public record CustomerTotals(
			long customersWithDeliveredOrders,
			long repeatCustomers) {
	}

	public record OperatorTotals(
			java.util.UUID operatorId,
			String operatorName,
			long deliveredOrderCount) {
	}
}
