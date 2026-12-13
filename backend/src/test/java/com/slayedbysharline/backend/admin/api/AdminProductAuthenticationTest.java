package com.slayedbysharline.backend.admin.api;

import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.slayedbysharline.backend.admin.service.AdminProductService;
import com.slayedbysharline.backend.config.SecurityConfiguration;

@WebMvcTest(value = AdminProductController.class, properties = "app.cors.allowed-origins=https://slayed-by-sharline.vercel.app")
@Import(SecurityConfiguration.class)
class AdminProductAuthenticationTest {
	@Autowired private MockMvc mockMvc;
	@MockitoBean private AdminProductService products;
	@MockitoBean private JwtDecoder jwtDecoder;

	@Test
	void unauthenticatedBulkVariantRequestIsRejectedBeforeProductServiceRuns() throws Exception {
		mockMvc.perform(put("/api/admin/products/{id}/variants/bulk", UUID.randomUUID())
				.with(csrf())
				.contentType("application/json")
				.content("{\"variants\":[]}"))
			.andExpect(status().isUnauthorized());

		verify(products, never()).updateVariantsInBulk(org.mockito.ArgumentMatchers.any(),
			org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any());
	}

	@Test
	void authenticatedAdminRequestAcceptsOnlyConfiguredCrossOriginWithCredentials() throws Exception {
		mockMvc.perform(get("/api/admin/products")
				.header("Origin", "https://slayed-by-sharline.vercel.app")
				.with(jwt().authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_ADMIN"))))
			.andExpect(status().isOk())
			.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.header()
				.string("Access-Control-Allow-Origin", "https://slayed-by-sharline.vercel.app"))
			.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.header()
				.string("Access-Control-Allow-Credentials", "true"));
	}
}
