# Slayed By Sharline — Frontend Development Blueprint

## 1. Brand and Product

Slayed By Sharline is a modern online fashion boutique based in Nairobi, Kenya.

The business sells only:
- Women's shoes
- Men's shoes
- Sporty footwear
- Handbags

Do not present the storefront as a women's-shoes-only business. Do not introduce clothing or unrelated fashion categories.

The regular product catalogue remains limited to these four categories. Personal Orders is a separate enquiry service for items outside the catalogue, not an expansion of the products, category pages or product filters.

The brand positioning is premium but affordable.

The frontend must communicate elegance, confidence, fashion, quality and convenience.

The initial target market is Nairobi, Kenya.

The website must support mobile, tablet and desktop screens.

## 2. Technology Stack

- React
- TypeScript
- Vite
- Tailwind CSS v4
- ESLint
- React Router for navigation
- Lucide React for icons

Use reusable components and a feature-oriented folder structure.

Keep API communication in dedicated service modules.

Use environment variables for backend API URLs.

Do not hardcode production API URLs.

## 3. Visual Identity

Design direction:
- Premium fashion editorial aesthetic.
- Clean layouts with generous whitespace.
- Elegant typography.
- Large, high-quality product images.
- Consistent spacing and alignment.
- Subtle transitions and animations.
- Professional and accessible user interface.

Suggested colour palette:

- Warm cream: #F8F5F0
- Soft beige: #E9DED2
- Deep charcoal: #222222
- Muted brown: #8B6F5A
- White: #FFFFFF
- Accent colour: selected carefully to complement the brand.

These are initial design suggestions and should be implemented through reusable design tokens.

Typography should combine an elegant display typeface for headings with a clean sans-serif for body text.

Avoid excessive gradients, excessive rounded cards and unnecessary decorative elements.

## 4. Public Storefront

### Homepage

Include:
- Announcement bar.
- Main navigation with clear access to Women's Shoes, Men's Shoes, Sporty Footwear and Handbags, plus a separate Personal Orders service link. Keep Personal Orders visually and semantically distinct from product-category links; do not treat it as a catalogue category.
- Brand logo/name.
- Search.
- Account and shopping cart icons.
- Hero section with strong fashion photography.
- Featured collections and curated shoe-and-handbag combinations.
- New arrivals.
- Popular products.
- Promotional sections.
- Brand story.
- Customer testimonials where available.
- Newsletter or contact section.
- Footer with policies and social links.

The homepage should immediately communicate what the business sells.

### Personal Orders — Separate Enquiry Service

Personal Orders lets customers request items outside the regular shoes-and-handbags catalogue. It is a service enquiry, not a new product category, product listing or checkout flow.

Provide a dedicated request form with:
- Full name.
- Phone number (required).
- Email address.
- Description of the requested item.
- Optional reference image or product URL.

On submission, the request must notify the admin through the admin dashboard and send an email notification to the business. The admin reviews the enquiry and contacts the customer by phone or email.

Make clear that submitting a request does not confirm a purchase. Pricing, availability, sourcing, shipping and delivery must be discussed and confirmed with the customer. Sharline personally arranges sourcing and shipping, then coordinates delivery after the item arrives. Initial delivery operations remain focused within Nairobi; possible expansion is for later discussion.

Do not display Personal Orders in shop-by-category cards, catalogue filters or category pages. Do not invent prices, availability, sourcing commitments, shipping terms or delivery times.

The customer-facing navigation and request form are connected to `POST /api/personal-orders`, with client-side and server-side validation, submission feedback and an explicit enquiry-not-purchase confirmation. Admins can view requests in the dashboard and mark them reviewed. Optional post-commit business email notification requires explicit SMTP/email configuration; image uploads and automatic email retry remain unimplemented. Unsafe requests obtain a CSRF token from `GET /api/auth/csrf` and send it using the header name returned by the API. In local development, Vite proxies `/api` requests to the backend; `VITE_API_BASE_URL` can be set when the frontend and API are hosted separately. The API accepts an optional HTTP(S) reference URL.

### Shop Page

