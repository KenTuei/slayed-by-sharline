package com.slayedbysharline.backend.admin.api;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.slayedbysharline.backend.admin.service.AdminPersonalOrderService;

@RestController
@RequestMapping("/api/admin/personal-orders")
public class AdminPersonalOrderController {

	private final AdminPersonalOrderService adminPersonalOrderService;

	public AdminPersonalOrderController(AdminPersonalOrderService adminPersonalOrderService) {
		this.adminPersonalOrderService = adminPersonalOrderService;
	}

	@GetMapping
	public List<AdminPersonalOrderResponse> listRequests() {
		return adminPersonalOrderService.listRequests();
	}

	@PostMapping("/{requestId}/reviewed")
	@ResponseStatus(HttpStatus.OK)
	public AdminPersonalOrderResponse markReviewed(@PathVariable UUID requestId) {
		return adminPersonalOrderService.markReviewed(requestId);
	}
}
