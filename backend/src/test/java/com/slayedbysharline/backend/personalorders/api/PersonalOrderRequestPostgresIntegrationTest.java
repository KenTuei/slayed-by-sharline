package com.slayedbysharline.backend.personalorders.api;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;

@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT)
@EnabledIfEnvironmentVariable(
	named = "RUN_POSTGRES_INTEGRATION_TESTS",
	matches = "true")
class PersonalOrderRequestPostgresIntegrationTest {

	@Value("${local.server.port}")
	private int port;

	@Autowired
	private JdbcTemplate jdbcTemplate;

	private final HttpClient httpClient = HttpClient.newHttpClient();

	@Test
	void persistsValidEnquiryAndRejectsInvalidRequest() throws IOException, InterruptedException {
		String fullName = "Database Integration " + UUID.randomUUID();
		String description = "Integration test enquiry";

		try {
			HttpResponse<String> submission = post("""
				{
				  "fullName": "%s",
				  "phoneNumber": "+254700000000",
				  "description": "%s",
				  "referenceUrl": "https://example.com/product"
				}
				""".formatted(fullName, description));

			assertThat(submission.statusCode()).isEqualTo(HttpStatus.CREATED.value());
			assertThat(submission.body()).contains("not a confirmed purchase");
			assertThat(countEnquiries(fullName, description)).isEqualTo(1);

			HttpResponse<String> invalidSubmission = post("""
				{
				  "fullName": "%s",
				  "description": "%s"
				}
				""".formatted(fullName, description));

			assertThat(invalidSubmission.statusCode()).isEqualTo(HttpStatus.BAD_REQUEST.value());
			assertThat(invalidSubmission.body()).contains("phoneNumber");
			assertThat(countEnquiries(fullName, description)).isEqualTo(1);
		} finally {
			jdbcTemplate.update(
				"DELETE FROM personal_order_requests WHERE full_name = ? AND description = ?",
				fullName,
				description);
		}
	}

	private HttpResponse<String> post(String body) throws IOException, InterruptedException {
		HttpRequest request = HttpRequest.newBuilder()
			.uri(URI.create("http://localhost:" + port + "/api/personal-orders"))
			.header("Content-Type", "application/json")
			.POST(HttpRequest.BodyPublishers.ofString(body))
			.build();
		return httpClient.send(request, HttpResponse.BodyHandlers.ofString());
	}

	private int countEnquiries(String fullName, String description) {
		Integer count = jdbcTemplate.queryForObject(
			"SELECT COUNT(*) FROM personal_order_requests WHERE full_name = ? AND description = ?",
			Integer.class,
			fullName,
			description);
		return count == null ? 0 : count;
	}
}
