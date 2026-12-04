# Project Context

## Stack

| Layer | Technology | Version / Notes |
|-------|-----------|-----------------|
| Language | Java | 25 (`<java.version>25</java.version>`) |
| Framework | Spring Boot | 4.1.1 (via `spring-boot-starter-parent`) |
| Build tool | Maven | Maven Wrapper (`mvnw`) |
| Web | Spring Web (Spring MVC) | REST controllers, `/v1` base path |
| Data | Spring Data JPA | Hibernate (default JPA provider) |
| Database (prod) | MySQL | `mysql-connector-j` runtime scope, profile: `prod` |
| Database (demo) | MySQL | Separate `stormmarket_demo` DB, profile: `demo` |
| Database (local) | MySQL | Separate `stormmarket_local` DB, profile: `local` (default) |
| Database (test) | H2 | In-memory, profile: `test` |
| Migrations | Flyway | `spring-boot-starter-flyway` + `flyway-mysql`, 25 versioned + 1 seed migration |
| Security | Spring Security | Stateless JWT, `SessionCreationPolicy.STATELESS`, CSRF disabled |
| Auth | OAuth2 Resource Server + JWT | RS256 signing, `role` claim → `ROLE_*` authorities, Argon2 password encoding |
| Validation | Jakarta Bean Validation | `spring-boot-starter-validation`, `@Valid` on request DTOs |
| Observability | Spring Boot Actuator | `spring-boot-starter-actuator` + Micrometer + OpenTelemetry |
| Codegen / boilerplate | Lombok | `@RequiredArgsConstructor`, `@Getter`/`@Setter`, annotation processing |
| CSV import | Apache Commons CSV | 1.10.0 |
| Crypto | BouncyCastle | `bcprov-jdk18on` 1.80 |
| Testing | JUnit 5 + Spring Test | `spring-boot-starter-test`, `webmvc-test`, `spring-security-test` |
| Property-based testing | jqwik | 1.9.2, test scope |
| Integration containers | Testcontainers | MySQL + JUnit Jupiter, gated behind `-Drun.mysql.integration=true` |
| Static analysis | SpotBugs + FindSecBugs | `spotbugs-maven-plugin` 4.10.5.0, exclude filter in `config/spotbugs/exclude.xml` |
| Formatting | Spotless | Palantir Java Format 2.102.0 (currently `<skip>true</skip>`) |
| Coverage | JaCoCo | 0.8.14, report at `verify` phase |
| Group / artifact | `com.nathanaeldorsey:stormmarket` | `0.0.1-SNAPSHOT` |
| Frontend | React + Vite + TypeScript | `stormmarket-frontend/`, TanStack Query, React Router |

## Environment Profiles

| Profile | Database | Seed Data (V99) | Config File | Use Case |
|---------|----------|-----------------|-------------|----------|
| `local` (default) | `stormmarket_local` | ✅ Yes | `application-local.yaml` | Daily development |
| `demo` | `stormmarket_demo` | ✅ Yes | `application-demo.yaml` | Demos, QA, stakeholders |
| `prod` | `stormmarket` | ❌ **Never** | `application-prod.yaml` | Live customer data |
| `test` | H2 (in-memory) | Via API | `application-test.yaml` | CI / automated tests |

**Activation**: `./mvnw spring-boot:run -Dspring.profiles.active=<profile>` or `SPRING_PROFILES_ACTIVE=<profile>`

### Profile-Specific Configuration

```
src/main/resources/
├── application.yaml              # Common config (all profiles)
├── application-local.yaml        # Local dev: MySQL local, seed ON, debug logging
├── application-demo.yaml         # Demo: MySQL demo, seed ON, verbose logging
├── application-prod.yaml         # Production: MySQL prod, seed OFF, JSON logging, sampling
├── application-test.yaml         # Test: H2, Flyway OFF, create-drop
└── db/migration/
    ├── V1__create_users.sql … V25__add_coupon_code_to_carts_and_orders.sql
    └── V99__seed_dev_data.sql   # Seed data (excluded in prod via FlywayConfig)
```

### Flyway Seed Exclusion (Production Safety)

```java
// FlywayConfig.java
@Profile("prod")
@Bean Flyway flywayProd() {
    return Flyway.configure()
        .dataSource(dataSource)
        .locations("classpath:db/migration")
        .ignoreMigrationPatterns("V99*")  // ← Blocks seed migration in prod
        .load();
}

@Profile("!prod")
@Bean Flyway flywayNonProd() {
    return Flyway.configure()
        .dataSource(dataSource)
        .locations("classpath:db/migration")
        .load();  // Includes V99 seed
}
```

---

## Architecture

### Pattern
Layered backend, organized by feature (package-per-domain) under `com.nathanaeldorsey.stormmarket`:

```
admin, auth, cart, category, common/exception, config, order, payment, product, user
```

