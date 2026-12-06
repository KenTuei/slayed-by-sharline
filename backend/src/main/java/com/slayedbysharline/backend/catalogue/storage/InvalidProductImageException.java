package com.slayedbysharline.backend.catalogue.storage;

import java.io.IOException;

public class InvalidProductImageException extends IOException {
	private static final long serialVersionUID = 1L;

	public InvalidProductImageException(String message) {
		super(message);
	}
}
