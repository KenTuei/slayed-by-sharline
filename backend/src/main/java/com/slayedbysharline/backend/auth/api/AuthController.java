package com.slayedbysharline.backend.auth.api;

import java.util.List;
import java.util.UUID;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;
import com.slayedbysharline.backend.auth.service.EmailVerificationService;
import com.slayedbysharline.backend.auth.service.GoogleIdentityService;

import com.slayedbysharline.backend.auth.api.ChangePasswordRequest;
import com.slayedbysharline.backend.auth.domain.UserAccount;
import com.slayedbysharline.backend.auth.domain.UserRole;
import com.slayedbysharline.backend.auth.api.ChangePasswordRequest;
import com.slayedbysharline.backend.auth.security.AuthCookieService;
import com.slayedbysharline.backend.auth.service.AuthService;
import com.slayedbysharline.backend.auth.service.JwtTokenService;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

	private final AuthService authService;
	private final JwtTokenService jwtTokenService;
	private final AuthCookieService authCookieService;
	@Autowired private EmailVerificationService verificationService;
	@Autowired private UserAccountRepository userAccounts;
	@Autowired private GoogleIdentityService googleIdentityService;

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
		setAuthCookie(response, account);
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
	public ResponseEntity<AuthUserResponse> register(
			@Valid @RequestBody RegisterRequest request,
			HttpServletResponse response) {
		UserAccount account = authService.register(request);
		try { verificationService.issue(account); } catch (RuntimeException ex) { throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Your account was created, but verification email could not be sent. Sign in and request another email."); }
		setAuthCookie(response, account);
		return ResponseEntity.status(HttpStatus.CREATED)
			.cacheControl(CacheControl.noStore())
			.body(AuthUserResponse.from(account));
	}

	@PostMapping("/email-verification/confirm")
	public ResponseEntity<Void> confirmEmail(@RequestBody VerificationRequest request) {
		try { verificationService.confirm(request.token()); return ResponseEntity.noContent().build(); }
		catch (IllegalArgumentException ex) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, ex.getMessage()); }
	}

	@PostMapping("/email-verification/request")
	public ResponseEntity<Void> requestVerification(@AuthenticationPrincipal Jwt jwt) {
		UserAccount account=userAccounts.findById(UUID.fromString(jwt.getSubject())).orElseThrow();
		if (!account.isEmailVerified()) verificationService.issue(account);
		return ResponseEntity.noContent().build();
	}
	public record VerificationRequest(String token) {}
	public record GoogleCredentialRequest(String credential) {}
	public record PhoneCompletionRequest(String phoneNumber) {}

	@PostMapping("/google")
	public ResponseEntity<AuthUserResponse> googleLogin(@Valid @RequestBody GoogleCredentialRequest request, HttpServletResponse response) {
		var result=googleIdentityService.authenticate(request.credential()); setAuthCookie(response,result.account());
		return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(AuthUserResponse.from(result.account()));
	}
	@PostMapping("/google/link")
	public ResponseEntity<Void> linkGoogle(@AuthenticationPrincipal Jwt jwt,@Valid @RequestBody GoogleCredentialRequest request) {
		googleIdentityService.link(UUID.fromString(jwt.getSubject()),request.credential()); return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build();
	}
	@PostMapping("/phone")
	public ResponseEntity<AuthUserResponse> completePhone(@AuthenticationPrincipal Jwt jwt,@Valid @RequestBody PhoneCompletionRequest request,HttpServletResponse response) {
		UserAccount account=googleIdentityService.completePhone(UUID.fromString(jwt.getSubject()),request.phoneNumber()); setAuthCookie(response,account); return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(AuthUserResponse.from(account));
	}

	@PostMapping("/login")
	public ResponseEntity<AuthUserResponse> login(
			@Valid @RequestBody LoginRequest request,
			HttpServletResponse response) {
		UserAccount account = authService.authenticate(request.identifier(), request.password());
		setAuthCookie(response, account);
		return ResponseEntity.ok()
			.cacheControl(CacheControl.noStore())
			.body(AuthUserResponse.from(account));
	}

	@GetMapping("/me")
	public ResponseEntity<AuthUserResponse> currentUser(@AuthenticationPrincipal Jwt jwt) {
		AuthUserResponse currentUser = userAccounts.findById(UUID.fromString(jwt.getSubject()))
			.map(AuthUserResponse::from).orElseThrow();
		return ResponseEntity.ok()
			.cacheControl(CacheControl.noStore())
			.body(currentUser);
	}

	@PostMapping("/logout")
	public ResponseEntity<Void> logout(HttpServletResponse response) {
		response.addHeader("Set-Cookie", authCookieService.clearAuthCookie().toString());
		return ResponseEntity.noContent()
			.cacheControl(CacheControl.noStore())
			.build();
	}

	private void setAuthCookie(HttpServletResponse response, UserAccount account) {
		String token = jwtTokenService.createToken(account);
		response.addHeader(
			"Set-Cookie",
			authCookieService.createAuthCookie(token, jwtTokenService.getLifetime()).toString());
	}
}
