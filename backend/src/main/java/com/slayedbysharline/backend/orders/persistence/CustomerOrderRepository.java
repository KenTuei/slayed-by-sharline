package com.slayedbysharline.backend.orders.persistence;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.slayedbysharline.backend.orders.domain.CustomerOrder;

public interface CustomerOrderRepository extends JpaRepository<CustomerOrder, UUID> {

	List<CustomerOrder> findAllByCustomer_IdOrderByCreatedAtDesc(UUID customerId);

	Optional<CustomerOrder> findByOrderReferenceAndCustomer_Id(String orderReference, UUID customerId);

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
