# Slayed By Sharline — Project Context

## 1. Project Overview

Slayed By Sharline is an online fashion ecommerce platform based in Nairobi, Kenya.

The business sells shoes and handbags through an online storefront.

The launch product scope is limited to:
- Women's shoes
- Men's shoes
- Sporty footwear
- Handbags

Slayed By Sharline does not sell clothing or unrelated fashion categories at launch.

The objective is to create a professional, attractive, secure and scalable ecommerce platform that supports customers, the business owner and operations staff.

The initial business focus is local sales and deliveries within Nairobi.

This is a real business application, not a demonstration project. Prioritise reliability, usability, security, maintainability and a good customer experience.

## 2. Business Scope

Initial product categories:
- Women's shoes
- Men's shoes
- Sporty footwear
- Handbags

Keep women's and men's shoes as separate categories. Sporty footwear is its own category and must not be labelled or marketed as "Unisex" on the storefront.

Initial market:
- Nairobi, Kenya

Sales model:
- Ready-stock products.
- Pre-orders may be supported where appropriate, with clear availability and delivery expectations.

Initial delivery coverage:
- Nairobi only.

Business model:
- Online-only boutique.
- No physical retail shop at launch.

Brand positioning:
- Premium but affordable.
- Fashionable, modern and trustworthy.
- A clean, elegant and visually appealing shopping experience.

Do not prioritise China import management, supplier management or international shipping in the initial development scope. These can be considered in future versions.

### Personal Orders — Separate Enquiry Service

Personal Orders is a separate service for customers requesting items outside the regular catalogue. It does not expand the catalogue, which remains limited to women's shoes, men's shoes, sporty footwear and handbags.

- Provide a separate Personal Orders link in the main storefront navigation; do not present it as a product category or include it in catalogue filters.
- The request form collects the customer's full name, phone number, email address and a description of the requested item. Phone number is required. Customers may optionally provide a reference image or product URL.
- Submitting the form creates an enquiry, not an order or confirmed purchase.
- Pricing, availability, sourcing, shipping and delivery must be discussed with and confirmed by the customer before any purchase is agreed.
- Sharline personally arranges sourcing and shipping, then coordinates delivery once the item arrives.
- Initial delivery operations remain focused within Nairobi. Any expansion must be discussed separately.
- Notify the admin through the admin dashboard and send an email notification to the business when a request is submitted. The admin reviews requests and contacts customers by phone or email.

Do not imply that an enquiry confirms availability, price, purchase, shipping or delivery. Request records must remain distinct from catalogue products and confirmed orders. The initial backend increment provides enquiry submission and persistence; further workflow and operations must be planned separately.

Current status: the Personal Orders navigation link and request form are connected to the validated `POST /api/personal-orders` endpoint. Enquiries are stored in PostgreSQL, appear in the admin inbox, and admins can mark them reviewed. SMTP email is optional and is sent after the enquiry transaction commits when explicitly enabled and configured; image uploads and retries are not implemented.

To enable business email, add `PERSONAL_ORDERS_EMAIL_ENABLED=true`, `PERSONAL_ORDERS_NOTIFICATION_EMAIL`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, and `MAIL_FROM` to ignored local configuration or the deployment secret manager. Keep credential values private. SMTP is disabled by default; enabling it without the required host, recipient and sender configuration prevents application startup.

## 3. Technology Stack

Frontend:
- React
- TypeScript
- Vite
- Tailwind CSS v4
- ESLint

Backend:
- Java
- Spring Boot 4.2.0 (Java 21)
- Spring Web
- Spring Data JPA
- Spring Security
- Bean Validation
- Maven
- Flyway database migrations

Database:
- PostgreSQL

Persistence:
- Hibernate / JPA

Authentication:
- Spring Security
- JWT-based authentication

