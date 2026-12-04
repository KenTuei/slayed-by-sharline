package com.slayedbysharline.backend.admin.api;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.slayedbysharline.backend.admin.service.AdminCustomerService;

@RestController
@RequestMapping("/api/admin/customers")
public class AdminCustomerController {

	private final AdminCustomerService adminCustomerService;

	public AdminCustomerController(AdminCustomerService adminCustomerService) {
		this.adminCustomerService = adminCustomerService;
	}

	@GetMapping
	public List<AdminCustomerResponse> listCustomers() {
		return adminCustomerService.listCustomers();
	}
}
