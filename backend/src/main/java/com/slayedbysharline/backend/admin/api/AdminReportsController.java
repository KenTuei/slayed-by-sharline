package com.slayedbysharline.backend.admin.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.slayedbysharline.backend.admin.service.AdminReportsService;

@RestController
@RequestMapping("/api/admin/reports")
public class AdminReportsController {

	private final AdminReportsService reportsService;

	public AdminReportsController(AdminReportsService reportsService) {
		this.reportsService = reportsService;
	}

	@GetMapping
	public AdminReportsResponse getReports() {
		return reportsService.getReports();
	}
}
