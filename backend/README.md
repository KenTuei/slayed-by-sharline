# Slayed By Sharline Backend

Spring Boot REST API using Java 21, Maven, PostgreSQL and Flyway migrations.

## Local setup

Prerequisites:
- Java 21
- Docker Desktop with the Linux container engine running

From `backend/`, create a local environment file and set a non-production development password:

```powershell
Copy-Item .env.example .env
```

Start PostgreSQL:

```powershell
docker compose up -d db
```

Set the database connection for the Spring Boot process in the same PowerShell session:

```powershell
$env:DB_URL = 'jdbc:postgresql://localhost:5432/slayed_by_sharline'
$env:DB_USERNAME = 'slayed_by_sharline'
$env:DB_PASSWORD = '<the DB_PASSWORD value from .env>'
```

Run tests and start the API:

```powershell
.\mvnw.cmd test
.\mvnw.cmd spring-boot:run
```

Flyway applies versioned migrations on startup. Hibernate validates the database schema against the mapped entities; it does not create or update tables.

## Personal Orders request API

`POST /api/personal-orders` accepts a JSON enquiry and stores it in `personal_order_requests`.

```json
{
  "fullName": "Amina Customer",
  "phoneNumber": "+254700000000",
  "email": "amina@example.com",
  "description": "A tan leather shoulder bag",
  "referenceUrl": "https://example.com/product"
}
```

`phoneNumber`, `fullName` and `description` are required. Email and reference URL are optional. Reference URLs must use HTTP or HTTPS.

A valid request returns `201 Created` with a message confirming receipt and clarifying that the enquiry is not a confirmed purchase. Invalid fields return `400 Bad Request` with field-level errors.

The endpoint does not implement image uploads, request status, admin management or email notifications. It is intentionally public for customer submissions; other API routes are denied until explicitly configured.

The health endpoint is available at `GET /actuator/health`.
