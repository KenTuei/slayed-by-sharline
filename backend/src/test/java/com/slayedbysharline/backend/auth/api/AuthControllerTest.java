package com.slayedbysharline.backend.auth.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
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
import org.springframework.http.MediaType;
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
import com.slayedbysharline.backend.auth.service.EmailVerificationService;
import com.slayedbysharline.backend.auth.service.GoogleIdentityService;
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

	@Test
	void providesCsrfTokenAndSetsReadableCsrfCookie() throws Exception {
		mockMvc.perform(get("/api/auth/csrf"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.token").isNotEmpty())
			.andExpect(jsonPath("$.headerName").value("X-XSRF-TOKEN"))
			.andExpect(header().string("Set-Cookie", containsString("XSRF-TOKEN=")));
	}

	@Test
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
		when(jwtTokenService.createToken(account)).thenReturn("signed-test-token");
		when(jwtTokenService.getLifetime()).thenReturn(Duration.ofMinutes(30));
		when(authCookieService.createAuthCookie(eq("signed-test-token"), any(Duration.class)))
			.thenReturn(authCookie);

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

		verify(authService).register(any(RegisterRequest.class));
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
