package com.slayedbysharline.backend.admin.api;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.slayedbysharline.backend.admin.service.AdminStaffService;

@RestController
@RequestMapping("/api/admin/staff")
public class AdminStaffController {

	private final AdminStaffService adminStaffService;

	public AdminStaffController(AdminStaffService adminStaffService) {
		this.adminStaffService = adminStaffService;
	}

	@GetMapping
	public List<AdminStaffResponse> listStaff() {
		return adminStaffService.listStaff();
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public AdminStaffResponse createStaff(@Valid @RequestBody AdminStaffRequest request) {
		return adminStaffService.createStaff(request);
	}
}
