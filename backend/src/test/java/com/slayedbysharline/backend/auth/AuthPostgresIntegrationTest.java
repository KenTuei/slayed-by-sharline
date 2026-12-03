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

@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT)
@EnabledIfEnvironmentVariable(
	named = "RUN_POSTGRES_INTEGRATION_TESTS",
	matches = "true")
class AuthPostgresIntegrationTest {

	@Value("${local.server.port}")
	private int port;

	@Autowired
	private JdbcTemplate jdbcTemplate;

	@Test
	void registersSignsInReadsCurrentUserAndLogsOutWithCsrfProtection() throws Exception {
		String email = "auth-integration-" + UUID.randomUUID() + "@example.com";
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
			assertThat(missingCsrf.statusCode()).isEqualTo(401);

			HttpResponse<String> registration = post(
				client,
				"/api/auth/register",
				"""
					{
					  "fullName": "Auth Integration",
					  "email": "%s",
					  "password": "a-secure-password",
					  "roles": ["ADMIN"]
					}
					""".formatted(email),
				csrfToken);
			assertThat(registration.statusCode()).isEqualTo(201);
			assertThat(registration.headers().firstValue("Set-Cookie").orElse(""))
				.contains("SBS-AUTH=")
				.contains("HttpOnly")
				.contains("SameSite=Lax");
			assertThat(registration.body()).contains("\"roles\":[\"CUSTOMER\"]");
			assertThat(registration.body()).doesNotContain("\"token\"");
			assertThat(cookieManager.getCookieStore().getCookies())
				.anySatisfy(cookie -> {
					assertThat(cookie.getName()).isEqualTo("SBS-AUTH");
					assertThat(cookie.isHttpOnly()).isTrue();
				});

			HttpResponse<String> currentUser = get(client, "/api/auth/me");
			assertThat(currentUser.statusCode()).isEqualTo(200);
			assertThat(currentUser.body()).contains("\"email\":\"" + email + "\"");

			HttpResponse<String> login = post(
				client,
				"/api/auth/login",
				"""
					{"email":"%s","password":"a-secure-password"}
					""".formatted(email),
				csrfToken);
			assertThat(login.statusCode()).isEqualTo(200);

			HttpResponse<String> logout = post(client, "/api/auth/logout", "", csrfToken);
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

	private HttpResponse<String> get(HttpClient client, String path) throws IOException, InterruptedException {
		HttpRequest request = HttpRequest.newBuilder()
			.uri(URI.create("http://localhost:" + port + path))
			.header("Accept", "application/json")
			.GET()
			.build();
		return client.send(request, HttpResponse.BodyHandlers.ofString());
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
}
