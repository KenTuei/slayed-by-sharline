package com.slayedbysharline.backend.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

class SecurityConfigurationTest {
	private final SecurityConfiguration configuration = new SecurityConfiguration();

	@Test
	void productionStorefrontOriginGetsCredentialedCorsWithoutWildcard() {
		var cors = configuration.corsConfigurationSource("https://slayed-by-sharline.vercel.app")
			.getCorsConfiguration(new org.springframework.mock.web.MockHttpServletRequest("GET", "/api/admin/products"));
		assertThat(cors.getAllowedOrigins()).containsExactly("https://slayed-by-sharline.vercel.app");
		assertThat(cors.getAllowCredentials()).isTrue();
		assertThat(cors.getAllowedOrigins()).doesNotContain("*");
	}

	@Test
	void rejectsWildcardOriginWhenCredentialsAreEnabled() {
		assertThrows(IllegalStateException.class, () -> configuration.corsConfigurationSource("*"));
	}
}
