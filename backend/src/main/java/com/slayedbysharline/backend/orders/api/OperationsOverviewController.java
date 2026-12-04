package com.slayedbysharline.backend.orders.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.slayedbysharline.backend.orders.service.OperationsOverviewService;

@RestController
@RequestMapping("/api/operations/overview")
public class OperationsOverviewController {

	private final OperationsOverviewService operationsOverviewService;

	public OperationsOverviewController(OperationsOverviewService operationsOverviewService) {
		this.operationsOverviewService = operationsOverviewService;
	}

	@GetMapping
	public OperationsOverviewResponse getOverview() {
		return operationsOverviewService.getOverview();
	}
}