The Phase 3 authentication implementation uses short-lived HS256 access JWTs in `HttpOnly`, `SameSite=Lax` cookies. CSRF protection uses a readable `XSRF-TOKEN` cookie and a server-provided request-header name. The API remains stateless; the JWT is never returned in JSON or stored in browser web storage. Production must activate the `prod` profile (or set `AUTH_COOKIE_SECURE=true`) and provide an environment-specific Base64 signing key.

Version control:
- Git and GitHub

The frontend and backend must communicate through REST APIs using JSON.

Do not introduce additional frameworks or dependencies without explaining why they are needed.

## 4. Application Interfaces

### A. Public Storefront

Accessible to everyone, including visitors who do not have accounts.

Features:
- Homepage
- Separate Personal Orders service link and enquiry form; this is not a product category
- Product catalogue
- Product categories
- Product search, sorting and filtering by category, size, colour, price and availability
- Product details
- Product image galleries
- Curated shoe-and-handbag combinations
- Shopping cart
- Checkout
- Customer registration and login
- Contact and customer support information
- Delivery information
- Returns and exchange policy

### B. Super Admin Dashboard

For the business owner.

Features:
- Dashboard overview
- Product management
- Product categories
- Product images
- Product variants such as size and colour
- Pricing management
- Inventory management
- Order management
- Personal Orders enquiry review and customer follow-up
- Customer management
- Payment monitoring
- Delivery management
- Discounts and promotions
- Sales and revenue reports
- Staff management

### C. Operations Dashboard

For staff responsible for daily order fulfilment.

Features:
- View incoming orders
- Confirm and process orders
- Check stock availability
- Prepare and package orders
- Update order statuses
- Assign deliveries
- Update delivery progress
- Handle customer enquiries
- Manage returns and exchanges

Staff must not have unrestricted access to administrative functions.

### D. Customer Dashboard

For registered customers.

Features:
- Customer profile
- Order history
- Order tracking
- Delivery addresses
- Payment history
- Wishlist
- Product reviews
- Account management

## 5. Core Backend Modules

Organise the Spring Boot backend into clearly separated modules or packages:

- authentication
- users
- products
- categories
- inventory
- cart
- orders
- payments
- deliveries
- reviews
- promotions
- dashboard
- common

Use a maintainable layered architecture:

Controller → Service → Repository → Database

Responsibilities:

Controllers:
- Handle HTTP requests and responses.
- Validate incoming requests.
- Delegate business logic to services.

Services:
- Contain business rules and application logic.
- Manage transactions.
- Coordinate operations across repositories.

Repositories:
- Handle database persistence using Spring Data JPA.

Entities:
- Represent persistent database records.

DTOs:
- Separate API request and response models from database entities.

Security:
- Protect private endpoints.
- Enforce role-based access control.

Use appropriate exception handling and consistent API responses.

## 6. Initial Database Entities

Plan the database around these entities:

- User
- Role
- Address
- Category
- Product
- ProductImage
- ProductVariant
- Inventory
- Cart
- CartItem
- Order
- OrderItem
- Payment
- Delivery
- Review
- Wishlist
- WishlistItem
- Promotion

Use proper primary keys, foreign keys, constraints, timestamps and indexes.

Product variants must support different sizes and colours.

For example, a shoe in size 40 and the same shoe in size 42 must have separately tracked stock.

Do not store multiple unrelated product variants in a single unstructured field.

Use appropriate decimal precision for monetary values.

The currency for the initial Kenyan market is KES.

Personal Orders enquiries, if implemented, must be represented separately from Products and Orders. The request record and its lifecycle remain future design work; an enquiry must not be treated as a confirmed purchase.

## 7. Order and Delivery Workflow

A typical customer journey:

1. Customer browses products.
2. Customer selects a product and variant.
3. Customer adds the item to the shopping cart.
4. Customer proceeds to checkout.
5. Customer provides delivery details.
6. Customer selects an available payment method.
7. The system creates and tracks the order.
8. Admin or operations staff process the order.
9. Order is prepared and dispatched.
10. Delivery progress is updated.
11. Customer receives the order.

