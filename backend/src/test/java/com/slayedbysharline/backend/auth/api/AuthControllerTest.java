package com.slayedbysharline.backend.auth.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.util.Set;
import java.util.UUID;

import jakarta.servlet.http.Cookie;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.http.MediaType;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.domain.UserRole;
import com.slayedbysharline.backend.auth.security.AuthCookieService;
import com.slayedbysharline.backend.auth.service.AuthService;
import com.slayedbysharline.backend.auth.service.JwtTokenService;
import com.slayedbysharline.backend.auth.service.AuthSessionService;
import com.slayedbysharline.backend.auth.service.EmailVerificationService;
import com.slayedbysharline.backend.auth.service.GoogleIdentityService;
import com.slayedbysharline.backend.auth.service.PhoneNumberException;
import com.slayedbysharline.backend.auth.service.EmailDeliveryException;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;
import com.slayedbysharline.backend.config.SecurityConfiguration;

@WebMvcTest(AuthController.class)
@Import({SecurityConfiguration.class, AuthExceptionHandler.class})
class AuthControllerTest {

	@Autowired
	private MockMvc mockMvc;

	@MockitoBean
	private AuthService authService;

	@MockitoBean
	private JwtTokenService jwtTokenService;

	@MockitoBean
	private AuthCookieService authCookieService;

	@MockitoBean
	private JwtDecoder jwtDecoder;
	@MockitoBean private EmailVerificationService verificationService;
	@MockitoBean private UserAccountRepository userAccounts;
	@MockitoBean private GoogleIdentityService googleIdentityService;
	@MockitoBean private AuthSessionService authSessionService;

	@Test
	@DirtiesContext(methodMode = DirtiesContext.MethodMode.BEFORE_METHOD)
	void providesCsrfTokenAndSetsReadableCsrfCookie() throws Exception {
		mockMvc.perform(get("/api/auth/csrf"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.token").isNotEmpty())
			.andExpect(jsonPath("$.headerName").value("X-XSRF-TOKEN"))
			.andExpect(header().string("Set-Cookie", containsString("XSRF-TOKEN=")));
	}

	@Test
	void rejectsBlankVerificationTokenAsAFieldValidationError() throws Exception {
		mockMvc.perform(post("/api/auth/email-verification/confirm")
				.with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"token\":\" \"}"))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.fieldErrors.token").exists());
	}

	@Test
	void rejectsBlankGoogleCredentialBeforeCallingGoogleService() throws Exception {
		mockMvc.perform(post("/api/auth/google")
				.with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"credential\":\"\"}"))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.fieldErrors.credential").exists());
		verify(googleIdentityService, never()).authenticate(any());
	}

