package com.slayedbysharline.backend.auth.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.Duration;

import org.junit.jupiter.api.Test;

class AuthCookieServiceTest {

	@Test
	void createsHttpOnlyCookieWithProductionSecureFlagAndLifetime() {
		AuthCookieService cookieService = new AuthCookieService(true, "Lax");

		String cookie = cookieService
			.createAuthCookie("signed-token", Duration.ofMinutes(30))
			.toString();

		assertThat(cookie)
			.contains("SBS-AUTH=signed-token")
			.contains("Path=/api")
			.contains("Max-Age=1800")
			.contains("HttpOnly")
			.contains("Secure")
			.contains("SameSite=Lax");
	}

	@Test
	void rejectsSameSiteNoneWithoutSecureCookies() {
		assertThrows(
			IllegalArgumentException.class,
			() -> new AuthCookieService(false, "None"));
	}

	@Test
	void createsAndClearsCrossSiteRefreshCookieWithMatchingSecurityAttributes() {
		AuthCookieService cookieService = new AuthCookieService(true, "None");

		String issued = cookieService.createRefreshCookie("opaque-refresh", Duration.ofHours(12)).toString();
		String cleared = cookieService.clearRefreshCookie().toString();

		assertThat(issued).contains("SBS-REFRESH=opaque-refresh", "Path=/api/auth", "HttpOnly", "Secure", "SameSite=None", "Max-Age=43200");
		assertThat(cleared).contains("SBS-REFRESH=", "Path=/api/auth", "HttpOnly", "Secure", "SameSite=None", "Max-Age=0");
	}
}
