package com.slayedbysharline.backend.admin.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.slayedbysharline.backend.admin.api.AdminCustomerResponse;
import com.slayedbysharline.backend.auth.domain.UserRole;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;

@Service
public class AdminCustomerService {

	private final UserAccountRepository userAccountRepository;

	public AdminCustomerService(UserAccountRepository userAccountRepository) {
		this.userAccountRepository = userAccountRepository;
	}

	@Transactional(readOnly = true)
	public List<AdminCustomerResponse> listCustomers() {
		return userAccountRepository.findAllByRolesContainingOrderByCreatedAtDesc(UserRole.CUSTOMER)
			.stream()
			.map(account -> new AdminCustomerResponse(
				account.getId(),
				account.getFullName(),
				account.getEmail(),
				account.isEnabled(),
				account.getCreatedAt()))
			.toList();
	}
}
