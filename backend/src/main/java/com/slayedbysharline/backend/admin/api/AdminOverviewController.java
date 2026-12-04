package com.slayedbysharline.backend.admin.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.slayedbysharline.backend.admin.service.AdminOverviewService;

@RestController
@RequestMapping("/api/admin/overview")
public class AdminOverviewController {

	private final AdminOverviewService adminOverviewService;

	public AdminOverviewController(AdminOverviewService adminOverviewService) {
		this.adminOverviewService = adminOverviewService;
	}

	@GetMapping
	public AdminOverviewResponse getOverview() {
		return adminOverviewService.getOverview();
	}
}
