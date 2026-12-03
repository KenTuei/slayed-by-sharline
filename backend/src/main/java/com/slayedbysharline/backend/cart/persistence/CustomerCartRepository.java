package com.slayedbysharline.backend.cart.persistence;

import java.util.Optional;
import java.util.UUID;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.slayedbysharline.backend.cart.domain.CustomerCart;

public interface CustomerCartRepository extends JpaRepository<CustomerCart, UUID> {

	Optional<CustomerCart> findByCustomer_Id(UUID customerId);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select cart from CustomerCart cart where cart.customer.id = :customerId")
	Optional<CustomerCart> findByCustomerIdForUpdate(@Param("customerId") UUID customerId);
}
