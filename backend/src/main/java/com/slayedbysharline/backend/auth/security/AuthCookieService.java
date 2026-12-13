package com.slayedbysharline.backend.auth.security;

import java.time.Duration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

@Component
public class AuthCookieService {

	private final boolean secure;
	private final String sameSite;

	public AuthCookieService(
			@Value("${app.auth.cookie.secure:false}") boolean secure,
			@Value("${app.auth.cookie.same-site:Lax}") String sameSite) {
		if (!sameSite.equalsIgnoreCase("Lax")
				&& !sameSite.equalsIgnoreCase("Strict")
				&& !sameSite.equalsIgnoreCase("None")) {
			throw new IllegalArgumentException("AUTH_COOKIE_SAME_SITE must be Lax, Strict, or None.");
		}
		if (sameSite.equalsIgnoreCase("None") && !secure) {
			throw new IllegalArgumentException("Secure cookies are required when AUTH_COOKIE_SAME_SITE is None.");
		}
		this.secure = secure;
		this.sameSite = sameSite.equalsIgnoreCase("Strict")
			? "Strict"
			: sameSite.equalsIgnoreCase("None") ? "None" : "Lax";
	}

	public ResponseCookie createAuthCookie(String token, Duration lifetime) {
		return ResponseCookie.from(CookieBearerTokenResolver.AUTH_COOKIE_NAME, token)
			.httpOnly(true)
			.secure(secure)
			.sameSite(sameSite)
			.path("/api")
			.maxAge(lifetime)
			.build();
	}

	public ResponseCookie clearAuthCookie() {
		return ResponseCookie.from(CookieBearerTokenResolver.AUTH_COOKIE_NAME, "")
			.httpOnly(true)
			.secure(secure)
			.sameSite(sameSite)
			.path("/api")
			.maxAge(Duration.ZERO)
			.build();
	}

	public ResponseCookie createRefreshCookie(String token, Duration lifetime) {
		return ResponseCookie.from("SBS-REFRESH", token)
			.httpOnly(true)
			.secure(secure)
			.sameSite(sameSite)
			.path("/api/auth")
			.maxAge(lifetime)
			.build();
	}

	public ResponseCookie clearRefreshCookie() {
		return ResponseCookie.from("SBS-REFRESH", "")
			.httpOnly(true)
			.secure(secure)
			.sameSite(sameSite)
			.path("/api/auth")
			.maxAge(Duration.ZERO)
			.build();
	}

	public boolean isSecure() {
		return secure;
	}

	public String getSameSite() {
		return sameSite;
	}
}