### Data flow (typical request)
```
Client HTTP request
    ↓
SecurityFilterChain (stateless JWT, Argon2, permitList for auth/catalog reads)
    ↓
@RestController (@RequestMapping("/v1/..."), @Valid DTO binding)
    ↓
@Service (@Transactional, business rules, repository calls)
    ↓
Repository (Spring Data JPA / JpaRepository)
    ↓
MySQL (via Flyway-managed schema)
```

### Key structural conventions
- **Controllers** — accept HTTP requests, delegate to services, return DTOs. Public GET catalog routes are permitAll; mutating product/category routes require `ADMIN`.
- **Services** — contain business rules and validation; `@RequiredArgsConstructor` constructor injection; `@Transactional` where writes occur.
- **Repositories** — `JpaRepository` interfaces; custom queries via Spring Data Specifications (`ProductSpecification`) for search/filter/pagination.
- **Entities** — JPA `@Entity` classes (e.g., `Product`, `User`, `Order`, `Cart`, `Category`); `@Version` optimistic locking on `Product`; bidirectional `@ManyToMany` for product↔category.
- **DTOs** — request/response classes/records defining API contracts (e.g., `ProductRequest`, `ProductResponse`, `ApiErrorResponse`).
- **Mappers** — `@Component` or manual classes converting Entity ↔ DTO (e.g., `ProductMapper`, `CartMapper`, `OrderMapper`, `UserMapper`).
- **Error handling** — `@RestControllerAdvice` `GlobalExceptionHandler` converts exceptions into a consistent `ApiErrorResponse` record: `{ timestamp, status, error, message, path, validationErrors }`. Internal details logged server-side, generic message returned to clients.
- **Security** — `SecurityConfig` defines public routes (`/v1/auth/**`, GET `/v1/products/**`, GET `/v1/categories/**`, GET `/v1/files/**`, POST `/v1/orders` guest checkout) and ADMIN-guarded mutating routes. `JwtService` issues 1-hour RS256 JWTs with `role` claim. `Argon2PasswordEncoder` for password hashing.
- **File storage** — toggleable local/S3 via `STORMMARKET_FILE_STORAGE_TYPE`; local default (`uploads/products`, `/v1/files` base URL).
- **Migrations** — 25 versioned Flyway SQL migrations (`V1__create_users.sql` … `V25__add_coupon_code_to_carts_and_orders.sql`) + V99 seed migration in `src/main/resources/db/migration/`.

---

## Frontend Architecture (`stormmarket-frontend/`)

### Stack
| Layer | Technology |
|-------|------------|
| Framework | React 18 + TypeScript |
| Build | Vite 5 |
| Routing | React Router 6 |
| State | TanStack Query (React Query) + React Context |
| API Client | openapi-fetch (type-safe, generated from OpenAPI) |
| Styling | Plain CSS (design system in `App.css`) |
| Dev Proxy | Vite proxy `/v1` → `http://localhost:8080` |

### Structure
```
stormmarket-frontend/
├── src/
│   ├── api/
│   │   ├── client.ts      # openapi-fetch client + auth interceptor
│   │   └── schema.ts      # OpenAPI paths (replace with generated)
│   ├── components/
│   │   └── Header.tsx     # Navigation + auth/user menu
│   ├── context/
│   │   ├── AuthContext.tsx   # JWT auth state (memory + sessionStorage)
│   │   └── QueryProvider.tsx # React Query setup
│   ├── pages/
│   │   ├── ProductListPage.tsx
│   │   ├── ProductDetailPage.tsx
│   │   ├── LoginPage.tsx
│   │   ├── RegisterPage.tsx
│   │   ├── CartPage.tsx
│   │   ├── CheckoutPage.tsx
│   │   ├── OrderHistoryPage.tsx
│   │   ├── OrderDetailPage.tsx
│   │   └── NotFoundPage.tsx
│   ├── types/api.ts       # TypeScript interfaces matching backend DTOs
│   ├── App.tsx            # Routing + providers
│   └── main.tsx
├── vite.config.ts         # Dev proxy to localhost:8080
└── package.json
```

### Auth Flow (Frontend)
1. User submits credentials → `POST /v1/auth/login`
2. Backend returns `{ token, user }`
3. Frontend stores token in memory (React state) + user in `sessionStorage`
4. `apiClient` interceptor adds `Authorization: Bearer <token>` header
5. Protected routes (`/cart`, `/checkout`, `/orders`) require auth via `ProtectedRoute` wrapper
6. Logout clears token, user, and React Query cache

> **Note**: No `/auth/me` endpoint exists yet. User persists in `sessionStorage` across refreshes. Add `/auth/me` to backend for true hydration.

---

## Conventions (Observed)

### Error handling
- Centralized `@RestControllerAdvice` (`GlobalExceptionHandler`) maps domain/framework exceptions to HTTP statuses:
  - `ResourceNotFoundException` → 404
  - `IllegalArgumentException` / malformed JSON / type mismatch → 400
  - `IllegalStateException` / optimistic locking / duplicate resource → 409
  - `AuthorizationDeniedException` → 403
  - `BadCredentialsException` / `DisabledException` → 401
  - `Exception` (unexpected) → 500, logged with stack trace, generic client message
