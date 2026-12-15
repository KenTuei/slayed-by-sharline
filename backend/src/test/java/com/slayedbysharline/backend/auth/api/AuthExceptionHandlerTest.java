package com.slayedbysharline.backend.auth.api;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class AuthExceptionHandlerTest {
	@Test
	void unrelatedIllegalArgumentDoesNotBecomeAPhoneFieldError() {
		var response = new AuthExceptionHandler()
			.handleInvalidRequest(new IllegalArgumentException("Invalid authentication request."));

		assertThat(response.getStatusCode().value()).isEqualTo(400);
		assertThat(response.getBody().fieldErrors()).isEmpty();
	}
}
