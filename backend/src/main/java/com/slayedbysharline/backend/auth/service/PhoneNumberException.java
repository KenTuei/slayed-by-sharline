package com.slayedbysharline.backend.auth.service;

import org.springframework.http.HttpStatus;

/** A Kenyan phone input error that retains its HTTP status and response field. */
public class PhoneNumberException extends IllegalArgumentException {
	private final HttpStatus status;

	public PhoneNumberException(HttpStatus status, String message) {
		super(message);
		this.status = status;
	}

	public HttpStatus getStatus() {
		return status;
	}
}
