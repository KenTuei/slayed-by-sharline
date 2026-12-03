package com.slayedbysharline.backend.auth.security;

import java.util.Base64;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

import com.nimbusds.jose.jwk.source.ImmutableSecret;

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
			@Value("${app.auth.jwt.issuer:slayed-by-sharline}") String issuer) {
		NimbusJwtDecoder decoder = NimbusJwtDecoder.withSecretKey(authJwtSecretKey)
			.macAlgorithm(MacAlgorithm.HS256)
			.build();
		decoder.setJwtValidator(JwtValidators.createDefaultWithIssuer(issuer));
		return decoder;
	}
}
