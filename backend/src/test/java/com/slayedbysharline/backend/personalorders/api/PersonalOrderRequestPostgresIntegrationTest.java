package com.slayedbysharline.backend.personalorders.api;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.net.CookieManager;
import java.net.CookiePolicy;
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

import com.slayedbysharline.backend.admin.service.AdminPersonalOrderService;

@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT)
@EnabledIfEnvironmentVariable(
	named = "RUN_POSTGRES_INTEGRATION_TESTS",
	matches = "true")
class PersonalOrderRequestPostgresIntegrationTest {

	@Value("${local.server.port}")
	private int port;

	@Autowired
	private JdbcTemplate jdbcTemplate;

	@Autowired
	private AdminPersonalOrderService adminPersonalOrderService;

	@Test
	void persistsValidEnquiryAndRejectsInvalidRequest() throws IOException, InterruptedException {
		String fullName = "Database Integration " + UUID.randomUUID();
		String description = "Integration test enquiry";
		CookieManager cookieManager = new CookieManager(null, CookiePolicy.ACCEPT_ALL);
		HttpClient httpClient = HttpClient.newBuilder()
			.cookieHandler(cookieManager)
			.build();

		try {
			HttpResponse<String> csrfResponse = get(httpClient);
			assertThat(csrfResponse.statusCode()).isEqualTo(HttpStatus.OK.value());
			String csrfToken = jsonValue(csrfResponse.body(), "token");

			HttpResponse<String> submission = post(httpClient, """
				{
				  "fullName": "%s",
				  "phoneNumber": "+254700000000",
				  "description": "%s",
				  "referenceUrl": "https://example.com/product"
				}
				""".formatted(fullName, description), csrfToken);

			assertThat(submission.statusCode()).isEqualTo(HttpStatus.CREATED.value());
			assertThat(submission.body()).contains("not a confirmed purchase");
			assertThat(countEnquiries(fullName, description)).isEqualTo(1);
			assertThat(adminPersonalOrderService.listRequests())
				.anySatisfy(enquiry -> {
					assertThat(enquiry.fullName()).isEqualTo(fullName);
					assertThat(enquiry.description()).isEqualTo(description);
					assertThat(enquiry.reviewedAt()).isNull();
				});
			var newEnquiry = adminPersonalOrderService.listRequests().stream()
				.filter(enquiry -> enquiry.fullName().equals(fullName))
				.findFirst()
				.orElseThrow();
			assertThat(adminPersonalOrderService.markReviewed(newEnquiry.id()).reviewedAt())
				.isNotNull();

			HttpResponse<String> invalidSubmission = post(httpClient, """
				{
				  "fullName": "%s",
				  "description": "%s"
				}
				""".formatted(fullName, description), csrfToken);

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

	private HttpResponse<String> get(HttpClient client) throws IOException, InterruptedException {
		HttpRequest request = HttpRequest.newBuilder()
			.uri(URI.create("http://localhost:" + port + "/api/auth/csrf"))
			.GET()
			.build();
		return client.send(request, HttpResponse.BodyHandlers.ofString());
	}

	private HttpResponse<String> post(
			HttpClient client,
			String body,
			String csrfToken) throws IOException, InterruptedException {
		HttpRequest request = HttpRequest.newBuilder()
			.uri(URI.create("http://localhost:" + port + "/api/personal-orders"))
			.header("Content-Type", "application/json")
			.header("X-XSRF-TOKEN", csrfToken)
			.POST(HttpRequest.BodyPublishers.ofString(body))
			.build();
		return client.send(request, HttpResponse.BodyHandlers.ofString());
	}

	private String jsonValue(String json, String property) {
		var matcher = java.util.regex.Pattern.compile(
			"\"" + java.util.regex.Pattern.quote(property) + "\"\\s*:\\s*\"([^\"]*)\"")
			.matcher(json);
		assertThat(matcher.find()).isTrue();
		return matcher.group(1);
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