- Validation failures return per-field error maps (`field → message`).

### API design
- REST over HTTP, JSON, `/v1` base path.
- Default Jackson casing (camelCase request/response).
- Pagination via Spring Data `Pageable`, `max-page-size: 100`.
- Bean validation (`@Valid`, `@NotNull`, etc.) on request DTOs.
- Consistent error envelope via `ApiErrorResponse` record.

### Type safety
- Strictly typed Java; entities and DTOs are explicit classes/records.
- Minimal `any`-equivalent risk (Java is statically typed); Lombok reduces boilerplate without weakening types.
- Interfaces used for repository contracts (Spring Data JPA); mappers as plain components.
- Frontend: TypeScript interfaces in `types/api.ts` match backend DTOs 1:1.

### Observability
- Actuator + Micrometer + OpenTelemetry configured per profile
- Prod: JSON logging, 10% trace sampling, minimal actuator endpoints
- Local/Demo: Console logging, 100% trace sampling, full actuator endpoints
- Custom metrics: `stormmarket_auth_failures_total`, `stormmarket_orders_total`, etc.

### Testing
- Layered strategy: fast H2 in-memory tests by default; MySQL via Testcontainers opt-in (`-Drun.mysql.integration=true`).
- Service unit tests mock repositories and mappers; MVC/security tests validate HTTP behavior and auth boundaries; persistence tests use real repositories.
- Property-based testing with jqwik (`CartQuantityFuzzTest`).
- Integration test `MySqlIntegrationTest` excluded from default surefire run; runs under the `mysql-integration` profile.
- All 186 tests pass on `./mvnw test`.
- `spring-boot-starter-webmvc-test` correctly scoped to `test` (not shipped in app JAR).

### Result<T,E> Pattern (Domain-Wide)
- Sealed interface `Result<T, E extends Throwable>` with `Ok<T, E>` / `Err<T, E>` records
- 32 static singleton error constants (e.g., `CartError.INSUFFICIENT_STOCK`)
- `ResultHttpMapper` maps `Result` → HTTP (200/204/400/403/404/409/500)
- Services: `ProductRepository`, `CartService`, `OrderService`, `PaymentService`
- Transaction rollback via `TransactionAspectSupport.setRollbackOnly()` on `Err` paths

---

## Signals / Active Considerations

| Signal | Detail |
|--------|--------|
| **Environment separation** | ✅ Implemented: 3 MySQL DBs + H2, profile-specific Flyway, Docker Compose |
| **Seed data isolation** | ✅ V99 runs in local/demo only, blocked in prod via `FlywayConfig` |
| **Hardcoded prod datasource** | `application-prod.yaml` uses `${STORMMARKET_DB_URL}` env var |
| **File storage S3 incomplete** | S3 config in `application-prod.yaml`; local default in other profiles |
| **No Stripe/payment provider** | `Payment` entity + `PaymentService` exist; no external gateway client |
| **Spotless disabled** | `spotless-maven-plugin` has `<skip>true</skip>` |
| **Optimistic locking on Product only** | `@Version` present on `Product`; consider for cart/order |
| **No `/auth/me` endpoint** | Frontend uses `sessionStorage` persistence; add for true hydration |
| **Refresh tokens not implemented** | JWT is 1-hour expiry only; plan for httpOnly cookie + refresh flow |
| **WorkOS integration** | Planned as v2 feature branch (SSO/Magic Auth) |

---

## Getting Started

### Prerequisites
- Java 25
- Maven
- Docker or Podman (for MySQL + Testcontainers)

### Local Development
```bash
# Start databases
docker-compose up -d

# Run app (local profile, seed data loads)
./mvnw spring-boot:run

# Or with explicit profile
SPRING_PROFILES_ACTIVE=local ./mvnw spring-boot:run
```

### Demo/Staging
```bash
SPRING_PROFILES_ACTIVE=demo ./mvnw spring-boot:run
```

### Production
```bash
SPRING_PROFILES_ACTIVE=prod ./mvnw spring-boot:run
```

### Tests
```bash
# Fast H2 suite (default)
./mvnw test

# MySQL integration (requires Docker/Podman)
./mvnw test -Drun.mysql.integration=true

# Full verification
./mvnw verify
```

### Frontend
```bash
cd stormmarket-frontend
npm install
npm run dev
# Proxies /v1 to http://localhost:8080
```

---

## Key Files

| File | Purpose |
|------|---------|
| `application.yaml` | Common config |
| `application-local.yaml` | Local dev profile |
| `application-demo.yaml` | Demo profile |
| `application-prod.yaml` | Production profile |
| `application-test.yaml` | Test profile (H2) |
| `FlywayConfig.java` | Profile-specific Flyway beans |
| `docker-compose.yml` | Local + demo MySQL |
| `scripts/seed-database.sh` | Manual seed runner |
| `SEED_DATA.md` | Seed data documentation |
| `stormmarket-frontend/` | React frontend |