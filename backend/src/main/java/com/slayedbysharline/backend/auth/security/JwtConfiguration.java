package com.slayedbysharline.backend.auth.security;

import java.util.Base64;
import java.util.UUID;
import java.time.Instant;
import java.util.List;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;
import com.slayedbysharline.backend.auth.persistence.AuthSessionRepository;

@Configuration
public class JwtConfiguration {

	@Bean
	SecretKey authJwtSecretKey(@Value("${app.auth.jwt.secret:}") String encodedSecret) {
		if (encodedSecret.isBlank()) {
			throw new IllegalStateException("JWT_SECRET must be set to a Base64-encoded key of at least 32 bytes.");
		}
		try {
			byte[] keyBytes = Base64.getDecoder().decode(encodedSecret);
			if (keyBytes.length < 32) {
				throw new IllegalStateException("JWT_SECRET must decode to at least 32 bytes.");
			}
			return new SecretKeySpec(keyBytes, "HmacSHA256");
		}
		catch (IllegalArgumentException exception) {
			throw new IllegalStateException("JWT_SECRET must be a valid Base64-encoded key.", exception);
		}
	}

	@Bean
	JwtEncoder authJwtEncoder(SecretKey authJwtSecretKey) {
		return new NimbusJwtEncoder(new ImmutableSecret<>(authJwtSecretKey));
	}

	@Bean
	JwtDecoder authJwtDecoder(
			SecretKey authJwtSecretKey,
			@Value("${app.auth.jwt.issuer:slayed-by-sharline}") String issuer,
			UserAccountRepository userAccountRepository,
			AuthSessionRepository authSessionRepository) {
		NimbusJwtDecoder decoder = NimbusJwtDecoder.withSecretKey(authJwtSecretKey)
			.macAlgorithm(MacAlgorithm.HS256)
			.build();
		OAuth2TokenValidator<Jwt> accountSessionValidator = jwt -> {
			UUID accountId;
			try {
				accountId = UUID.fromString(jwt.getSubject());
			}
			catch (IllegalArgumentException exception) {
				return invalidSession();
			}
			Object authVersionClaim = jwt.getClaim("authVersion");
			Integer authVersion = authVersionClaim instanceof Number number
				? number.intValue()
				: null;
			UUID sessionId;
			try {
				sessionId = UUID.fromString(jwt.getClaimAsString("sid"));
			}
			catch (RuntimeException exception) {
				return invalidSession();
			}
			List<String> tokenRoles = jwt.getClaimAsStringList("roles");
			if (tokenRoles == null || tokenRoles.isEmpty()) return invalidSession();
			return userAccountRepository.findById(accountId)
				.filter(account -> account.isEnabled()
					&& authVersion != null
					&& account.getAuthVersion() == authVersion
					&& account.getRoles().stream().map(Enum::name).sorted().toList().equals(tokenRoles))
				.flatMap(account -> authSessionRepository.findByIdAndAccountId(sessionId, accountId)
					.filter(session -> session.getAuthVersion() == authVersion
						&& Instant.now().isBefore(session.getLastActivityAt().plus(com.slayedbysharline.backend.auth.service.AuthSessionService.IDLE_TIMEOUT))
						&& Instant.now().isBefore(session.getAbsoluteExpiresAt())))
				.map(ignored -> OAuth2TokenValidatorResult.success())
				.orElseGet(JwtConfiguration::invalidSession);
		};
		OAuth2TokenValidator<Jwt> standardValidator =
			JwtValidators.createDefaultWithIssuer(issuer);
		decoder.setJwtValidator(jwt -> {
			OAuth2TokenValidatorResult standardResult = standardValidator.validate(jwt);
			if (standardResult.hasErrors()) {
				return standardResult;
			}
			return accountSessionValidator.validate(jwt);
		});
		return decoder;
	}

	private static OAuth2TokenValidatorResult invalidSession() {
		return OAuth2TokenValidatorResult.failure(
			new OAuth2Error("invalid_token", "The account session is no longer valid.", null));
	}
}