Include:
- Product grid.
- Category navigation for women's shoes, men's shoes, sporty footwear and handbags.
- Search.
- Sorting.
- Price filtering.
- Audience/category filtering.
- Shoe size filtering.
- Colour filtering.
- Style filtering.
- Product availability.
- Responsive mobile filters.

### Category Pages

Separate collections for:
- Women's shoes
- Men's shoes
- Sporty footwear
- Handbags

Each category should have relevant filters. Shoes should expose applicable size, colour, style and availability options. Sporty footwear must use supplier-provided sizing conventions and must not be labelled "Unisex" on the storefront.

The shop and category routes are connected to the public category and product-list APIs. They display loading, connection-error and empty-catalogue states. Search, sorting, pagination, and category, size, colour, price and availability filters are URL-backed and sent to the API. The live Vite proxy and filtered API request have been verified against PostgreSQL. No approved real product records have been entered yet, so the empty state is expected until catalogue data is available. The sporty-footwear URL is `/shop/sporty-footwear`; `/shop/sporty-unisex` redirects to the approved slug.

### Product Details

Include:
- Multiple product images.
- Product name.
- Price in KES.
- Category: women's shoes, men's shoes, sporty footwear or handbags.
- Product description.
- Available sizes where applicable.
- Available colours.
- Stock availability.
- Quantity selector.
- Add-to-cart button.
- Wishlist action.
- Delivery information.
- Related products.

The product-detail route is connected to the product detail API and displays approved product data, image gallery controls, variant selection and the selected variant's availability. Quantity selection and add-to-bag are implemented; unavailable variants cannot be added. Wishlist and related products remain future work.

## 5. Shopping and Checkout

### Shopping Cart

Include:
- Product images.
- Product name.
- Selected size and colour.
- Quantity.
- Unit price.
- Subtotal.
- Remove item.
- Update quantity.
- Order summary.

Implemented:
- Product-detail add-to-bag, a responsive shopping bag, quantity updates/removal and a header item count.
- Guest carts persist locally with variant IDs and quantities only. Prices, line subtotals and availability are requested from the backend.
- Signed-in customer carts persist on the backend. On sign-in, guest quantities merge by variant; a merge ID prevents duplicate quantities if the request is retried.
- Ready-stock, pre-order, mixed fulfillment, stock conflicts and unavailable items are shown distinctly.

### Checkout

Include:
- Customer contact information.
- Nairobi delivery address.
- Estate and area.
- Building or landmark.
- Phone number.
- Delivery fee.
- Payment method.
- Order summary.
- Order confirmation.

The frontend must clearly distinguish pending payments from confirmed payments.

Do not claim payment success until the backend confirms it.

Phase 4 checkout is customer-account-only and collects contact details plus a Nairobi street/estate address, area and building/landmark. The backend loads the persisted customer cart, recalculates item prices and totals, validates stock and creates the order. The order is pending confirmation; ready stock is reserved and may be released by cancelling the pending order. No payment is taken in this phase.

Nairobi delivery pricing has not been agreed. Checkout displays the backend-calculated item subtotal and labels the delivery fee and final total as pending; it does not invent a delivery charge. Payment methods and payment confirmation remain Phase 6 work.

## 6. Authentication

Pages:
- Login (email or Kenyan phone number).
- Registration (email and Kenyan phone number).
- Email verification.
- Google phone completion for accounts that need an SBS phone number.

Implemented:
- Customer registration and sign-in forms with accessible validation and API error feedback. Registration collects a Kenyan phone number; login accepts email or phone.
- Registration sends an email-verification link. Customers can browse while verification is pending, but checkout requires verified email and a valid account phone number. The account portal exposes verification status and resend feedback.
- Google Sign-In is an explicit alternative. A missing phone number routes the customer to profile completion; linking Google to an existing SBS account requires authentication to that account.
- Authentication context checks `GET /api/auth/me`; browser requests include cookies, and JWTs are never stored in localStorage/sessionStorage or returned to client code.
- Registration/login/logout requests obtain a CSRF token and send it using the server-provided header name.
- The backend issues short-lived JWTs in HttpOnly cookies. Role-aware route guards protect `/account`, `/admin` and `/operations`; backend authorization remains authoritative.
- The public registration form cannot select or submit roles; registration always creates a `CUSTOMER`.
- The signed-in dashboard layouts provide a CSRF-protected sign-out action.

