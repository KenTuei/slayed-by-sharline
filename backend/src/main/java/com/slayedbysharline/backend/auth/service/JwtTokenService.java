package com.slayedbysharline.backend.auth.service;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.stereotype.Service;

import com.slayedbysharline.backend.auth.domain.UserAccount;

@Service
public class JwtTokenService {

	private final JwtEncoder jwtEncoder;
	private final String issuer;
	private final Duration lifetime;

	public JwtTokenService(
			JwtEncoder jwtEncoder,
			@Value("${app.auth.jwt.issuer:slayed-by-sharline}") String issuer,
			@Value("${app.auth.jwt.ttl-minutes:30}") long lifetimeMinutes) {
		if (lifetimeMinutes < 1) {
			throw new IllegalArgumentException("JWT lifetime must be at least one minute.");
		}
		this.jwtEncoder = jwtEncoder;
		this.issuer = issuer;
		this.lifetime = Duration.ofMinutes(lifetimeMinutes);
	}

	public String createToken(UserAccount account, Instant absoluteExpiry, UUID sessionId) {
		Instant issuedAt = Instant.now();
		Instant expiresAt = issuedAt.plus(lifetime);
		if (absoluteExpiry.isBefore(expiresAt)) expiresAt = absoluteExpiry;
		JwtClaimsSet claims = JwtClaimsSet.builder()
			.issuer(issuer)
			.issuedAt(issuedAt)
			.expiresAt(expiresAt)
			.subject(account.getId().toString())
			.claim("email", account.getEmail())
			.claim("name", account.getFullName())
			.claim("roles", account.getRoles().stream().map(Enum::name).sorted().toList())
			.claim("authVersion", account.getAuthVersion())
			.claim("sid", sessionId.toString())
			.build();
		JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
		return jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
	}

	public Duration getLifetime() {
		return lifetime;
	}
}
