package com.slayedbysharline.backend.config;

import java.util.Arrays;
import java.util.List;

import jakarta.servlet.DispatcherType;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import com.slayedbysharline.backend.auth.security.CookieBearerTokenResolver;

@Configuration
public class SecurityConfiguration {

	@Bean
	CorsConfigurationSource corsConfigurationSource(
			@Value("${app.cors.allowed-origins:}") String allowedOrigins) {
		CorsConfiguration configuration = new CorsConfiguration();
		configuration.setAllowedOrigins(Arrays.stream(allowedOrigins.split(","))
			.map(String::trim)
			.filter(origin -> !origin.isEmpty())
			.toList());
		if (configuration.getAllowedOrigins().contains("*")) {
			throw new IllegalStateException("Credentialed CORS requires explicit allowed origins; wildcard origins are not permitted.");
		}
		configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
		configuration.setAllowedHeaders(List.of("Content-Type", "X-XSRF-TOKEN"));
		configuration.setExposedHeaders(List.of("X-SBS-SESSION-EXPIRES-AT", "X-SBS-SESSION-IDLE-EXPIRES-AT"));
		configuration.setAllowCredentials(true);
		configuration.setMaxAge(3600L);

		UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
		source.registerCorsConfiguration("/api/**", configuration);
		return source;
	}

	@Bean
	CsrfTokenRepository csrfTokenRepository(
			@Value("${app.auth.cookie.secure:false}") boolean secureCookies,
			@Value("${app.auth.cookie.same-site:Lax}") String sameSite) {
		CookieCsrfTokenRepository repository = CookieCsrfTokenRepository.withHttpOnlyFalse();
		repository.setHeaderName("X-XSRF-TOKEN");
		repository.setCookieCustomizer(cookie -> cookie.path("/")
			.secure(secureCookies)
			.sameSite(sameSite));
		return repository;
	}

	@Bean
	SecurityFilterChain apiSecurityFilterChain(
			HttpSecurity http,
			CorsConfigurationSource corsConfigurationSource,
			CsrfTokenRepository csrfTokenRepository) throws Exception {

		JwtGrantedAuthoritiesConverter authoritiesConverter = new JwtGrantedAuthoritiesConverter();
		authoritiesConverter.setAuthoritiesClaimName("roles");
		authoritiesConverter.setAuthorityPrefix("ROLE_");
		JwtAuthenticationConverter jwtAuthenticationConverter = new JwtAuthenticationConverter();
		jwtAuthenticationConverter.setJwtGrantedAuthoritiesConverter(authoritiesConverter);
		Converter<Jwt, ? extends AbstractAuthenticationToken> converter = jwtAuthenticationConverter;

		return http
			.cors(cors -> cors.configurationSource(corsConfigurationSource))
			.sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
			.authorizeHttpRequests(authorize -> authorize
				.dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
				.requestMatchers(HttpMethod.GET, "/api/auth/csrf").permitAll()
				.requestMatchers(HttpMethod.POST, "/api/auth/register", "/api/auth/login", "/api/auth/google", "/api/auth/email-verification/confirm", "/api/auth/session/renew").permitAll()
				.requestMatchers(HttpMethod.POST, "/api/auth/google/link", "/api/auth/phone").hasRole("CUSTOMER")
				.requestMatchers(HttpMethod.POST, "/api/auth/email-verification/request").hasRole("CUSTOMER")
				.requestMatchers(HttpMethod.POST, "/api/auth/logout").permitAll()
				.requestMatchers(HttpMethod.GET, "/api/auth/me").authenticated()
				.requestMatchers(HttpMethod.GET, "/api/uploads/**").permitAll()
				.requestMatchers(HttpMethod.POST, "/api/auth/change-password").authenticated()
				.requestMatchers("/api/admin", "/api/admin/**").hasRole("ADMIN")
				.requestMatchers("/api/operations", "/api/operations/**").hasAnyRole("ADMIN", "OPERATIONS")
				.requestMatchers("/api/customer", "/api/customer/**").hasRole("CUSTOMER")
				.requestMatchers(HttpMethod.POST, "/api/personal-orders").permitAll()
				.requestMatchers(HttpMethod.POST, "/api/cart/preview").permitAll()
				.requestMatchers("/api/cart/**", "/api/orders/**").hasRole("CUSTOMER")
				.requestMatchers(
					HttpMethod.GET,
					"/api/categories",
					"/api/products",
					"/api/products/**",
					"/api/curated-combinations").permitAll()
				.requestMatchers(HttpMethod.GET, "/actuator/health", "/actuator/health/**").permitAll()
				.anyRequest().denyAll())
			.oauth2ResourceServer(resourceServer -> resourceServer
				.bearerTokenResolver(new CookieBearerTokenResolver())
				.jwt(jwt -> jwt.jwtAuthenticationConverter(converter)))
			.csrf(csrf -> csrf
				.csrfTokenRepository(csrfTokenRepository)
				.csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler()))
			.build();
	}
}
