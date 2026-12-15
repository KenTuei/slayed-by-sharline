package com.slayedbysharline.backend.orders.api;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.slayedbysharline.backend.admin.api.AdminOrderController;
import com.slayedbysharline.backend.config.SecurityConfiguration;
import com.slayedbysharline.backend.orders.service.OperationsOrderService;
import com.slayedbysharline.backend.orders.service.OrderPaymentService;

@WebMvcTest(value = { OperationsOrderController.class, AdminOrderController.class },
	properties = "app.cors.allowed-origins=https://slayed-by-sharline.vercel.app")
@Import(SecurityConfiguration.class)
class OrderDeliveryFeeAuthorizationTest {
	@Autowired private MockMvc mockMvc;
	@MockitoBean private OperationsOrderService operationsOrderService;
	@MockitoBean private OrderPaymentService orderPaymentService;
	@MockitoBean private JwtDecoder jwtDecoder;

	@Test
	void operationsRoleCannotSetDeliveryFeeThroughOperationsOrAdminRoutes() throws Exception {
		var operations = jwt().authorities(new SimpleGrantedAuthority("ROLE_OPERATIONS"));
		String request = "{\"deliveryFeeKes\":125.00}";

		mockMvc.perform(put("/api/operations/orders/{reference}/delivery-fee", "SBS-TEST-1")
				.with(operations).with(csrf()).contentType("application/json").content(request))
			.andExpect(status().isNotFound());

		mockMvc.perform(put("/api/admin/orders/{reference}/delivery-fee", "SBS-TEST-1")
				.with(jwt().authorities(new SimpleGrantedAuthority("ROLE_OPERATIONS")))
				.with(csrf()).contentType("application/json").content(request))
			.andExpect(status().isForbidden());

		verify(operationsOrderService, never()).setDeliveryFee(any(), any());
	}

	@Test
	void adminCanSetDeliveryFeeThroughAdminRoute() throws Exception {
		when(operationsOrderService.setDeliveryFee("SBS-TEST-2", new BigDecimal("125.00")))
			.thenReturn(null);

		mockMvc.perform(put("/api/admin/orders/{reference}/delivery-fee", "SBS-TEST-2")
				.with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN")))
				.with(csrf()).contentType("application/json")
				.content("{\"deliveryFeeKes\":125.00}"))
			.andExpect(status().isOk());

		verify(operationsOrderService).setDeliveryFee("SBS-TEST-2", new BigDecimal("125.00"));
	}
}