Not implemented: forgotten-password recovery. Customer profile editing, saved addresses and wishlist are implemented. All signed-in dashboard roles can change their password by confirming the current password; older sessions are invalidated. The customer order-history list is implemented in Phase 4. Phase 5 adds a customer overview, admin catalogue and inventory management, an order-processing queue, customer directory, Operations staff account creation and roster, and live admin and operations overviews. Operations accounts receive only the `OPERATIONS` role; the admin supplies and securely shares an initial password.

## 7. Customer Dashboard

Pages:
- Dashboard overview (authenticated account details, recent orders, order counts and links to the order history and catalogue).
- My orders (Phase 4 order-history foundation).
- Order details.
- Order tracking.
- My profile.
- Delivery addresses.
- Payment history.
- Wishlist.
- Product reviews.

Use a simple and intuitive customer layout. The overview must show only real account/order data, provide loading/error/retry and empty states, and must not imply that pending orders are paid, confirmed or in delivery.

## 8. Super Admin Dashboard

Pages:
- Overview.
- Products.
- Add/Edit Product.
- Categories.
- Inventory.
- Orders.
- Personal Orders requests: review enquiries and access customer contact details for follow-up.
- Customers.
- Payments.
- Deliveries.
- Discounts.
- Reports.
- Staff management.

The admin overview is connected to an admin-only API and shows live active, draft and inactive product counts, available ready-stock units for active variants, orders awaiting confirmation, and unreviewed Personal Orders enquiries. Admin pages manage catalogue products and variants, capture per-variant acquisition costs for future gross-margin reporting, review/mark enquiries, review the customer directory, quote Nairobi delivery fees before order confirmation, progress orders through preparation and ready-for-dispatch, and create/list Operations accounts. The Product Images page lets admins search by product name or SKU, upload and preview up to five photos, view upload progress, choose the primary photo, reorder the gallery and delete photos. Staff passwords are hashed and never returned in API responses. Verified paid-sales charts, M-Pesa and cash-on-delivery payment workflows, delivery execution and gross-profit reporting are still under development. Do not fabricate business data or use mock values in place of unavailable APIs.

## 9. Operations Dashboard

Pages:
- Overview.
- Incoming orders.
- Order processing.
- Ready for dispatch.
- Out for delivery.
- Delivered orders.
- Returns and exchanges.

Provide efficient workflows for staff handling daily orders.

The Operations overview shows live counts for orders awaiting confirmation, confirmed, in preparation and ready for dispatch. The order queue exposes customer and Nairobi delivery details and permits only sequential transitions through ready-for-dispatch. Admins must add a Nairobi delivery quote before staff can confirm an order. Dispatch, delivery execution, returns and payments remain unimplemented.

## 10. Frontend Architecture

Use a maintainable structure similar to:

src/
├── assets/
├── components/
│   ├── common/
│   ├── layout/
│   ├── navigation/
│   ├── products/
│   └── forms/
├── features/
│   ├── auth/
│   ├── products/
│   ├── cart/
│   ├── orders/
│   ├── personal-orders/
│   ├── customer/
│   ├── admin/
│   └── operations/
├── layouts/
├── pages/
│   ├── storefront/
│   ├── customer/
│   ├── admin/
│   └── operations/
├── routes/
├── services/
├── hooks/
├── types/
├── utils/
├── App.tsx
└── main.tsx

The exact structure may be adjusted when justified.

## 11. Frontend Engineering Standards

- Use TypeScript strictly.
- Avoid unnecessary use of `any`.
- Build reusable components.
- Use semantic HTML.
- Ensure accessibility.
- Implement responsive layouts.
- Handle loading, empty and error states.
- Keep components focused and maintainable.
- Avoid duplicated logic.
- Use consistent naming conventions.
- Keep API calls outside presentation components.
- Do not expose secrets in frontend code.
- Test important user interactions.
- Do not create unnecessary dependencies.

