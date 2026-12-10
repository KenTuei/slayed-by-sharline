package com.slayedbysharline.backend.customer.persistence;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import com.slayedbysharline.backend.customer.domain.CustomerAddress;

public interface CustomerAddressRepository extends JpaRepository<CustomerAddress, UUID> {
	List<CustomerAddress> findAllByCustomer_IdOrderByIsDefaultDescCreatedAtAsc(UUID customerId);
	Optional<CustomerAddress> findByIdAndCustomer_Id(UUID id, UUID customerId);
	long countByCustomer_Id(UUID customerId);
}
