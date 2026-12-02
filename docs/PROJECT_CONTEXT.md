# Slayed By Sharline — Project Context

## 1. Project Overview

Slayed By Sharline is an online fashion ecommerce platform based in Nairobi, Kenya.

The business sells shoes and handbags through an online storefront.

The launch product scope is limited to:
- Women's shoes
- Men's shoes
- Unisex sporty footwear
- Handbags

Slayed By Sharline does not sell clothing or unrelated fashion categories at launch.

The objective is to create a professional, attractive, secure and scalable ecommerce platform that supports customers, the business owner and operations staff.

The initial business focus is local sales and deliveries within Nairobi.

This is a real business application, not a demonstration project. Prioritise reliability, usability, security, maintainability and a good customer experience.

## 2. Business Scope

Initial product categories:
- Women's shoes
- Men's shoes
- Unisex sporty footwear
- Handbags

The platform must preserve the distinction between women's, men's and unisex footwear where it affects shopping, sizing, filtering or editorial presentation.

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

Personal Orders is a separate service for customers requesting items outside the regular catalogue. It does not expand the catalogue, which remains limited to women's shoes, men's shoes, unisex sporty footwear and handbags.

- Provide a separate Personal Orders link in the main storefront navigation; do not present it as a product category or include it in catalogue filters.
- The request form collects the customer's full name, phone number, email address and a description of the requested item. Phone number is required. Customers may optionally provide a reference image or product URL.
- Submitting the form creates an enquiry, not an order or confirmed purchase.
- Pricing, availability, sourcing, shipping and delivery must be discussed with and confirmed by the customer before any purchase is agreed.
- Sharline personally arranges sourcing and shipping, then coordinates delivery once the item arrives.
- Initial delivery operations remain focused within Nairobi. Any expansion must be discussed separately.
- Notify the admin through the admin dashboard and send an email notification to the business when a request is submitted. The admin reviews requests and contacts customers by phone or email.

Do not imply that an enquiry confirms availability, price, purchase, shipping or delivery. Request records must remain distinct from catalogue products and confirmed orders. The implementation sequence and any detailed request lifecycle remain to be planned.

Current frontend status: the Personal Orders navigation link and request form are implemented with client-side validation and a mock confirmation. Submissions are not saved or sent. The backend API, admin request management and business email notification remain unimplemented.

## 3. Technology Stack

Frontend:
- React
- TypeScript
- Vite
- Tailwind CSS v4
- ESLint

Backend:
- Java
- Spring Boot
- Spring Web
- Spring Data JPA
- Spring Security
- Bean Validation
- Maven

Database:
- PostgreSQL

Persistence:
- Hibernate / JPA

Authentication:
- Spring Security
- JWT-based authentication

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
- Product search
- Filtering by category, size, colour and price
- Product details
- Product image galleries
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

Build incrementally in phases.

Phase 1: Project foundation
- Frontend structure.
- Spring Boot project.
- PostgreSQL connection.
- Environment configuration.
- Basic API health check.

Phase 2: Authentication and users
- Registration.
- Login.
- JWT authentication.
- Role-based access.

Phase 3: Product catalogue
- Categories.
- Products.
- Product images.
- Variants.
- Inventory.

Phase 4: Customer shopping
- Storefront.
- Product details.
- Shopping cart.
- Checkout.

Phase 5: Order management
- Order creation.
- Order processing.
- Stock updates.
- Order history.

Phase 6: Dashboards
- Super Admin.
- Operations.
- Customer.

Phase 7: Payments and deliveries
- Payment integration.
- Delivery management.
- Customer notifications.

Phase 8: Testing and deployment
- Backend tests.
- Frontend tests.
- Security checks.
- Production configuration.
- Deployment.

Personal Orders is an agreed, planned cross-cutting feature requiring a storefront enquiry flow, admin review and business email notification. Its implementation phase and sequencing have not yet been assigned. Preserve the existing roadmap until that sequencing is agreed; do not model an enquiry as a catalogue item or order.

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
- Vite + React + TypeScript scaffold created.
- ESLint selected.
- Tailwind CSS v4 installation and configuration are in progress.
- Development server runs at http://localhost:5173.

Backend:
- Not yet initialised.
- Spring Boot and Java will be used.
- PostgreSQL will be the database.

Deployment:
- Not yet configured.
- No domain will be purchased until the website is ready for deployment.

## 14. Immediate Next Task

Focus on setting up the Spring Boot backend.

Before writing code:
1. Inspect the existing repository structure.
2. Check the installed Java and Maven versions.
3. Recommend an appropriate Spring Boot version compatible with the installed Java version.
4. Create the initial Spring Boot project in the existing backend/ directory.
5. Configure PostgreSQL support.
6. Create a basic health-check endpoint.
7. Explain each major dependency and configuration.

Do not start building all business modules yet. First establish a clean, working backend foundation.