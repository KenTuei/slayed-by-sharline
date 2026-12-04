package com.slayedbysharline.backend.orders.service;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;
import com.slayedbysharline.backend.orders.api.ManualPaymentRecordResponse;
import com.slayedbysharline.backend.orders.api.OrderPaymentSummaryResponse;
import com.slayedbysharline.backend.orders.api.RecordManualPaymentRequest;
import com.slayedbysharline.backend.orders.domain.CustomerOrder;
import com.slayedbysharline.backend.orders.domain.CustomerOrderPayment;
import com.slayedbysharline.backend.orders.domain.CustomerOrderPaymentAudit;
import com.slayedbysharline.backend.orders.domain.CustomerOrderStatus;
import com.slayedbysharline.backend.orders.domain.OrderPaymentMethod;
import com.slayedbysharline.backend.orders.persistence.CustomerOrderPaymentAuditRepository;
import com.slayedbysharline.backend.orders.persistence.CustomerOrderPaymentRepository;
import com.slayedbysharline.backend.orders.persistence.CustomerOrderRepository;

@Service
public class OrderPaymentService {

	private final CustomerOrderRepository orderRepository;
	private final CustomerOrderPaymentRepository paymentRepository;
	private final CustomerOrderPaymentAuditRepository paymentAuditRepository;
	private final UserAccountRepository userAccountRepository;

	public OrderPaymentService(
			CustomerOrderRepository orderRepository,
			CustomerOrderPaymentRepository paymentRepository,
			CustomerOrderPaymentAuditRepository paymentAuditRepository,
			UserAccountRepository userAccountRepository) {
		this.orderRepository = orderRepository;
		this.paymentRepository = paymentRepository;
		this.paymentAuditRepository = paymentAuditRepository;
		this.userAccountRepository = userAccountRepository;
	}

	@Transactional(readOnly = true)
	public OrderPaymentSummaryResponse getPaymentSummary(String orderReference) {
		CustomerOrder order = orderRepository.findByOrderReference(orderReference)
			.orElseThrow(() -> new ResponseStatusException(
				HttpStatus.NOT_FOUND,
				"Order not found"));
		return toSummary(order);
	}

	@Transactional
	public OrderPaymentSummaryResponse recordManualPayment(
			String orderReference,
			UUID actorId,
			RecordManualPaymentRequest request) {
		CustomerOrder order = orderRepository.findByOrderReferenceForUpdate(orderReference)
			.orElseThrow(() -> new ResponseStatusException(
				HttpStatus.NOT_FOUND,
				"Order not found"));

		String transactionReference = normalizeReference(request.transactionReference());
		var existing = paymentRepository.findByOrder_IdAndIdempotencyKey(
			order.getId(),
			request.idempotencyKey());
		if (existing.isPresent()) {
			CustomerOrderPayment payment = existing.get();
			if (payment.getMethod() != request.method()
					|| payment.getAmountKes().compareTo(request.amountKes()) != 0
					|| !equalsNullable(payment.getTransactionReference(), transactionReference)) {
				throw new ResponseStatusException(
					HttpStatus.CONFLICT,
					"This payment request key has already been used with different details.");
			}
			return toSummary(order);
		}

		if (order.getStatus() == CustomerOrderStatus.CANCELLED) {
			throw new ResponseStatusException(
				HttpStatus.CONFLICT,
				"Payments cannot be recorded against a cancelled order.");
		}
		if (order.getStatus() == CustomerOrderStatus.PENDING_CONFIRMATION
				|| order.getOrderTotalKes() == null) {
			throw new ResponseStatusException(
				HttpStatus.CONFLICT,
				"Confirm the order and set its final total before recording a payment.");
		}
		if (request.method() == OrderPaymentMethod.CASH_ON_DELIVERY
				&& order.getStatus() != CustomerOrderStatus.DELIVERED) {
			throw new ResponseStatusException(
				HttpStatus.CONFLICT,
				"Cash on delivery can only be recorded after the order is delivered.");
		}

		UserAccount actor = userAccountRepository.findById(actorId)
			.orElseThrow(() -> new ResponseStatusException(
				HttpStatus.UNAUTHORIZED,
				"The signed-in staff account could not be found."));

		BigDecimal collectedKes = paymentTotal(order.getId());
		BigDecimal outstandingKes = order.getOrderTotalKes().subtract(collectedKes);
		if (request.amountKes().compareTo(outstandingKes) > 0) {
			throw new ResponseStatusException(
				HttpStatus.CONFLICT,
				"The recorded amount cannot exceed the remaining order balance.");
		}
		if (transactionReference != null
				&& paymentRepository.existsByMethodAndTransactionReferenceIgnoreCase(
					request.method(),
					transactionReference)) {
			throw new ResponseStatusException(
				HttpStatus.CONFLICT,
				"This transaction reference has already been recorded.");
		}

		CustomerOrderPayment payment = new CustomerOrderPayment(
			order,
			request.method(),
			request.amountKes(),
			transactionReference,
			request.idempotencyKey(),
			actor);
		paymentRepository.saveAndFlush(payment);
		paymentAuditRepository.saveAndFlush(new CustomerOrderPaymentAudit(payment, actor));
		return toSummary(order);
	}

	private OrderPaymentSummaryResponse toSummary(CustomerOrder order) {
		BigDecimal totalKes = order.getOrderTotalKes() == null
			? BigDecimal.ZERO
			: order.getOrderTotalKes();
		BigDecimal collectedKes = paymentTotal(order.getId());
		List<ManualPaymentRecordResponse> payments =
			paymentRepository.findAllByOrder_IdOrderByConfirmedAtDesc(order.getId())
				.stream()
				.map(payment -> new ManualPaymentRecordResponse(
					payment.getId(),
					payment.getMethod(),
					payment.getAmountKes(),
					payment.getTransactionReference(),
					payment.getRecordedBy().getFullName(),
					payment.getConfirmedAt()))
				.toList();
		return new OrderPaymentSummaryResponse(
			order.getOrderReference(),
			order.getOrderTotalKes(),
			collectedKes,
			order.getOrderTotalKes() == null
				? null
				: totalKes.subtract(collectedKes).max(BigDecimal.ZERO),
			payments);
	}

	private BigDecimal paymentTotal(UUID orderId) {
		BigDecimal total = paymentRepository.sumAmountKesByOrderId(orderId);
		return total == null ? BigDecimal.ZERO : total;
	}

	private String normalizeReference(String reference) {
		if (reference == null || reference.isBlank()) {
			return null;
		}
		return reference.trim();
	}

	private boolean equalsNullable(String left, String right) {
		return left == null ? right == null : left.equalsIgnoreCase(right);
	}
}