## 12. Development Phases

The frontend follows the aligned seven-phase project roadmap.

Phase 1: Foundation and design system
- Design system and global styles.
- Routing, shared layouts and navigation.

Phase 2: Storefront and product catalogue
- Homepage.
- Product catalogue and category pages, including search, sorting and filters.
- Product-detail and curated shoe-and-handbag combination pages.
- Coordinate catalogue interfaces with the backend product, category, image, variant and inventory APIs.

Phase 3: Authentication, users and customer accounts
- Customer registration with Kenyan phone numbers, email verification, email-or-phone login, Google Sign-In and persisted renewable sessions with CSRF protection.
- Authentication-aware routes and role-aware interfaces, backed by server-side role checks.
- Customer profile and address editing through authenticated APIs. Checkout requires a verified email and valid account phone number.

Phase 4: Cart, checkout and order management
- Product-detail add-to-bag and persisted guest/customer carts.
- Authenticated Nairobi checkout and server-authoritative order creation.
- Customer order history and cancellation of pending orders.
- Delivery fee/final total remain pending until business pricing is agreed; payments remain Phase 6.

Phase 5: Dashboards and operations
- Customer dashboard (account overview and Phase 4 order history).
- Super Admin dashboard with live overview, product/variant and inventory management, order processing, customer directory, and Operations staff account creation/roster.
- Operations dashboard with live fulfilment-stage counts and the order workflow through ready-for-dispatch.
- Self-service password changes with prior-session invalidation, admin Personal Orders inbox/review status, SMTP-configurable business email notification, variant cost capture and admin-entered delivery quotes are Phase 6 foundations.
- M-Pesa callback verification, cash-on-delivery collection, delivery execution, paid-sales charts, gross-profit analytics and customer order activity reporting remain in progress. Gross profit must use captured item costs and verified paid order data; payment fees and overheads are excluded until captured.

Phase 6: Payments, delivery and notifications
- Backend integration for payment and delivery workflows.
- Order tracking and customer notifications.

Phase 7: Testing, accessibility, performance and deployment
- Responsive and accessibility testing.
- Performance optimisation.
- Production preparation and deployment.

Personal Orders remains a separate cross-cutting enquiry service, not a catalogue category or order. The storefront form and initial request API are implemented; admin review, business email notification and image uploads remain outstanding and require separate sequencing. Phase 6 notification work does not automatically include Personal Orders business notifications.

## 13. Motion & Interaction Design Direction

### Overall motion philosophy

Slayed By Sharline should have an immersive, modern fashion-editorial experience.

Motion should feel:
- Elegant and fluid.
- Premium and refined.
- Natural rather than excessive.
- Purposeful and connected to visual storytelling.
- Consistent with the soft-luxury brand identity.

Do not apply generic animations to every element.

### Preferred animation technologies

The preferred direction is:
- GSAP for advanced animation.
- GSAP ScrollTrigger for scroll-driven storytelling.
- CSS transitions for lightweight interactions.
- Three.js or React Three Fiber only when a genuinely useful 3D experience is identified.

Do not install these dependencies yet.

### Motion opportunities

**Homepage hero**
- Elegant image reveals.
- Smooth headline and CTA entrances.
- Subtle movement within campaign photography.

**Scrolling experience**
- Scroll-triggered section reveals.
- Smooth transitions between editorial sections.
- Carefully controlled image movement and layering.

**Product presentation**
- Refined image transitions.
- Subtle hover effects.
- Product image changes where alternative images are available.

**Curated combinations**
- Coordinated shoe and handbag image reveals.
- Elegant transitions between individual products and complete combinations.
- Distinctive presentation for combo offers.

**Navigation and shopping**
- Smooth mobile navigation drawer.
- Refined dropdown transitions.
- Feedback when adding products to the shopping bag.
- Clear loading and interaction states.

### Performance and accessibility

