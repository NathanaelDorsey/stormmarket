# Storm Market Glossary

A plain-language reference for the terms, acronyms, and domain concepts used across the StormMarket codebase, specs, and documentation.

Intended for onboarding new contributors, AI agents, and anyone who needs to decode the project's ubiquitous language. Source of truth for technical terms lives in `specs/product/GLOSSARY_LATEST.yaml`; this Markdown file is the human-readable rendering plus extended domain definitions.

---

## How to use this glossary

- **New to the project?** Read the [Domain Concepts](#domain-concepts) section first — it explains the e-commerce model the API serves.
- **Reading code or specs?** Look up acronyms and architectural patterns in the relevant section.
- **Writing docs or code?** Use the canonical terms here so identifiers stay searchable and consistent (see `write-discoverable-code`).
- **Missing a term?** Add it here and update `specs/product/GLOSSARY_LATEST.yaml` to match.

---

## Domain Concepts (e-commerce model)

| Term | Definition |
|------|------------|
| **Product** | A sellable item in the catalog. Has a name, price, description, category, stock level, and active/inactive state. Publicly readable; admin-managed for writes. |
| **Category** | A grouping for products (e.g., Electronics, Clothing, Books). Products belong to one category. Publicly readable; admin-managed for writes. |
| **Cart** | A per-user shopping basket holding cart items with quantities. Supports add, update quantity, remove, clear, coupon apply/remove, and totals. |
| **Cart Item** | A line entry in a cart: one product plus a requested quantity. Bound by stock limits and a per-cart distinct-item cap (50). |
| **Order** | A placed, persisted purchase created from a cart at checkout. Has a status lifecycle (PENDING → CONFIRMED → SHIPPED → DELIVERED, or CANCELLED), snapshots line items and pricing, and records applied coupon discounts. |
| **Order Item** | A line entry on an order: product, unit price, quantity, and subtotal. Snapshot taken at order placement so historical prices are preserved. |
| **Payment** | A payment record tied to an order and intent ID. Lifecycle: PENDING → AUTHORIZED → CAPTURED/REFUNDED/FAILED. Capture triggers stock deduction; refund triggers stock restoration. |
| **Coupon** | A discount code (e.g., WELCOME10, SAVE20) with a value, usage limit, expiry, and active flag. Validated against the cart at apply time; usage count incremented on payment capture. |
| **User** | An account with a username, Argon2-hashed password, active/inactive status, and a role (USER or ADMIN). |
| **Role** | A user's authority level. `USER` grants cart/order access; `ADMIN` grants catalog and user management. Mapped to Spring Security `ROLE_*` authorities. |
| **Stock** | The available quantity of a product. Decremented when stock is captured (payment), incremented on refund/cancellation. |
| **Reserved Stock** | Quantity held while a customer pays (reserve → capture flow). Prevents oversell under concurrency without distributed locks. |
| **Checkout** | The flow that converts a cart into an order: validates stock, creates order items, snapshots discounts, creates a pending payment, and clears the cart. |
| **Guest Checkout** | A checkout path for unauthenticated users (requires a guest request; distinct from authenticated checkout). |

---

## Architecture & Design Patterns

| Term | Definition |
|------|------------|
| **Layered Architecture** | Requests flow Controller → Service → Repository → database. Each layer has a single responsibility and depends only on layers below it. |
| **Package-per-Domain** | Code is organized by business domain (`auth`, `cart`, `category`, `order`, `payment`, `product`, `user`, `admin`) rather than by technical layer. |
| **Controller** | `@RestController` classes at the `/v1` base path. Accept HTTP requests, validate DTOs, delegate to services, and return responses via `ResultHttpMapper`. |
| **Service** | `@Service` classes containing business rules and validation. Orchestrate repositories, apply domain logic, ensure transactional integrity, and return `Result<T, E>` for expected failures. |
| **Repository** | Spring Data JPA interfaces that persist and retrieve JPA entities. Finders return `Optional`/null; mutations may return `Result` or throw for truly exceptional cases. |
| **Entity** | A JPA `@Entity` class mapped to a database table. Represents the persistent domain model; kept separate from API-facing DTOs. |
| **DTO** | Data Transfer Object — an immutable record/class defining the shape of request or response data. Separate from internal entity models. camelCase JSON. |
| **Mapper** | Converts between entities and DTOs (and between `Result` and HTTP responses). Keeps internal models from leaking into API contracts. |
| **Result<T, E>** | A sealed interface (`Ok<T, E>` / `Err<T, E>`) for explicit error handling. Services return `Result` for expected business-rule failures instead of throwing exceptions, enabling compile-time handling. |
| **Ok** | The success variant of `Result<T, E>`, carrying a value. |
| **Err** | The failure variant of `Result<T, E>`, carrying a `DomainError` subtype. |
| **DomainError** | Abstract base class extending `RuntimeException`. All domain error types (`StockError`, `CartError`, `OrderError`, `PaymentError`) extend it. |
| **StockError / CartError / OrderError / PaymentError** | Service-specific error types with static singleton instances (e.g., `CartError.INSUFFICIENT_STOCK`). Zero-allocation on hot paths; thread-safe. |
| **ResultHttpMapper** | A Spring component that maps a `Result` to an HTTP status code and `ApiErrorResponse` body (200/204/400/403/404/409/500). |
| **GlobalExceptionHandler** | `@RestControllerAdvice` that centralizes mapping of unexpected exceptions to HTTP status codes and consistent `ApiErrorResponse` records. |
| **ApiErrorResponse** | Standardized error envelope: `{ timestamp, status, error, message, path, validationErrors }`. |
| **ResourceNotFoundException** | Thrown by repository finders when an entity is missing. Out of scope for `Result` conversion — remains an exception for finder operations. |

---

## Authentication & Security

| Term | Definition |
|------|------------|
| **JWT** | JSON Web Token — a compact, URL-safe token used for stateless authentication and authorization. Signed with RS256. |
| **RS256** | RSA Signature with SHA-256 — the JWT signing algorithm. Private key signs tokens; public key verifies them. |
| **Access Token** | Short-lived JWT (1-hour expiry) sent in the `Authorization: Bearer <token>` header on protected requests. |
| **Refresh Token** | Long-lived token (30-day expiry) stored in an `httpOnly`, `Secure`, `SameSite=Lax` cookie. Used to rotate access + refresh tokens via `/v1/auth/refresh`. |
| **Bearer Token** | The scheme used to send the JWT: `Authorization: Bearer <token>`. |
| **Auto-Refresh** | Frontend interceptor that retries 401 requests after refreshing the access token via the refresh cookie. |
| **Spring Security** | The framework enforcing authentication and authorization via `SecurityFilterChain`, permitLists, and JWT validation. |
| **ROLE_USER / ROLE_ADMIN** | Spring Security authority names. `ROLE_USER` for user-level endpoints; `ROLE_ADMIN` for admin-only endpoints. |
| **PermitList** | Spring Security feature explicitly listing routes permitted without authentication (auth endpoints, public catalog reads). |
| **CSRF** | Cross-Site Request Forgery. Disabled per design because StormMarket is an API using stateless JWT + cookies. |
| **Argon2** | The password hashing function (winner of the 2015 Password Hashing Competition) used to encode user passwords. |
| **ActiveUserJwtValidator** | Validates JWTs against the database on every request, enabling instant revocation when a user is deactivated. Tradeoff: +1 DB query per request. |
| **DB Revocation** | Stateless JWT tokens are still validated against the DB so deactivated users lose access immediately (no blocklist needed). |

---

## Data & Persistence

| Term | Definition |
|------|------------|
| **JPA** | Java Persistence API — the specification for managing relational data in Java applications. Used via Spring Data JPA. |
| **Entity Manager** | JPA component that manages the lifecycle and persistence of entity instances. |
| **Flyway** | Database migration tool for versioned SQL schema changes. Runs migrations on application startup. |
| **Migration** | A versioned SQL file (e.g., `V1__create_users.sql`) that evolves the schema. 25 versioned migrations plus seed and enhancement migrations. |
| **Seed Data** | Development/demo data (categories, users, products, coupons, carts, orders) loaded via the V27 seed migration in `local` and `demo` profiles only — never in `prod`. |
| **H2** | In-memory database used by default for local development and CI tests. Fast, no Docker required. |
| **MySQL** | Production database. Used for `local`, `demo`, and `prod` profiles. Integration tests run against disposable MySQL containers. |
| **Testcontainers** | Library for running disposable Docker containers (MySQL) in JVM tests. Opt-in via `-Drun.mysql.integration=true`. |
| **Optimistic Locking** | Concurrency control using `@Version` fields. Detects conflicting updates on stock without distributed locks. |
| **Reserve → Capture Flow** | Stock is reserved at checkout, then captured at payment. Prevents oversell: reserved stock is deducted only when payment succeeds. |
| **Pageable** | Spring Data abstraction for paginated, sorted retrieval. Exposes `page`, `size`, and `sort`. Max page size is 100. |
| **Pagination** | Splitting large result sets into pages via `Pageable`. Default page size 20, max 100. |

---

## API & HTTP

| Term | Definition |
|------|------------|
| **REST** | Representational State Transfer — architectural style using HTTP methods and resources. StormMarket exposes REST endpoints under `/v1`. |
| **Base Path** | `/v1` — the versioned prefix for all API endpoints. |
| **Endpoint** | An individual HTTP route (e.g., `GET /v1/products`, `POST /v1/auth/login`). |
| **Public Endpoint** | Routes accessible without authentication (auth endpoints, catalog reads). |
| **Authenticated Endpoint** | Routes requiring a valid JWT access token (cart, orders, user profile). |
| **Admin Endpoint** | Routes requiring `ROLE_ADMIN` (product/category/user CRUD). |
| **OpenAPI** | Machine-readable API specification. The frontend generates TypeScript types from `/v3/api-docs` via `openapi-typescript`. |
| **openapi-fetch** | Type-safe API client used by the React frontend, generated from the OpenAPI spec. |
| **Request DTO** | DTO representing the shape of an incoming request body, validated with `@Valid`. |
| **Response DTO** | DTO representing the shape of an outgoing response body. |

---

## Testing & Quality

| Term | Definition |
|------|------------|
| **Unit Test** | Fast test using the in-memory H2 database. Default path: `./mvnw test`. No Docker required. |
| **Integration Test** | Test using a real database via Testcontainers (MySQL). Opt-in via `-Drun.mysql.integration=true`. Validates JPA behavior, Flyway migrations, and dialect quirks. |
| **Property-based Test** | Test generated with jqwik that exercises a property across many random inputs (e.g., cart quantities, order totals, stock consistency) rather than fixed cases. |
| **jqwik** | Java property-based testing library used for fuzz-style tests on cart, order, stock, and price calculations. |
| **Smoke Test** | Lightweight startup verification suite validating application wiring, security rules, and core service behavior. |
| **SpotBugs** | Static analysis tool for detecting bugs in Java code. Gate: 0 bugs, 0 errors. |
| **FindSecBugs** | Security-focused static analysis tool for Java, bundled with SpotBugs. Gate: 0 issues. |
| **JaCoCo** | Code coverage library for Java. Reports instruction, branch, line, method, and class coverage percentages. |
| **Spotless** | Code formatting plugin using Palantir Java Format. CI runs `spotless:check`; local apply via `spotless:apply -Dspotless.skip=false`. |
| **Preflight** | Local gate: `./mvnw verify` must pass (tests, static analysis, formatting, coverage) before committing. |
| **CI** | GitHub Actions pipeline: build, test, package, deploy. Must be green before merge. |

---

## Observability & Infrastructure

| Term | Definition |
|------|------------|
| **Actuator** | Spring Boot Actuator exposing production-ready endpoints: health, info, metrics, prometheus, loggers, threaddump, heapdump, mappings, env, configprops. |
| **Micrometer** | Application metrics facade. StormMarket exposes 112 total metrics, including 14 custom `stormmarket.*` business metrics (auth failures, orders, product updates, active users, etc.). |
| **Prometheus** | Metrics exposition format/scrape endpoint at `/actuator/prometheus`. |
| **OpenTelemetry** | Distributed tracing (OTLP gRPC) configured and ready for a collector. Uses MDC correlation IDs (`X-Request-ID`, `traceparent`/B3, `userId`, `userRole`). |
| **Structured Logging** | JSON logging (Logstash Logback encoder) with MDC correlation context. |
| **Docker** | Container runtime for local databases (docker-compose) and production builds (multi-stage Dockerfile). |
| **docker-compose.yml** | Orchestrates `mysql-local` (3306), `mysql-demo` (3307), and phpMyAdmin (8081) for local development. |
| **Nginx** | Reverse proxy for production: SSL termination, rate limiting, security headers. |
| **GitHub Container Registry (ghcr.io)** | Container registry for production images, used by the build/deploy workflow. |
| **GitHub Actions** | CI/CD forge running build/test/package/deploy workflows. |
| **Profile** | Spring environment profile isolating databases and seed data: `local` (default), `demo`, `prod`, `test`. |

---

## Frontend (stormmarket-frontend/)

| Term | Definition |
|------|------------|
| **React** | UI library (v18) for the single-page application. |
| **Vite** | Build tool and dev server for the frontend. |
| **TypeScript** | Type safety for the frontend codebase. |
| **TanStack Query** | Server state management (caching, synchronization, mutations). |
| **React Router v6** | Client-side routing. |
| **CSS Variables** | Design system tokens (colors, spacing) — no CSS framework like Tailwind. |
| **Proxy** | Vite dev server proxies `/v1/*` to `http://localhost:8080`, handling CORS and cookies automatically. |

---

## Acronym quick reference

| Acronym | Expansion |
|---------|-----------|
| API | Application Programming Interface |
| CI/CD | Continuous Integration / Continuous Deployment |
| CSRF | Cross-Site Request Forgery |
| DTO | Data Transfer Object |
| H2 | In-memory Java database |
| HTTP | Hypertext Transfer Protocol |
| JPA | Java Persistence API |
| JWT | JSON Web Token |
| MVC | Model-View-Controller (layered pattern) |
| REST | Representational State Transfer |
| RS256 | RSA Signature with SHA-256 |
| SPA | Single-Page Application |
| SQL | Structured Query Language |

---

## Where terms live in code

| Concept | Package / Location |
|---------|-------------------|
| `Result<T,E>`, `Ok`, `Err` | `src/main/java/.../common/exception/` |
| `DomainError`, `StockError` | `common.exception`, `product/` |
| `CartError`, `CartService` | `cart/` |
| `OrderError`, `OrderService` | `order/` |
| `PaymentError`, `PaymentService` | `payment/` |
| `ResultHttpMapper` | `config/` |
| `GlobalExceptionHandler`, `ApiErrorResponse` | `common/exception/` (handler), controller advice |
| Controllers | `admin/`, `auth/`, `cart/`, `category/`, `order/`, `payment/`, `product/`, `user/` |
| Entities | Domain packages, suffixed `Entity` |
| Repositories | Domain packages, suffixed `Repository` |
| DTOs | Domain packages, suffixed `Request` / `Response` |
| Flyway migrations | `src/main/resources/db/migration/` |
| OpenAPI docs | `/v3/api-docs` (runtime) |
| Frontend API client | `stormmarket-frontend/src/api/` |

---

## Contributing

When you introduce a new term, acronym, or domain concept:

1. Add it to the appropriate table above.
2. Add the canonical definition to `specs/product/GLOSSARY_LATEST.yaml`.
3. Use the exact term (capitalization and spelling) in code identifiers, comments, and docs so it stays discoverable via plain-text search.

---

*Maintained alongside `specs/product/GLOSSARY_LATEST.yaml`. If this file and the YAML diverge, the YAML is the canonical source for specs; this Markdown is the human-readable rendering.*