Use clear order statuses, for example:

- PENDING
- CONFIRMED
- PROCESSING
- READY_FOR_DISPATCH
- OUT_FOR_DELIVERY
- DELIVERED
- CANCELLED

Use a separate delivery status where necessary.

Prevent customers from ordering unavailable stock.

Use database transactions when creating orders and updating inventory.

Design payment processing to safely handle duplicate callbacks and failed transactions.

## 8. Payment Architecture

The Kenyan market requires convenient payment methods.

Potential payment methods:
- M-Pesa
- Card payments
- Cash on delivery, where supported by the business

M-Pesa integration can use Safaricom Daraja.

Card processing will use an appropriate supported payment provider.

Do not pretend a payment has succeeded based only on a frontend response.

Verify payment confirmations on the backend.

For the initial development stages, payment integration can use a safe development or mock implementation clearly separated from production payment processing.

Never store card details or sensitive payment credentials directly.

## 9. Security Requirements

Implement:
- Password hashing using an appropriate secure algorithm.
- JWT authentication.
- Role-based authorisation.
- Input validation.
- Secure error handling.
- Environment-based secrets.
- CORS configuration.
- Protection against unauthorised resource access.
- Secure payment callback verification.

Authentication/account implementation notes:
- Public registration requires full name, email, a valid Kenyan phone number and a password; it creates `CUSTOMER` accounts only and does not accept roles. New accounts remain email-unverified until a single-use, expiring verification token is confirmed. Existing accounts are not automatically verified.
- Login accepts an email or Kenyan phone number as `identifier`; staff continue using email. Google Sign-In validates the ID token on the backend and does not silently link an existing account by matching email.
- Customers may browse before email verification, but order placement requires persisted email verification and a valid Kenyan phone number.
- `SBS-AUTH` is HttpOnly and scoped to `/api`; `SBS-REFRESH` is HttpOnly and scoped to `/api/auth`. Production defaults to Secure and SameSite None for the deployed cross-origin storefront/API; local development defaults to SameSite Lax. Persisted sessions renew after activity with a 30-minute idle limit and a 12-hour absolute limit.
- CSRF protection covers unsafe API methods, including Personal Orders submissions. The frontend fetches the CSRF token before unsafe requests.
- Passwords use Spring Security's PBKDF2 encoder. Public registration requires at least 12 characters.
- An initial ADMIN can be provisioned once through `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD`. The bootstrap refuses to promote an existing non-admin account. Remove the bootstrap credentials after creating the account.
- Configure `JWT_SECRET` as a Base64-encoded random key of at least 32 bytes. Keep it in ignored local configuration or the deployment secret manager; never commit it.
- Configure `CORS_ALLOWED_ORIGINS` only when the deployed frontend is on a different origin. Local Vite requests use the same-origin `/api` proxy.

Initial roles:

- ADMIN
- OPERATIONS
- CUSTOMER

Customers must only access their own personal information and orders.

Operations staff must only access the functions assigned to their role.

## 10. Frontend Development Guidelines

Use reusable React components.

Organise the frontend into clear areas:
- components
- pages
- layouts
- features
- services
- hooks
- types
- contexts or state management
- assets

Use TypeScript types and interfaces.

Keep API communication separate from presentation components.

Build responsive layouts for desktop, tablet and mobile.

The visual identity should feel like a modern fashion boutique.

Avoid generic-looking ecommerce templates.

Prioritise:
- Excellent product photography.
- Clean typography.
- Elegant layouts.
- Easy navigation.
- Clear pricing.
- Strong calls to action.
- Smooth shopping and checkout experiences.

## 11. Development Strategy

Build incrementally in the following aligned seven-phase roadmap.

Phase 1: Foundation and design system
- Frontend structure, shared styles, design tokens, routing, layouts and navigation.
- Spring Boot project, PostgreSQL configuration, environment setup and API health check.

