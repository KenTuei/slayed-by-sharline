package com.slayedbysharline.backend.personalorders.api;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice(assignableTypes = PersonalOrderRequestController.class)
public class PersonalOrderRequestExceptionHandler {

	@ExceptionHandler(MethodArgumentNotValidException.class)
	ResponseEntity<PersonalOrderRequestErrorResponse> handleValidation(
			MethodArgumentNotValidException exception) {
		Map<String, String> fieldErrors = exception.getBindingResult()
			.getFieldErrors()
			.stream()
			.collect(Collectors.toMap(
				FieldError::getField,
				fieldError -> fieldError.getDefaultMessage() == null
					? "Invalid value."
					: fieldError.getDefaultMessage(),
				(firstMessage, ignored) -> firstMessage,
				LinkedHashMap::new));

		return ResponseEntity.badRequest().body(new PersonalOrderRequestErrorResponse(
			"Please correct the invalid request fields.",
			fieldErrors));
	}

	@ExceptionHandler(HttpMessageNotReadableException.class)
	ResponseEntity<PersonalOrderRequestErrorResponse> handleUnreadableBody(
			HttpMessageNotReadableException exception) {
		return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(
			new PersonalOrderRequestErrorResponse(
				"Request body must contain valid JSON.",
				Map.of()));
	}
}