- Respect `prefers-reduced-motion`.
- Avoid unnecessary animation on mobile.
- Prevent layout shifts.
- Keep scrolling smooth.
- Clean up GSAP timelines and ScrollTriggers when components unmount.
- Ensure animations never prevent users from accessing content or completing purchases.

### Creative inspiration

The following websites are being explored for inspiration:
- More Kollektion
- Step In Style Kenya
- City Walk Africa

Additional references, screenshots and recordings will be reviewed as research continues.

Treat these websites as inspiration, not templates to copy.

## 14. GPS Delivery Location & Distance Functionality

### Overall objective

Customers should eventually be able to provide their delivery location using their device's GPS when placing an order.

The system should use the captured location to help calculate the distance between the customer's delivery location and the dispatch location.

This future functionality should support:
- Delivery distance estimation.
- Delivery fee calculation.
- Delivery eligibility checks.
- Better delivery planning.
- Operations order management.

### Customer checkout experience

During checkout, customers should be able to:
- Enter their delivery address manually.
- Optionally use a button such as "Use my current location".
- Grant permission for the browser to access their device location.
- Capture latitude and longitude.
- See a confirmation that their location was captured successfully.
- Correct or update their delivery address.

GPS sharing must be optional. Customers must remain able to complete delivery details manually if they decline location permission.

### No map interface

The customer storefront and dashboards must not include interactive maps or map displays as part of this feature.

Do not introduce:
- Google Maps visual interfaces.
- Mapbox visual interfaces.
- Interactive map pins.
- Map-based delivery dashboards.
- Map widgets.

The intended experience is a simple address form with optional GPS capture.

The system can store coordinates and calculate distances in the background without displaying a map.

### Distance calculation

The system should calculate the distance between:
- The customer's confirmed delivery coordinates.
- The configured dispatch location coordinates.

The system should distinguish between:
- Straight-line distance calculated from GPS coordinates.
- Road distance calculated using a routing service, if it is later determined to be necessary.

Do not assume straight-line distance is equivalent to actual rider travel distance.

Straight-line distance may initially be investigated as a basic estimate. Road-distance functionality must be evaluated separately.

Do not choose a paid location provider or install a mapping dependency without discussion.

### Delivery pricing and eligibility

The future system should support configurable delivery rules, including:
- Delivery zones.
- Distance-based delivery charges.
- Minimum and maximum delivery distances.
- Locations currently served.
- Special delivery arrangements.

Delivery charges must be calculated and validated by the backend, not trusted from frontend calculations alone.

Do not invent final delivery prices or zones. These must be agreed upon separately.

### Operations dashboard

Operations staff should eventually be able to see:
- Customer delivery address.
- Captured delivery coordinates where available.
- Estimated distance from the configured dispatch location.
- Delivery zone or eligibility status.
- Delivery fee.
- Delivery status.

Coordinates must only be accessible to authorised staff who need them to fulfil deliveries.

### Privacy and reliability

- Request GPS permission only when the customer chooses to share their location.
- Do not continuously track customers.
- Do not collect location in the background.
- Allow manual address entry.
- Validate coordinates.
- Handle denied permissions and unavailable GPS gracefully.
- Protect delivery coordinates as personal information.
- Store only the location information necessary to fulfil orders.
- Do not expose customer coordinates publicly.

### Technical considerations

The browser Geolocation API may be considered for capturing coordinates after customer permission.

The backend will be responsible for:
- Validating coordinates.
- Storing delivery location data.
- Calculating or validating distance.
- Applying delivery eligibility and pricing rules.

The implementation must remain compatible with the existing React, TypeScript and Spring Boot architecture.

Do not implement this functionality yet.

## 15. Important Instructions

Build incrementally.

Do not generate the entire frontend in one response.

Inspect existing files before editing.

Do not overwrite working configurations without inspecting them.

Do not invent backend endpoints. Coordinate with the backend implementation.

Use mock data only when clearly identified as temporary.

Maintain one consistent design system across all interfaces.

Prioritise the customer shopping experience before building complex dashboard functionality.

Explain architectural decisions and wait for approval before major changes.