Phase 2: Storefront and product catalogue
- Homepage and public storefront.
- Product catalogue, categories, search and filtering.
- Product images, variants and inventory data/APIs to support browsing.
- Category pages and product details using approved product information and photography.

Phase 3: Authentication, users and customer accounts
- User and role models.
- Registration and login.
- Secure password hashing and JWT authentication.
- Role-based access control.
- Customer account profile foundations.

Phase 4: Cart, checkout and order management
- Shopping cart and checkout.
- Order creation and processing.
- Stock updates and order history.

Phase 5: Dashboards and operations
- Customer dashboard.
- Super Admin dashboard.
- Operations dashboard and fulfilment workflows.
- Product, inventory, order, customer and staff management, as appropriate to each role.

Phase 6: Payments, delivery and notifications
- Payment integration and verified payment callbacks.
- Delivery management and customer notifications.

Phase 7: Testing, accessibility, performance and deployment
- Backend and frontend tests.
- Security checks and responsive/accessibility validation.
- Performance optimisation.
- Production configuration and deployment.

Personal Orders remains a separate cross-cutting enquiry service, not a catalogue category, product or confirmed order. Its storefront form and initial persistence endpoint are implemented; admin review, business email notifications and image uploads remain outstanding and must be sequenced as separate feature work. The presence of notifications in Phase 6 does not by itself complete Personal Orders notifications.

## 12. Important Development Rules

- Do not build the entire application in one step.
- Inspect existing files before editing them.
- Do not overwrite working code without first understanding it.
- Explain important architectural decisions.
- Use clean, readable and maintainable code.
- Avoid unnecessary dependencies.
- Do not introduce microservices; start with a modular monolithic backend.
- Never hardcode passwords, API keys or secrets.
- Write meaningful tests for important business logic.
- Keep development, testing and production configurations separate.
- Use database migrations rather than relying on automatic schema changes in production.
- Do not assume features are implemented when they are only planned.
- Ask before making major architectural changes.

## 13. Current Project Status

Repository:
https://github.com/KenTuei/slayed-by-sharline

Repository name:
slayed-by-sharline

Default branch:
main

Current structure:

slayed-by-sharline/
├── backend/
├── docs/
├── frontend/
├── .gitignore
└── README.md

Frontend:
- Vite + React + TypeScript application with ESLint and Tailwind CSS v4.
- Development server runs at http://localhost:5173.
- Homepage, shared storefront layout, category navigation and Personal Orders form are implemented.
- Shop and category pages call the public catalogue APIs and provide loading, error and empty states.
- The sporty-footwear route uses `/shop/sporty-footwear`; the previous `/shop/sporty-unisex` URL redirects to it.
- Shop and category pages support URL-backed search, sorting, pagination, and category, size, colour, price and availability filters.
- Product-detail pages show API-provided product information, image galleries, and variant availability. Curated combinations have a dedicated API-backed page.
- Admins can manage up to five product photographs per product from `/admin/products/images`; uploads are validated, stored locally for development or in Cloudinary/persistent storage for production, and returned through the existing catalogue APIs.
- The catalogue database currently contains categories but no approved real products, so product and combination pages show their empty states unless data is added.

