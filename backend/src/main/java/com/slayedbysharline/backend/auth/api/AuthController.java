package com.slayedbysharline.backend.auth.api;

import java.util.List;
import java.util.UUID;
import java.time.Duration;
import java.time.Instant;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;
import com.slayedbysharline.backend.auth.service.EmailVerificationService;
import com.slayedbysharline.backend.auth.service.EmailDeliveryException;
import com.slayedbysharline.backend.auth.service.GoogleIdentityService;

import com.slayedbysharline.backend.auth.api.ChangePasswordRequest;
import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.domain.UserRole;
import com.slayedbysharline.backend.auth.api.ChangePasswordRequest;
import com.slayedbysharline.backend.auth.security.AuthCookieService;
import com.slayedbysharline.backend.auth.service.AuthService;
import com.slayedbysharline.backend.auth.service.JwtTokenService;
import com.slayedbysharline.backend.auth.service.AuthSessionService;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
	private static final Logger LOGGER = LoggerFactory.getLogger(AuthController.class);

	private final AuthService authService;
	private final JwtTokenService jwtTokenService;
	private final AuthCookieService authCookieService;
	@Autowired private EmailVerificationService verificationService;
	@Autowired private UserAccountRepository userAccounts;
	@Autowired private GoogleIdentityService googleIdentityService;
	@Autowired private AuthSessionService authSessionService;

	public AuthController(
			AuthService authService,
			JwtTokenService jwtTokenService,
			AuthCookieService authCookieService) {
		this.authService = authService;
		this.jwtTokenService = jwtTokenService;
		this.authCookieService = authCookieService;
	}

	@PostMapping("/change-password")
	public ResponseEntity<Void> changePassword(
			@Valid @RequestBody ChangePasswordRequest request,
			@AuthenticationPrincipal Jwt jwt,
			HttpServletResponse response) {
		UserAccount account = authService.changePassword(
			UUID.fromString(jwt.getSubject()),
			request);
		setSessionCookies(response, account, authSessionService.create(account));
		return ResponseEntity.noContent()
			.cacheControl(CacheControl.noStore())
			.build();
	}

	@GetMapping("/csrf")
	public ResponseEntity<CsrfTokenResponse> csrfToken(CsrfToken csrfToken) {
		return ResponseEntity.ok()
			.cacheControl(CacheControl.noStore())
			.body(new CsrfTokenResponse(csrfToken.getToken(), csrfToken.getHeaderName()));
	}

	@PostMapping("/register")
	public ResponseEntity<RegistrationResponse> register(
			@Valid @RequestBody RegisterRequest request,
			HttpServletResponse response) {
		UserAccount account = authService.register(request);
		boolean verificationEmailSent = true;
		try {
			verificationService.issue(account);
		} catch (EmailDeliveryException exception) {
			verificationEmailSent = false;
			LOGGER.warn("Customer account {} was created, but verification email delivery failed", account.getId(), exception);
		}
		setSessionCookies(response, account, authSessionService.create(account));
		return ResponseEntity.status(HttpStatus.CREATED)
			.cacheControl(CacheControl.noStore())
			.body(RegistrationResponse.from(account, verificationEmailSent));
	}

	@PostMapping("/email-verification/confirm")
	public ResponseEntity<Void> confirmEmail(@Valid @RequestBody VerificationRequest request) {
		try { verificationService.confirm(request.token()); return ResponseEntity.noContent().build(); }
		catch (IllegalArgumentException ex) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, ex.getMessage()); }
	}

	@PostMapping("/email-verification/request")
	public ResponseEntity<Void> requestVerification(@AuthenticationPrincipal Jwt jwt) {
		UserAccount account=userAccounts.findById(UUID.fromString(jwt.getSubject())).orElseThrow();
		if (!account.isEmailVerified()) verificationService.issue(account);
		return ResponseEntity.noContent().build();
	}
	public record VerificationRequest(@NotBlank @Size(max = 200) String token) {}
	public record GoogleCredentialRequest(@NotBlank @Size(max = 8192) String credential) {}
	public record PhoneCompletionRequest(@NotBlank @Size(max = 20) String phoneNumber) {}

	@PostMapping("/google")
	public ResponseEntity<AuthUserResponse> googleLogin(@Valid @RequestBody GoogleCredentialRequest request, HttpServletResponse response) {
		var result=googleIdentityService.authenticate(request.credential()); setSessionCookies(response,result.account(),authSessionService.create(result.account()));
		return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(AuthUserResponse.from(result.account()));
	}
	@PostMapping("/google/link")
	public ResponseEntity<Void> linkGoogle(@AuthenticationPrincipal Jwt jwt,@Valid @RequestBody GoogleCredentialRequest request) {
		googleIdentityService.link(UUID.fromString(jwt.getSubject()),request.credential()); return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build();
	}
	@PostMapping("/phone")
	public ResponseEntity<AuthUserResponse> completePhone(@AuthenticationPrincipal Jwt jwt,@Valid @RequestBody PhoneCompletionRequest request,HttpServletResponse response) {
		UserAccount account=googleIdentityService.completePhone(UUID.fromString(jwt.getSubject()),request.phoneNumber()); setSessionCookies(response,account,authSessionService.create(account)); return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(AuthUserResponse.from(account));
	}

	@PostMapping("/login")
	public ResponseEntity<AuthUserResponse> login(
			@Valid @RequestBody LoginRequest request,
			HttpServletResponse response) {
		UserAccount account = authService.authenticate(request.identifier(), request.password());
		setSessionCookies(response, account, authSessionService.create(account));
		return ResponseEntity.ok()
			.cacheControl(CacheControl.noStore())
			.body(AuthUserResponse.from(account));
	}

	@GetMapping("/me")
	public ResponseEntity<AuthUserResponse> currentUser(
			@AuthenticationPrincipal Jwt jwt,
			@CookieValue(name = "SBS-REFRESH", required = false) String refreshToken) {
		AuthUserResponse currentUser = userAccounts.findById(UUID.fromString(jwt.getSubject()))
			.map(AuthUserResponse::from).orElseThrow();
		ResponseEntity.BodyBuilder response = ResponseEntity.ok().cacheControl(CacheControl.noStore());
		authSessionService.sessionTimes(refreshToken).ifPresent(times -> response
			.header("X-SBS-SESSION-EXPIRES-AT", times.absoluteExpiresAt().toString())
			.header("X-SBS-SESSION-IDLE-EXPIRES-AT", times.idleExpiresAt().toString()));
		return response.body(currentUser);
	}

	@PostMapping("/session/renew")
	public ResponseEntity<Void> renewSession(
			@CookieValue(name = "SBS-REFRESH", required = false) String refreshToken,
			HttpServletResponse response) {
		var renewed = authSessionService.renew(refreshToken);
		if (renewed.isEmpty()) {
			clearSessionCookies(response);
			return ResponseEntity.status(HttpStatus.UNAUTHORIZED).cacheControl(CacheControl.noStore()).build();
		}
		setSessionCookies(response, renewed.get().account(), renewed.get());
		return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build();
	}

	@PostMapping("/logout")
	public ResponseEntity<Void> logout(
			@CookieValue(name = "SBS-REFRESH", required = false) String refreshToken,
			HttpServletResponse response) {
		authSessionService.revoke(refreshToken);
		clearSessionCookies(response);
		return ResponseEntity.noContent()
			.cacheControl(CacheControl.noStore())
			.build();
	}

	private void setSessionCookies(HttpServletResponse response, UserAccount account,
			AuthSessionService.SessionGrant session) {
		Instant now = Instant.now();
		Instant accessExpiry = now.plus(jwtTokenService.getLifetime());
		if (session.absoluteExpiresAt().isBefore(accessExpiry)) accessExpiry = session.absoluteExpiresAt();
		Duration accessLifetime = Duration.between(now, accessExpiry);
		Duration refreshLifetime = Duration.between(now, session.absoluteExpiresAt());
		String token = jwtTokenService.createToken(account, session.absoluteExpiresAt(), session.sessionId());
		response.addHeader("Set-Cookie", authCookieService.createAuthCookie(token, accessLifetime).toString());
		response.addHeader("Set-Cookie", authCookieService.createRefreshCookie(session.refreshToken(), refreshLifetime).toString());
		response.setHeader("X-SBS-SESSION-EXPIRES-AT", session.absoluteExpiresAt().toString());
		response.setHeader("X-SBS-SESSION-IDLE-EXPIRES-AT", session.idleExpiresAt().toString());
	}

	private void clearSessionCookies(HttpServletResponse response) {
		response.addHeader("Set-Cookie", authCookieService.clearAuthCookie().toString());
		response.addHeader("Set-Cookie", authCookieService.clearRefreshCookie().toString());
	}
}
