package com.slayedbysharline.backend.auth.api;

import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import com.slayedbysharline.backend.auth.service.EmailAlreadyRegisteredException;
import com.slayedbysharline.backend.auth.service.EmailDeliveryException;
import com.slayedbysharline.backend.auth.service.PasswordChangeException;
import com.slayedbysharline.backend.auth.service.PhoneNumberException;
import com.slayedbysharline.backend.auth.service.VerificationCooldownException;

@RestControllerAdvice(assignableTypes = AuthController.class)
public class AuthExceptionHandler {

	@ExceptionHandler(MethodArgumentNotValidException.class)
	public ResponseEntity<AuthErrorResponse> handleValidation(MethodArgumentNotValidException exception) {
		Map<String, String> fieldErrors = exception.getBindingResult().getFieldErrors().stream()
			.collect(Collectors.toMap(
				error -> error.getField(),
				error -> error.getDefaultMessage() == null ? "Invalid value." : error.getDefaultMessage(),
				(first, ignored) -> first,
				TreeMap::new));
		return ResponseEntity.badRequest()
			.body(new AuthErrorResponse("Please check the submitted information.", fieldErrors));
	}

	@ExceptionHandler(EmailAlreadyRegisteredException.class)
	public ResponseEntity<AuthErrorResponse> handleDuplicateEmail(EmailAlreadyRegisteredException exception) {
		return ResponseEntity.status(HttpStatus.CONFLICT)
			.body(new AuthErrorResponse(exception.getMessage(), Map.of("email", exception.getMessage())));
	}
	@ExceptionHandler(PhoneNumberException.class)
	public ResponseEntity<AuthErrorResponse> handlePhoneInput(PhoneNumberException exception) {
		return ResponseEntity.status(exception.getStatus())
			.body(new AuthErrorResponse(exception.getMessage(), Map.of("phoneNumber", exception.getMessage())));
	}
	@ExceptionHandler(IllegalArgumentException.class)
	public ResponseEntity<AuthErrorResponse> handleInvalidRequest(IllegalArgumentException exception) {
		return ResponseEntity.badRequest().body(new AuthErrorResponse(exception.getMessage(), Map.of()));
	}
	@ExceptionHandler(VerificationCooldownException.class)
	public ResponseEntity<AuthErrorResponse> handleVerificationCooldown(VerificationCooldownException exception) { return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).body(new AuthErrorResponse(exception.getMessage(), Map.of())); }

	@ExceptionHandler(EmailDeliveryException.class)
	public ResponseEntity<AuthErrorResponse> handleEmailDelivery(EmailDeliveryException exception) {
		return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
			.body(new AuthErrorResponse(exception.getMessage(), Map.of()));
	}

	@ExceptionHandler(AuthenticationException.class)
	public ResponseEntity<AuthErrorResponse> handleAuthenticationFailure(AuthenticationException exception) {
		return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
			.body(new AuthErrorResponse("Email or password is incorrect.", Map.of()));
	}

	@ExceptionHandler(PasswordChangeException.class)
	public ResponseEntity<AuthErrorResponse> handlePasswordChange(
			PasswordChangeException exception) {
		return ResponseEntity.status(exception.getStatus())
			.body(new AuthErrorResponse(exception.getMessage(), Map.of()));
	}

	public record AuthErrorResponse(String message, Map<String, String> fieldErrors) {
	}
}
