package com.slayedbysharline.backend.auth.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.Base64;
import java.util.Set;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;

import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.domain.UserRole;
import com.slayedbysharline.backend.auth.service.JwtTokenService;

class JwtConfigurationTest {

	private final JwtConfiguration configuration = new JwtConfiguration();

	@Test
	void issuesAndValidatesShortLivedTokensWithRoles() {
		byte[] secretBytes = new byte[32];
		java.util.Arrays.fill(secretBytes, (byte) 7);
		var secretKey = configuration.authJwtSecretKey(Base64.getEncoder().encodeToString(secretBytes));
		JwtEncoder encoder = configuration.authJwtEncoder(secretKey);
		JwtDecoder decoder = configuration.authJwtDecoder(secretKey, "test-issuer");
		JwtTokenService tokenService = new JwtTokenService(encoder, "test-issuer", 15);
		UserAccount account = mock(UserAccount.class);
		when(account.getId()).thenReturn(UUID.fromString("9e3b2fb0-2da6-40df-a2a5-a6d196ce9841"));
		when(account.getFullName()).thenReturn("Amina Customer");
		when(account.getEmail()).thenReturn("amina@example.com");
		when(account.getRoles()).thenReturn(Set.of(UserRole.CUSTOMER));

		var decodedToken = decoder.decode(tokenService.createToken(account));

		assertThat(decodedToken.getSubject()).isEqualTo(account.getId().toString());
		assertThat(decodedToken.getClaimAsStringList("roles")).containsExactly("CUSTOMER");
		assertThat(decodedToken.getExpiresAt()).isNotNull();
	}

	@Test
	void rejectsSigningSecretsShorterThanThirtyTwoBytes() {
		String shortSecret = Base64.getEncoder().encodeToString(new byte[31]);

		assertThrows(
			IllegalStateException.class,
			() -> configuration.authJwtSecretKey(shortSecret));
	}
}
