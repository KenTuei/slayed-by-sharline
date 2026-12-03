package com.slayedbysharline.backend.cart.api;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.slayedbysharline.backend.cart.service.CustomerCartService;
import com.slayedbysharline.backend.config.SecurityConfiguration;

@WebMvcTest(CustomerCartController.class)
@Import(SecurityConfiguration.class)
class CustomerCartControllerTest {

	@Autowired
	private MockMvc mockMvc;

	@MockitoBean
	private CustomerCartService cartService;

	@MockitoBean
	private JwtDecoder jwtDecoder;

	@Test
	void guestCanRequestServerPricedPreviewWithCsrfProtection() throws Exception {
		when(cartService.preview(any(CartPreviewRequest.class)))
			.thenReturn(new CartResponse(List.of(), BigDecimal.ZERO, false));

		mockMvc.perform(post("/api/cart/preview")
				.with(csrf())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"items\":[]}"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.itemSubtotalKes").value(0))
			.andExpect(jsonPath("$.canCheckout").value(false));

		verify(cartService).preview(any(CartPreviewRequest.class));
	}

	@Test
	void customerCartRequiresCustomerRole() throws Exception {
		mockMvc.perform(get("/api/cart"))
			.andExpect(status().isUnauthorized());
	}

	@Test
	void authenticatedCustomerReadsTheirOwnCart() throws Exception {
		UUID customerId = UUID.randomUUID();
		when(cartService.getCart(customerId))
			.thenReturn(new CartResponse(List.of(), BigDecimal.ZERO, false));

		mockMvc.perform(get("/api/cart")
				.with(jwt()
					.jwt(token -> token
						.subject(customerId.toString())
						.claim("roles", List.of("CUSTOMER")))
					.authorities(new SimpleGrantedAuthority("ROLE_CUSTOMER"))))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.items").isEmpty());

		verify(cartService).getCart(customerId);
	}
}
