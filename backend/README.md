# Slayed By Sharline Backend

Spring Boot REST API for the SBS storefront and staff portals. The backend uses Java 21, Maven, PostgreSQL, Spring Security, JPA and Flyway.

## Features

- Public product catalogue, product details, categories and curated combinations.
- Customer registration, email verification, email or Kenyan phone login, Google Sign-In/linking, profile completion and persisted sessions.
- Cart, checkout, order placement, order history, cancellation and delivery updates.
- Admin catalogue and product-image management, inventory, staff accounts, customer views, reports, reviews and Personal Orders enquiry management.
- Operations order fulfilment, stock adjustments, availability, offers, issues and activity history.
- Optional email notification to the business when a Personal Orders enquiry is submitted.

The API is under `/api`. Public catalogue and health endpoints are readable without an account; Admin, Operations and customer endpoints are role-protected. Unsafe requests use CSRF protection. See `config/SecurityConfiguration.java` for the definitive route rules.

## Local prerequisites and setup

Prerequisites: Java 21, Docker Desktop with Docker Compose, and PowerShell on Windows (or equivalent shell commands).

From `backend/`:

```powershell
Copy-Item .env.example .env
# Edit .env: set DB_PASSWORD and replace JWT_SECRET with a Base64-encoded random key of at least 32 bytes.
docker compose up -d db
.\mvnw.cmd spring-boot:run
```

The local Compose database uses PostgreSQL 17 and persists data in a named Docker volume. The app defaults to `jdbc:postgresql://localhost:5432/slayed_by_sharline`. Flyway applies versioned migrations at startup, and Hibernate validates the schema; Hibernate does not create or update tables. Do not point local development or tests at production.

Start the frontend separately using [frontend/README.md](../frontend/README.md). The Vite development server proxies `/api` to `http://localhost:8080` when `VITE_API_BASE_URL` is empty.

## Configuration

Set secrets in the host environment or an ignored local `.env`; never put real credentials in source control. Blank values below are optional unless the corresponding feature is enabled.

| Variable | Purpose |
| --- | --- |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | PostgreSQL connection. Local URL/user have defaults; set a local password. |
| `SERVER_PORT` | HTTP port; defaults to `8080`. Set it to the port expected by the hosting platform. |
| `JWT_SECRET` | Base64-encoded random signing key; decoded key must be at least 32 bytes. Required for JWT signing. |
| `JWT_ISSUER`, `JWT_TTL_MINUTES` | JWT issuer and access-token lifetime; defaults are `slayed-by-sharline` and 30 minutes. Persisted sessions renew after activity with a 30-minute idle timeout and a 12-hour absolute limit. |
| `CORS_ALLOWED_ORIGINS` | Comma-separated exact browser origins, without paths. Credentialed CORS rejects wildcard origins. Production defaults to the SBS Vercel origin. |
| `AUTH_COOKIE_SECURE`, `AUTH_COOKIE_SAME_SITE` | Cookie settings. The `prod` profile defaults to Secure and `SameSite=None`; local defaults are not cross-site. `None` requires Secure. |
| `GOOGLE_OAUTH_CLIENT_ID` | Google Web application client ID used by the backend to validate ID-token audience. Configure the same client ID in the frontend. No Google client secret belongs in the frontend. |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM` | SMTP configuration for customer email verification. Defaults include port 587; verification cannot be delivered without a sender and working SMTP settings. |
| `MAIL_SMTP_AUTH`, `MAIL_SMTP_STARTTLS` | SMTP authentication and STARTTLS flags; both default to `true`. |
| `APP_AUTH_EMAIL_VERIFICATION_BASE_URL` | Optional verification-page URL. Defaults to localhost outside `prod` and the SBS Vercel verification page in `prod`. |
| `PERSONAL_ORDERS_EMAIL_ENABLED` | Optional business notification after a Personal Orders enquiry commits; defaults to `false`. |
| `PERSONAL_ORDERS_NOTIFICATION_EMAIL` | Recipient for the optional enquiry notification. Required with `MAIL_HOST` and `MAIL_FROM` when notifications are enabled. |
| `IMAGE_STORAGE_BACKEND` | `local` (default) or `cloudinary`. |
| `IMAGE_STORAGE_LOCAL_PATH` | Local image directory. Production local storage requires this to point to a durable mounted directory; container-local storage is not durable. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Required when `IMAGE_STORAGE_BACKEND=cloudinary`. Keep the API secret private. |
| `CATALOGUE_SEED_ENABLED` | Seeds the development catalogue when `true`; defaults to `true` locally and `false` in `prod`. Disable it when the local database should not receive seeded products. |
| `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD` | Optional one-time bootstrap account. Set email and password together; password must be 12–128 characters. An existing matching Admin is left unchanged. |

The frontend uses `VITE_API_BASE_URL` (empty for the local Vite proxy) and `VITE_GOOGLE_OAUTH_CLIENT_ID`. Those variables belong in the frontend environment, not the backend `.env`.

### Image storage

For local development, the default is `uploads/product-images`. For hosted environments, use Cloudinary by setting `IMAGE_STORAGE_BACKEND=cloudinary` and its three credentials, or configure local storage with a persistent mount and `IMAGE_STORAGE_LOCAL_PATH`. The production startup guard refuses local storage without an explicitly configured durable path.

## Authentication and customer ordering

Customer registration requires name, email, Kenyan phone and a password of at least 12 characters. Registration creates an unverified customer account and sends a single-use verification link valid for 24 hours. The customer can sign in and browse while pending verification; placing an order requires a verified email and a valid Kenyan phone number persisted on the account. If SMTP delivery fails, registration still succeeds and the customer can request another verification email.

Login accepts `identifier` plus password; the identifier can be email or a supported Kenyan phone format (`07…`, `01…`, `254…` or `+254…`). Staff use email login. Google accounts are verified server-side and are not silently linked to an existing SBS account based on email. A Google customer without a phone number must complete their profile before ordering.

Authentication tokens are held in HttpOnly cookies, with CSRF protection for unsafe requests. Do not store access or refresh tokens in browser local storage. Admin and Operations roles remain protected by backend authorization rules.

## Personal Orders enquiries

`POST /api/personal-orders` is a public customer enquiry endpoint. It stores the request; it is not a confirmed purchase. The Admin portal can list enquiries and mark them reviewed. When `PERSONAL_ORDERS_EMAIL_ENABLED=true`, a transactional event sends a business notification after the database transaction commits. Mail delivery failure is logged; it does not turn the enquiry into a purchase or undo the stored request.

The endpoint accepts `fullName`, `phoneNumber`, `description`, and optional `email` and HTTP(S) `referenceUrl`. Successful submissions return `201 Created`; field validation errors return `400` with field-specific details.

## Tests and checks

From `backend/`:

```powershell
.\mvnw.cmd test
```

PostgreSQL integration tests are skipped unless `RUN_POSTGRES_INTEGRATION_TESTS=true`. Enable them only against a disposable local test database configured through `DB_URL`, `DB_USERNAME` and `DB_PASSWORD`; never use production data. The Cloudinary connection check is separately opt-in with the `cloudinary.integration-test` Maven system property and requires valid test credentials.

The Dockerfile packages the application with tests skipped; run the test command separately before release.

## Health and migrations

`GET /actuator/health` is exposed for hosting health checks. Migrations live in `src/main/resources/db/migration/`; add a new versioned migration for schema changes and do not edit migrations already applied to shared environments.
