package com.slayedbysharline.backend.auth.security;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;

import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;

public class CookieBearerTokenResolver implements BearerTokenResolver {

	public static final String AUTH_COOKIE_NAME = "SBS-AUTH";

	@Override
	public String resolve(HttpServletRequest request) {
		String path = request.getRequestURI();
		if ("/api/auth/csrf".equals(path)
				|| "/api/auth/login".equals(path)
				|| "/api/auth/register".equals(path)
				|| "/api/auth/google".equals(path)
				|| "/api/auth/email-verification/confirm".equals(path)
				|| "/api/auth/session/renew".equals(path)
				|| "/api/auth/logout".equals(path)) {
			// Expired access cookies must not prevent public sign-in/CSRF/logout or
			// the refresh endpoint from validating its separate opaque cookie.
			return null;
		}
		Cookie[] cookies = request.getCookies();
		if (cookies == null) {
			return null;
		}

		String token = null;
		boolean found = false;
		for (Cookie cookie : cookies) {
			if (AUTH_COOKIE_NAME.equals(cookie.getName())) {
				if (found) {
					throw new OAuth2AuthenticationException(
						new OAuth2Error("invalid_token", "Multiple authentication cookies were provided.", null));
				}
				found = true;
				if (!cookie.getValue().isBlank()) {
					token = cookie.getValue();
				}
			}
		}
		return token;
	}
}
