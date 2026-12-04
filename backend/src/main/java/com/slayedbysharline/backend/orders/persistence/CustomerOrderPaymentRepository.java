package com.slayedbysharline.backend.orders.persistence;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.slayedbysharline.backend.orders.domain.CustomerOrderPayment;
import com.slayedbysharline.backend.orders.domain.OrderPaymentMethod;

public interface CustomerOrderPaymentRepository
		extends JpaRepository<CustomerOrderPayment, UUID> {

	List<CustomerOrderPayment> findAllByOrder_IdOrderByConfirmedAtDesc(UUID orderId);

	Optional<CustomerOrderPayment> findByOrder_IdAndIdempotencyKey(
			UUID orderId,
			UUID idempotencyKey);

	@Query("select sum(payment.amountKes) from CustomerOrderPayment payment "
		+ "where payment.order.id = :orderId")
	BigDecimal sumAmountKesByOrderId(@Param("orderId") UUID orderId);

	boolean existsByMethodAndTransactionReferenceIgnoreCase(
			OrderPaymentMethod method,
			String transactionReference);
}
