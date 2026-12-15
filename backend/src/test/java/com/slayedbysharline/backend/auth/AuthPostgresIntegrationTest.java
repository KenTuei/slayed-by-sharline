package com.slayedbysharline.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.net.CookieManager;
import java.net.CookiePolicy;
import java.net.HttpCookie;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT,
	properties = {
		"app.notifications.email-from=auth-integration@example.test",
		"management.health.mail.enabled=false"
	})
@EnabledIfEnvironmentVariable(
	named = "RUN_POSTGRES_INTEGRATION_TESTS",
	matches = "true")
class AuthPostgresIntegrationTest {

	@Value("${local.server.port}")
	private int port;

	@Autowired
	private JdbcTemplate jdbcTemplate;

	@MockitoBean
	private JavaMailSender mailSender;

	@Test
	void registersSignsInReadsCurrentUserAndLogsOutWithCsrfProtection() throws Exception {
		String email = "auth-integration-" + UUID.randomUUID() + "@example.com";
		String phoneNumber = uniquePhoneNumber();
		CookieManager cookieManager = new CookieManager(null, CookiePolicy.ACCEPT_ALL);
		HttpClient client = HttpClient.newBuilder()
			.cookieHandler(cookieManager)
			.build();

		try {
			HttpResponse<String> csrfResponse = get(client, "/api/auth/csrf");
			assertThat(csrfResponse.statusCode()).isEqualTo(200);
			String csrfToken = jsonValue(csrfResponse.body(), "token");
			assertThat(csrfResponse.body()).contains("\"headerName\":\"X-XSRF-TOKEN\"");
			assertThat(csrfToken).isNotBlank();
			assertThat(cookieManager.getCookieStore().getCookies())
				.anySatisfy(cookie -> assertThat(cookie.getName()).isEqualTo("XSRF-TOKEN"));

			HttpResponse<String> missingCsrf = post(
				client,
				"/api/auth/register",
				"""
					{"fullName":"Auth Integration","email":"%s","password":"a-secure-password"}
					""".formatted(email),
				null);
			assertThat(missingCsrf.statusCode()).isEqualTo(403);

			HttpResponse<String> registration = post(
				client,
				"/api/auth/register",
				"""
					{
					  "fullName": "Auth Integration",
					  "email": "%s",
				  "phoneNumber": "%s",
					  "password": "a-secure-password",
					  "roles": ["ADMIN"]
					}
				""".formatted(email, phoneNumber),
				csrfToken);
			assertThat(registration.statusCode()).isEqualTo(201);
			assertThat(registration.headers().firstValue("Set-Cookie").orElse(""))
				.contains("SBS-AUTH=")
				.contains("HttpOnly")
				.contains("SameSite=Lax");
			assertThat(registration.body()).contains("\"roles\":[\"CUSTOMER\"]");
			assertThat(registration.body()).contains("\"phoneNumber\":\"" + phoneNumber + "\"");
			assertThat(registration.body()).contains("\"emailVerified\":false");
			assertThat(registration.body()).doesNotContain("\"token\"");
			assertThat(cookieManager.getCookieStore().getCookies())
				.anySatisfy(cookie -> {
					assertThat(cookie.getName()).isEqualTo("SBS-AUTH");
					assertThat(cookie.isHttpOnly()).isTrue();
				});

			HttpResponse<String> currentUser = get(client, "/api/auth/me");
			assertThat(currentUser.statusCode()).isEqualTo(200);
			assertThat(currentUser.body()).contains("\"email\":\"" + email + "\"");
			String refreshedCsrfToken = jsonValue(get(client, "/api/auth/csrf").body(), "token");

			HttpResponse<String> login = post(
				client,
				"/api/auth/login",
				"""
				{"identifier":"%s","password":"a-secure-password"}
				""".formatted(email),
				refreshedCsrfToken);
			assertThat(login.statusCode()).isEqualTo(200);

			HttpResponse<String> logout = post(client, "/api/auth/logout", "", refreshedCsrfToken);
			assertThat(logout.statusCode()).isEqualTo(204);
			assertThat(logout.headers().firstValue("Set-Cookie").orElse(""))
				.contains("SBS-AUTH=")
				.contains("Max-Age=0");

			assertThat(get(client, "/api/auth/me").statusCode()).isEqualTo(401);
		}
		finally {
			jdbcTemplate.update("DELETE FROM user_accounts WHERE email = ?", email);
		}
	}

