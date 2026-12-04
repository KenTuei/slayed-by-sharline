package com.slayedbysharline.backend.orders.persistence;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.slayedbysharline.backend.orders.domain.CustomerOrder;
import com.slayedbysharline.backend.orders.domain.CustomerOrderStatus;

public interface CustomerOrderRepository extends JpaRepository<CustomerOrder, UUID> {

	long countByStatus(CustomerOrderStatus status);

	@EntityGraph(attributePaths = "items")
	List<CustomerOrder> findAllByOrderByCreatedAtDesc();

	List<CustomerOrder> findAllByCustomer_IdOrderByCreatedAtDesc(UUID customerId);

	Optional<CustomerOrder> findByOrderReferenceAndCustomer_Id(String orderReference, UUID customerId);

	Optional<CustomerOrder> findByOrderReference(String orderReference);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select customerOrder from CustomerOrder customerOrder where customerOrder.orderReference = :reference")
	Optional<CustomerOrder> findByOrderReferenceForUpdate(
			@Param("reference") String reference);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("""
		select customerOrder
		from CustomerOrder customerOrder
		where customerOrder.orderReference = :reference
			and customerOrder.customer.id = :customerId
		""")
	Optional<CustomerOrder> findByReferenceAndCustomerIdForUpdate(
			@Param("reference") String reference,
			@Param("customerId") UUID customerId);
}
