package com.slayedbysharline.backend.admin.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.domain.UserRole;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;

class AdminCustomerServiceTest {

	private UserAccountRepository userAccountRepository;
	private AdminCustomerService adminCustomerService;

	@BeforeEach
	void setUp() {
		userAccountRepository = mock(UserAccountRepository.class);
		adminCustomerService = new AdminCustomerService(userAccountRepository);
	}

	@Test
	void returnsOnlySafeCustomerDetailsFromTheCustomerRoleQuery() {
		UserAccount account = new UserAccount(
			"Customer Name",
			"customer@example.test",
			"password-hash",
			UserRole.CUSTOMER);
		when(userAccountRepository.findAllByRolesContainingOrderByCreatedAtDesc(UserRole.CUSTOMER))
			.thenReturn(List.of(account));

		var customers = adminCustomerService.listCustomers();

		assertThat(customers).singleElement().satisfies(customer -> {
			assertThat(customer.fullName()).isEqualTo("Customer Name");
			assertThat(customer.email()).isEqualTo("customer@example.test");
		});
	}
}