	@Test
	void phoneCompletionUsesFieldSpecificValidation() throws Exception {
		mockMvc.perform(post("/api/auth/phone")
				.with(jwt().jwt(token -> token.subject("9e3b2fb0-2da6-40df-a2a5-a6d196ce9841")).authorities(new SimpleGrantedAuthority("ROLE_CUSTOMER")))
				.with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"phoneNumber\":\"\"}"))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.fieldErrors.phoneNumber").exists());
		verify(googleIdentityService, never()).completePhone(any(), any());
	}

	@Test
	void phoneNormalizationFailureIsMappedToPhoneField() throws Exception {
		when(googleIdentityService.completePhone(any(), eq("123")))
			.thenThrow(new PhoneNumberException(HttpStatus.BAD_REQUEST, "Enter a valid Kenyan phone number."));
		mockMvc.perform(post("/api/auth/phone")
				.with(jwt().jwt(token -> token.subject("9e3b2fb0-2da6-40df-a2a5-a6d196ce9841")).authorities(new SimpleGrantedAuthority("ROLE_CUSTOMER")))
				.with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"phoneNumber\":\"123\"}"))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.fieldErrors.phoneNumber").value("Enter a valid Kenyan phone number."));
	}

	@Test
	@DirtiesContext(methodMode = DirtiesContext.MethodMode.BEFORE_METHOD)
	void registrationSetsHttpOnlyAuthCookieAndNeverReturnsJwtInJson() throws Exception {
		Cookie csrfCookie = mockMvc.perform(get("/api/auth/csrf"))
			.andExpect(status().isOk())
			.andReturn()
			.getResponse()
			.getCookie("XSRF-TOKEN");
		assertThat(csrfCookie).isNotNull();

		UserAccount account = mockAccount();
		ResponseCookie authCookie = ResponseCookie.from("SBS-AUTH", "signed-test-token")
			.httpOnly(true)
			.path("/api")
			.sameSite("Lax")
			.maxAge(Duration.ofMinutes(30))
			.build();
		when(authService.register(any(RegisterRequest.class))).thenReturn(account);
		when(jwtTokenService.createToken(eq(account), any(java.time.Instant.class), any(UUID.class))).thenReturn("signed-test-token");
		when(jwtTokenService.getLifetime()).thenReturn(Duration.ofMinutes(30));
		var session = new AuthSessionService.SessionGrant(account, UUID.randomUUID(), "opaque-refresh-token",
			java.time.Instant.now().plus(Duration.ofHours(12)), java.time.Instant.now().plus(Duration.ofMinutes(30)));
		when(authSessionService.create(account)).thenReturn(session);
		when(authCookieService.createAuthCookie(eq("signed-test-token"), any(Duration.class)))
			.thenReturn(authCookie);
		when(authCookieService.createRefreshCookie(eq("opaque-refresh-token"), any(Duration.class)))
			.thenReturn(ResponseCookie.from("SBS-REFRESH", "opaque-refresh-token").httpOnly(true).secure(true).sameSite("None").path("/api/auth").maxAge(Duration.ofHours(12)).build());
		when(authCookieService.clearAuthCookie()).thenReturn(ResponseCookie.from("SBS-AUTH", "").httpOnly(true).secure(true).sameSite("None").path("/api").maxAge(Duration.ZERO).build());
		when(authCookieService.clearRefreshCookie()).thenReturn(ResponseCookie.from("SBS-REFRESH", "").httpOnly(true).secure(true).sameSite("None").path("/api/auth").maxAge(Duration.ZERO).build());

		mockMvc.perform(post("/api/auth/register")
				.cookie(csrfCookie)
				.header("X-XSRF-TOKEN", csrfCookie.getValue())
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
					{
					  "fullName": "Amina Customer",
					  "email": "amina@example.com",
					  "phoneNumber": "0712345678",
					  "password": "a-secure-password",
					  "roles": ["ADMIN"]
					}
					"""))
			.andExpect(status().isCreated())
			.andExpect(jsonPath("$.id").value("9e3b2fb0-2da6-40df-a2a5-a6d196ce9841"))
			.andExpect(jsonPath("$.roles[0]").value("CUSTOMER"))
			.andExpect(jsonPath("$.token").doesNotExist())
			.andExpect(header().string("Set-Cookie", containsString("HttpOnly")));

		assertThat(mockMvc.perform(post("/api/auth/logout").cookie(csrfCookie)
				.header("X-XSRF-TOKEN", csrfCookie.getValue()))
			.andReturn().getResponse().getHeaders("Set-Cookie"))
			.anySatisfy(cookie -> assertThat(cookie).contains("SBS-AUTH=").contains("Path=/api"))
			.anySatisfy(cookie -> assertThat(cookie).contains("SBS-REFRESH=").contains("Path=/api/auth"));

		verify(authService).register(any(RegisterRequest.class));
	}

	@Test
	@DirtiesContext(methodMode = DirtiesContext.MethodMode.BEFORE_METHOD)
	void registrationKeepsCustomerSignedInWhenVerificationEmailDeliveryFails() throws Exception {
		Cookie csrfCookie = mockMvc.perform(get("/api/auth/csrf"))
			.andExpect(status().isOk())
			.andReturn()
			.getResponse()
			.getCookie("XSRF-TOKEN");
		assertThat(csrfCookie).isNotNull();

		UserAccount account = mockAccount();
		ResponseCookie authCookie = ResponseCookie.from("SBS-AUTH", "signed-test-token")
			.httpOnly(true).path("/api").sameSite("Lax").maxAge(Duration.ofMinutes(30)).build();
		var session = new AuthSessionService.SessionGrant(account, UUID.randomUUID(), "opaque-refresh-token",
			java.time.Instant.now().plus(Duration.ofHours(12)), java.time.Instant.now().plus(Duration.ofMinutes(30)));
		when(authService.register(any(RegisterRequest.class))).thenReturn(account);
		doThrow(new EmailDeliveryException("The verification email could not be sent."))
			.when(verificationService).issue(account);
		when(authSessionService.create(account)).thenReturn(session);
		when(jwtTokenService.getLifetime()).thenReturn(Duration.ofMinutes(30));
		when(jwtTokenService.createToken(eq(account), any(java.time.Instant.class), any(UUID.class)))
			.thenReturn("signed-test-token");
		when(authCookieService.createAuthCookie(eq("signed-test-token"), any(Duration.class)))
			.thenReturn(authCookie);
		when(authCookieService.createRefreshCookie(eq("opaque-refresh-token"), any(Duration.class)))
			.thenReturn(ResponseCookie.from("SBS-REFRESH", "opaque-refresh-token").httpOnly(true).path("/api/auth")
				.sameSite("Lax").maxAge(Duration.ofHours(12)).build());

		mockMvc.perform(post("/api/auth/register")
				.cookie(csrfCookie)
				.header("X-XSRF-TOKEN", csrfCookie.getValue())
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
					{"fullName":"Amina Customer","email":"amina@example.com","phoneNumber":"0712345678","password":"a-secure-password"}
					"""))
			.andExpect(status().isCreated())
			.andExpect(jsonPath("$.verificationEmailSent").value(false))
			.andExpect(jsonPath("$.emailVerified").value(false))
			.andExpect(header().string("Set-Cookie", containsString("SBS-AUTH=signed-test-token")));

		verify(authSessionService).create(account);
	}

	@Test
	void renewalRotatesBothCookiesWithoutAnAccessTokenAndReturnsExpiryHeaders() throws Exception {
		UserAccount account = mockAccount();
		java.time.Instant absoluteExpiry = java.time.Instant.now().plus(Duration.ofHours(6));
		java.time.Instant idleExpiry = java.time.Instant.now().plus(Duration.ofMinutes(30));
		when(authSessionService.renew("refresh-before")).thenReturn(java.util.Optional.of(
			new AuthSessionService.SessionGrant(account, UUID.randomUUID(), "refresh-after", absoluteExpiry, idleExpiry)));
		when(jwtTokenService.getLifetime()).thenReturn(Duration.ofMinutes(30));
		when(jwtTokenService.createToken(eq(account), any(java.time.Instant.class), any(UUID.class))).thenReturn("rotated-access-token");
		when(authCookieService.createAuthCookie(eq("rotated-access-token"), any(Duration.class)))
			.thenReturn(ResponseCookie.from("SBS-AUTH", "rotated-access-token").httpOnly(true).secure(true).sameSite("None").path("/api").maxAge(Duration.ofMinutes(30)).build());
		when(authCookieService.createRefreshCookie(eq("refresh-after"), any(Duration.class)))
			.thenReturn(ResponseCookie.from("SBS-REFRESH", "refresh-after").httpOnly(true).secure(true).sameSite("None").path("/api/auth").maxAge(Duration.ofHours(6)).build());

		var response = mockMvc.perform(post("/api/auth/session/renew")
				.cookie(new Cookie("SBS-REFRESH", "refresh-before"))
				.with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf()))
			.andExpect(status().isNoContent())
			.andExpect(header().string("X-SBS-SESSION-EXPIRES-AT", absoluteExpiry.toString()))
			.andExpect(header().string("X-SBS-SESSION-IDLE-EXPIRES-AT", idleExpiry.toString()))
			.andReturn().getResponse();

		assertThat(response.getHeaders("Set-Cookie"))
			.anySatisfy(cookie -> assertThat(cookie).contains("SBS-AUTH=rotated-access-token").contains("SameSite=None").contains("Secure"))
			.anySatisfy(cookie -> assertThat(cookie).contains("SBS-REFRESH=refresh-after").contains("SameSite=None").contains("Secure"));
	}

	@Test
	void adminApiRejectsCustomerRole() throws Exception {
		mockMvc.perform(get("/api/admin/probe")
				.with(jwt().authorities(new SimpleGrantedAuthority("ROLE_CUSTOMER"))))
			.andExpect(status().isForbidden());
	}

	@Test
	void adminRoleCanPassTheAdminAuthorizationRule() throws Exception {
		mockMvc.perform(get("/api/admin/probe")
				.with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
			.andExpect(status().isNotFound());
	}

	private UserAccount mockAccount() {
		UserAccount account = mock(UserAccount.class);
		when(account.getId()).thenReturn(UUID.fromString("9e3b2fb0-2da6-40df-a2a5-a6d196ce9841"));
		when(account.getFullName()).thenReturn("Amina Customer");
		when(account.getEmail()).thenReturn("amina@example.com");
		when(account.getRoles()).thenReturn(Set.of(UserRole.CUSTOMER));
		return account;
	}
}
