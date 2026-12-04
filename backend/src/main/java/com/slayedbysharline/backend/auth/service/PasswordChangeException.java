package com.slayedbysharline.backend.auth.service;

import org.springframework.http.HttpStatus;

public class PasswordChangeException extends RuntimeException {

	private final HttpStatus status;

	public PasswordChangeException(String message, HttpStatus status) {
		super(message);
		this.status = status;
	}

	public HttpStatus getStatus() {
		return status;
	}
}
