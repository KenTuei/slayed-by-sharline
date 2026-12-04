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
		setAuthCookie(response, account);
		return ResponseEntity.status(HttpStatus.CREATED)
			.cacheControl(CacheControl.noStore())
			.body(AuthUserResponse.from(account));
	}

	@PostMapping("/login")
	public ResponseEntity<AuthUserResponse> login(
			@Valid @RequestBody LoginRequest request,
			HttpServletResponse response) {
		UserAccount account = authService.authenticate(request.email(), request.password());
		setAuthCookie(response, account);
		return ResponseEntity.ok()
			.cacheControl(CacheControl.noStore())
			.body(AuthUserResponse.from(account));
	}

	@GetMapping("/me")
	public ResponseEntity<AuthUserResponse> currentUser(@AuthenticationPrincipal Jwt jwt) {
		List<UserRole> roles = jwt.getClaimAsStringList("roles").stream()
			.map(UserRole::valueOf)
			.sorted()
			.toList();
		AuthUserResponse currentUser = new AuthUserResponse(
			UUID.fromString(jwt.getSubject()),
			jwt.getClaimAsString("name"),
			jwt.getClaimAsString("email"),
			roles);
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
