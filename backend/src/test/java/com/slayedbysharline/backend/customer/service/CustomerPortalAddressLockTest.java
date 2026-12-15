package com.slayedbysharline.backend.customer.service;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductRepository;
import com.slayedbysharline.backend.customer.api.CustomerPortalDtos.AddressRequest;
import com.slayedbysharline.backend.customer.domain.CustomerAddress;
import com.slayedbysharline.backend.customer.persistence.CustomerAddressRepository;
import com.slayedbysharline.backend.customer.persistence.CustomerProductReviewRepository;
import com.slayedbysharline.backend.customer.persistence.CustomerWishlistRepository;
import com.slayedbysharline.backend.orders.persistence.CustomerOrderRepository;

class CustomerPortalAddressLockTest {
	@Test
	void creatingAddressLocksCustomerBeforeCheckingAddressLimitAndDefaults() {
		var users = mock(UserAccountRepository.class);
		var addresses = mock(CustomerAddressRepository.class);
		var customerId = UUID.randomUUID();
		var customer = mock(UserAccount.class);
		when(users.findByIdForUpdate(customerId)).thenReturn(java.util.Optional.of(customer));
		when(addresses.countByCustomer_Id(customerId)).thenReturn(0L);
		when(addresses.findAllByCustomer_IdOrderByIsDefaultDescCreatedAtAsc(customerId))
			.thenReturn(List.of());
		when(addresses.save(any(CustomerAddress.class)))
			.thenAnswer(invocation -> invocation.getArgument(0));
		var service = new CustomerPortalService(users, mock(ProductRepository.class),
			mock(CustomerWishlistRepository.class), addresses, mock(CustomerOrderRepository.class),
			mock(CustomerProductReviewRepository.class));
		var request = new AddressRequest("Home", "0712345678", "Road", "Area", "Landmark", true);

		service.createAddress(customerId, request);

		var ordered = inOrder(users, addresses);
		ordered.verify(users).findByIdForUpdate(customerId);
		ordered.verify(addresses).countByCustomer_Id(customerId);
		ordered.verify(addresses).findAllByCustomer_IdOrderByIsDefaultDescCreatedAtAsc(customerId);
	}
}
