package com.slayedbysharline.backend.personalorders.api;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.slayedbysharline.backend.config.SecurityConfiguration;
import com.slayedbysharline.backend.personalorders.service.PersonalOrderRequestService;

@WebMvcTest(PersonalOrderRequestController.class)
@Import({SecurityConfiguration.class, PersonalOrderRequestExceptionHandler.class})
class PersonalOrderRequestControllerTest {

	@Autowired
	private MockMvc mockMvc;

	@MockitoBean
	private PersonalOrderRequestService personalOrderRequestService;

	@MockitoBean
	private JwtDecoder jwtDecoder;

	@Test
	void acceptsValidRequestAndReturnsEnquiryConfirmation() throws Exception {
		when(personalOrderRequestService.createRequest(any())).thenReturn(null);

		mockMvc.perform(post("/api/personal-orders")
				.with(csrf())
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
					{
					  "fullName": "Amina Customer",
					  "phoneNumber": "+254700000000",
					  "email": "amina@example.com",
					  "description": "A tan leather shoulder bag",
					  "referenceUrl": "https://example.com/product"
					}
					"""))
			.andExpect(status().isCreated())
			.andExpect(jsonPath("$.message").value(containsString("not a confirmed purchase")));

		verify(personalOrderRequestService).createRequest(any());
	}

	@Test
	void rejectsMissingPhoneNumberWithFieldError() throws Exception {
		mockMvc.perform(post("/api/personal-orders")
				.with(csrf())
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
					{
					  "fullName": "Amina Customer",
					  "description": "A tan leather shoulder bag"
					}
					"""))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.fieldErrors.phoneNumber").exists());

		verifyNoInteractions(personalOrderRequestService);
	}

	@Test
	void rejectsNonHttpReferenceUrl() throws Exception {
		mockMvc.perform(post("/api/personal-orders")
				.with(csrf())
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
					{
					  "fullName": "Amina Customer",
					  "phoneNumber": "+254700000000",
					  "description": "A tan leather shoulder bag",
					  "referenceUrl": "javascript:alert(1)"
					}
					"""))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.fieldErrors.referenceUrl").exists());

		verifyNoInteractions(personalOrderRequestService);
	}

	@Test
	void deniesUnconfiguredApiRoutes() throws Exception {
		mockMvc.perform(get("/api/personal-orders"))
			.andExpect(status().isUnauthorized());
	}

	@Test
	void requiresCsrfForPublicEnquirySubmission() throws Exception {
		mockMvc.perform(post("/api/personal-orders")
				.contentType(MediaType.APPLICATION_JSON)
				.content("{}"))
			.andExpect(status().isForbidden());

		verifyNoInteractions(personalOrderRequestService);
	}
}