Backend:
- Spring Boot 4.2.0 / Java 21 Maven project initialized in `backend/`.
- PostgreSQL connection settings are environment-driven; a local Docker Compose database service is provided.
- PostgreSQL connectivity and Flyway migrations have been verified against PostgreSQL.
- Personal Orders submissions are validated and persisted through `POST /api/personal-orders`.
- The catalogue schema and four launch categories are managed by Flyway. Public read APIs provide categories, paginated product listings, product details and curated combinations.
- Public product-list APIs support search, sorting, pagination, and category, size, colour, price and availability filters. Controller and service tests cover request forwarding and invalid filter/sort inputs.
- Flyway migrations V3-V5 create normalized customer accounts, persisted customer carts and orders, and idempotent guest-cart merge records without modifying the earlier catalogue migrations.
- Authentication includes customer registration with Kenyan phone and email verification, email-or-phone customer login, Google Sign-In with explicit account linking, HttpOnly access/refresh cookies, CSRF, persisted activity-based sessions, initial admin provisioning and role-based API access. PostgreSQL integration coverage exercises registration, sign-in, `/me`, logout, password/session revocation, and CSRF-protected requests.
- Signed-in customers, admins and Operations staff can change their passwords after confirming their current password. Auth-versioned JWT validation revokes older sessions, and a fresh cookie keeps the active session signed in.
- Flyway V7 adds JWT auth-version tracking, V8 adds Personal Orders review state, and V9 adds variant acquisition costs plus order-item cost snapshots. Historical order items have no cost snapshot and must not be used to calculate gross profit.
- Customer carts persist per account. Guest carts persist in browser storage with variant IDs and quantities only; the backend supplies current prices and availability, then merges a guest cart into the signed-in customer cart once.
- Cart and order APIs derive prices from current product variants. Order creation locks and validates stock transactionally, reserves ready-stock quantities, permits pre-orders only when enabled for that variant, and stores order-item price snapshots.
- Customers can submit orders with Nairobi contact and delivery details and view or cancel their own pending orders. Cancelling a pending order restores its ready-stock reservation.
- Until Nairobi delivery pricing is agreed, orders record the server-calculated item subtotal while delivery fee and final order total remain unset. Checkout does not take payment; payment integration remains Phase 6 work.
- The Phase 4 PostgreSQL integration test verifies cart merging, current-price calculation, pre-order handling, stock reservation and release, and customer-scoped order history.
- Phase 5 dashboard and operations foundations are implemented: the customer overview and order history; admin live catalogue, inventory and pending-order metrics; admin product/variant and ready-stock management; the customer directory; an order queue progressing through confirmation, preparation and ready-for-dispatch; Operations stage counts; and admin creation/listing of Operations accounts. Staff passwords are hashed and never returned; admins provide initial passwords and must share them securely. Customer profile/address editing, wishlist, staff password reset/deactivation, dispatch/delivery, payment and related notifications remain unimplemented.
- Phase 6 is underway: all signed-in roles can change passwords after confirming the current password; an auth-version claim invalidates their existing sessions and the active session receives a refreshed cookie. Admins can view and mark Personal Orders enquiries reviewed; the admin overview counts unreviewed requests. Optional business email is sent after enquiry persistence when SMTP/email settings are configured through environment variables. Admins can enter per-variant acquisition costs (snapshotted onto new order lines) and quote Nairobi delivery fees before order confirmation. M-Pesa/COD processing, verified revenue/profit charts, delivery execution and customer activity reporting are still pending.
- Configure local backend secrets in the ignored `backend/.env`; Spring loads it when present. Do not copy real values into tracked files.
- Live HTTP checks confirmed Spring Boot health, all four categories and filtered product-list responses through the Vite development proxy to PostgreSQL.
- Catalogue APIs currently have no approved real product records to return.
- Admin Personal Orders review and optional SMTP notifications are implemented; delivery retries and reference image uploads remain outstanding.

Deployment:
- Not yet configured.
- No domain will be purchased until the website is ready for deployment.

## 14. Next Implementation Increment

Phases 2–5 are implemented. Phase 6 is underway: dashboard password changes with session revocation, an admin Personal Orders inbox and review status, optional SMTP notifications, per-variant cost capture/order-time cost snapshots, and admin-entered Nairobi delivery fees before order confirmation are in place. M-Pesa/COD payment processing, delivery execution, paid-sales/monthly-best-seller analytics, and gross-profit reporting remain to be implemented. Profit reporting must use verified paid orders and captured costs; exclude transaction fees and overheads unless separately captured. The storefront remains empty until approved product information and photography are supplied; do not invent products, prices, sizes, colours or stock. Personal Orders remain distinct from catalogue products and confirmed orders.