	@Test
	void passwordChangeRequiresTheCurrentPasswordAndRevokesOtherSessions() throws Exception {
		String email = "password-integration-" + UUID.randomUUID() + "@example.com";
		String phoneNumber = uniquePhoneNumber();
		CookieManager cookieManager = new CookieManager(null, CookiePolicy.ACCEPT_ALL);
		HttpClient client = HttpClient.newBuilder()
			.cookieHandler(cookieManager)
			.build();

		try {
			String csrfToken = jsonValue(get(client, "/api/auth/csrf").body(), "token");
			assertThat(post(
				client,
				"/api/auth/register",
				"""
				{"fullName":"Password Integration","email":"%s","phoneNumber":"%s","password":"initial-secure-password"}
				""".formatted(email, phoneNumber),
				csrfToken).statusCode()).isEqualTo(201);
			String originalAuthToken = cookieManager.getCookieStore().getCookies().stream()
				.filter(cookie -> cookie.getName().equals("SBS-AUTH"))
				.map(HttpCookie::getValue)
				.findFirst()
				.orElseThrow();

			HttpResponse<String> changed = post(
				client,
				"/api/auth/change-password",
				"""
					{"currentPassword":"initial-secure-password","newPassword":"replacement-secure-password"}
					""",
				csrfToken);

			assertThat(changed.statusCode()).isEqualTo(204);
			assertThat(changed.headers().allValues("Set-Cookie"))
				.anyMatch(cookie -> cookie.contains("SBS-AUTH="));
			assertThat(get(client, "/api/auth/me").statusCode()).isEqualTo(200);
			assertThat(getWithAuthCookie("/api/auth/me", originalAuthToken).statusCode())
				.isEqualTo(401);
			String refreshedCsrfToken = jsonValue(get(client, "/api/auth/csrf").body(), "token");
			assertThat(post(
				client,
				"/api/auth/login",
				"""
				{"identifier":"%s","password":"replacement-secure-password"}
					""".formatted(email),
				refreshedCsrfToken).statusCode()).isEqualTo(200);
		}
		finally {
			jdbcTemplate.update("DELETE FROM user_accounts WHERE email = ?", email);
		}
	}

	private HttpResponse<String> get(HttpClient client, String path) throws IOException, InterruptedException {
		HttpRequest request = HttpRequest.newBuilder()
			.uri(URI.create("http://localhost:" + port + path))
			.header("Accept", "application/json")
			.GET()
			.build();
		return client.send(request, HttpResponse.BodyHandlers.ofString());
	}

	private HttpResponse<String> getWithAuthCookie(String path, String authToken)
			throws IOException, InterruptedException {
		HttpRequest request = HttpRequest.newBuilder()
			.uri(URI.create("http://localhost:" + port + path))
			.header("Accept", "application/json")
			.header("Cookie", "SBS-AUTH=" + authToken)
			.GET()
			.build();
		return HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
	}

	private HttpResponse<String> post(
			HttpClient client,
			String path,
			String body,
			String csrfToken) throws IOException, InterruptedException {
		HttpRequest.Builder request = HttpRequest.newBuilder()
			.uri(URI.create("http://localhost:" + port + path))
			.header("Content-Type", "application/json");
		if (csrfToken != null) {
			request.header("X-XSRF-TOKEN", csrfToken);
		}
		return client.send(
			request.POST(HttpRequest.BodyPublishers.ofString(body)).build(),
			HttpResponse.BodyHandlers.ofString());
	}

	private String jsonValue(String json, String property) {
		Matcher matcher = Pattern.compile(
			"\"" + Pattern.quote(property) + "\"\\s*:\\s*\"([^\"]*)\"")
			.matcher(json);
		assertThat(matcher.find()).isTrue();
		return matcher.group(1);
	}

	private String uniquePhoneNumber() {
		long suffix = Math.floorMod(UUID.randomUUID().getMostSignificantBits(), 100_000_000L);
		return "+2547%08d".formatted(suffix);
	}
}
