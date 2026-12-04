# StormMarket — Architecture Deep Dive (Simple)

**For recruiter conversations and onboarding.**

---

## Project Pitch

This is a production-grade Spring Boot e-commerce backend. It shows real engineering tradeoffs:
- Explicit error handling with Result<T,E>
- Database-backed JWT revocation
- Optimistic locking for stock
- Testing with H2 (fast) and MySQL (real)

---

## 1. Core Architectural Decisions

| Decision | What | Why (Tradeoff) |
|----------|------|----------------|
| **Layered + Package-per-Domain** | `auth/`, `cart/`, `order/`, `payment/`, `product/`, `user/`, `admin/` | ✅ Clear boundaries, easy to navigate<br>❌ Some cross-domain coupling (Order ↔ Payment ↔ Product) |
| **Result<T,E> Pattern** | Sealed interface `Ok/Err` instead of exceptions for expected failures | ✅ Compile-time exhaustiveness, no hidden control flow<br>✅ Works with Spring transactions (`setRollbackOnly`)<br>❌ Verbose call sites, learning curve for juniors |
| **JWT + DB Revocation** | Stateless JWT but `ActiveUserJwtValidator` hits DB on every request | ✅ Instant revocation on deactivate (no blocklist)<br>❌ +1 DB query/request, can't scale horizontally without read replica |
| **Optimistic Locking + Reserved Stock** | `@Version` + `reservedStock` field, deduct at payment capture | ✅ Prevents oversell under concurrency<br>✅ No distributed locks needed<br>❌ Retry logic needed on version conflicts |
| **Dual DB Strategy** | H2 (default) + MySQL/Testcontainers (opt-in) | ✅ Fast local dev, CI passes without Docker<br>✅ MySQL validates migrations, dialect quirks<br>❌ H2 masks some MySQL bugs (e.g., FK cascades, datetime precision) |
| **Flyway Migrations (25)** | Versioned, irreversible, run on prod startup | ✅ Reproducible schema, audit trail<br>❌ Can't rollback easily, requires careful ordering |

---

## 2. Error Handling — Result<T,E> Pattern

```java
// Service returns explicit result
public Result<Void, CartError> addProductToCart(Long userId, Long productId, int qty) {
    if (qty > 100) return Result.err(CartError.QUANTITY_EXCEEDS_LIMIT);
    return Result.ok(null);
}

// Controller maps to HTTP
@PostMapping("/items")
public ResponseEntity<?> addItem(...) {
    return ResultHttpMapper.toResponse(cartService.addProductToCart(...));
}
```

**Pros:**
- Caller must handle both `isOk()` and `isErr()` — no forgotten errors
- Error codes are singletons (`CartError.INSUFFICIENT_STOCK`) — no string codes
- Auto rollback with Spring `@Transactional`

**Cons:**
- Boilerplate at call sites
- Still use exceptions for truly exceptional cases (DB down, bugs)

---

## 3. Concurrency & Stock — Reserve → Capture Flow

```
User places order
       ↓
CartService.reserveStock()  → reservedStock += qty, version++
       ↓
Payment created (PENDING)
       ↓
User pays → PaymentController.capture()
       ↓
OrderService.completeOrderWithPayment()
       ↓
ProductRepository.captureStock()  → stock -= qty, reservedStock -= qty, version++
       ↓
Order.stockDeducted = true
```

**Why this wins:** Real e-commerce needs "hold while paying" UX. The `stockDeducted` flag on Order handles legacy orders and idempotency.

| Approach | Pros | Cons |
|----------|------|------|
| Reserve at checkout, deduct at capture | No oversell, stock visible during payment | Complex state machine |
| Deduct at checkout | Simple | Oversell risk if payment fails |
| Deduct at capture only | Simple | Race condition — two users buy last item |

---


**Recent fixes (2025-11-16):**

- **Domain events:** Decoupled OrderService from direct ProductRepository and PaymentService calls using Spring `@EventListener`. Created `ProductStockReservedEvent` and `PaymentIntentCreatedEvent` events with corresponding listeners. OrderService now publishes events instead of calling methods directly.

- **Retry logic:** Added retry loop (3 attempts, 50ms backoff) to ProductRepository.captureStock(), deductStock(), and releaseReservedStock() to handle `OptimisticLockException` from concurrent product updates. On exhaustion, exception propagates to caller. Note: Spring Boot 4.1.1 uses manual retry; on upgrade to newer Spring Boot, this can be replaced with native `@Retryable` annotation.

**Why this wins:** Prevents data loss from race conditions while keeping resilience code explicit and visible.
## 4. Security — Stateless but Revocable JWT

```java
// Runs on EVERY authenticated request
@Component
public class ActiveUserJwtValidator implements OAuth2TokenValidator<Jwt> {
    public OAuth2TokenValidatorResult validate(Jwt jwt) {
        String sub = jwt.getSubject();
        User user = userRepository.findById(Long.valueOf(sub));
        if (user == null || !user.isActive()) {
            return OAuth2TokenValidatorResult.failure(...); // Instant revocation
        }
        return OAuth2TokenValidatorResult.success();
    }
}
```

**Tradeoffs:**
| Aspect | Decision | Impact |
|--------|----------|--------|
| Revocation | DB check per request | Instant, but +1 query |
| Token expiry | 15 min access / 7 day refresh | Short window for stolen tokens |
| Algorithm | RS256 (asymmetric) | Public key rotatable, no shared secret |
| Role mapping | JWT `role` claim → `ROLE_ADMIN`/`ROLE_USER` | Simple, no extra DB join |

**Recruiter line:** "DB-backed revocation beats Redis blocklist at our scale — extra query is negligible, no distributed cache complexity."

---

## 5. Testing Strategy — H2/MySQL Duality

```bash
# Fast path (CI, local dev) — 186 tests, ~15s, no Docker
./mvnw test

# Realism path — validates Flyway, MySQL dialect, FK behavior
./mvnw test -Drun.mysql.integration=true  # Needs Testcontainers/Docker
```

| Layer | What | DB | Count |
|-------|------|----|-------|
| Unit | Service logic, mappers | H2 (mocked repo) | ~80 |
| MVC | Controllers, security, validation | H2 (embedded) | ~60 |
| Integration | Repositories, Flyway, MySQL specifics | MySQL (Testcontainers) | ~15 |
| Property | jqwik: stock, price, cart, order math | H2 | 12 |

**Why not just Testcontainers?** CI would need Docker-in-Docker, 3-5x slower. H2 catches 90% of logic bugs; MySQL catches dialect bugs.

---

## 6. Observability — Production-Ready

| Capability | Implementation |
|------------|----------------|
| Metrics | 112 Micrometer + 14 custom `stormmarket.*` |
| Tracing | OpenTelemetry OTLP gRPC, B3/W3C — just add collector |
| Logging | Structured JSON + correlation IDs |
| Health | Liveness/readiness probes, DB health, disk space |
| Actuator | **Prod:** 5 endpoints (health, info, metrics, prometheus, loggers)<br>**Dev:** 9 endpoints (adds threaddump, heapdump, mappings, env, configprops) |

**Tradeoff:** Dev profile exposes sensitive endpoints (`env`, `configprops`, `heapdump`, `threaddump`, `mappings`) for debugging. Production profile restricts to safe endpoints only via `management.endpoints.web.exposure.include=health,info,metrics,prometheus,loggers`.

---

## 7. CI/CD — Full Pipeline

| Stage | Tool | What it catches |
|-------|------|-----------------|
| Format | Spotless (Palantir Java Format) | Style drift |
| Tests | JUnit 5 + jqwik | Logic, property violations |
| Static Analysis | SpotBugs + FindSecBugs | Bug patterns, OWASP issues |
| Coverage | JaCoCo (56% instr / 40% branch) | Gaps, not gate |
| API Contract | Postman (21 req, ~48 assertions/run) | HTTP contract drift |
| AI Review | CodeRabbit | PR-level issues |
| Build | Multi-stage Docker → ghcr.io | Reproducible artifacts |
| Deploy | GitHub Actions → Nginx + docker-compose | Zero-downtime, SSL, rate limiting |

**No "works on my machine":** `./scripts/test-bootstrap.sh admin` runs the entire pipeline locally.

---

## 8. Things You'd Change at Scale

| Current | At Scale | Why |
|---------|----------|-----|
| Single JVM | K8s + multiple replicas | DB revocation query becomes bottleneck → Redis blocklist |
| H2 default | MySQL default in CI | H2 masks too many prod issues |
| In-process Postman | Contract tests (Pact) | Faster, versioned, provider-driven |
| Manual migrations | Atlas / Liquibase with review | Safer schema changes |
| No API gateway | Spring Cloud Gateway / Kong | Auth, rate limiting, routing centralized |

---

## 9. Recruiter Talking Points (STAR)

| Situation | Task | Action | Result |
|-----------|------|--------|--------|
| Stock oversell risk | Prevent selling more than available | Reserve→capture with optimistic locking + `stockDeducted` flag | Zero oversell in property tests (10k iterations) |
| JWT revocation needed | Instant logout on admin deactivate | DB-backed `ActiveUserJwtValidator` instead of blocklist | Sub-ms latency, no Redis dependency |
| H2 vs MySQL bugs | Catch dialect issues before prod | Dual-path testing: H2 default, MySQL opt-in via Testcontainers | 3 Flyway migration bugs caught pre-prod |
| Exception-based error flow | Make failures explicit | `Result<T,E>` sealed interface across Cart/Order/Product | Compile-time exhaustiveness, 0 unhandled errors |
| CI speed vs realism | Fast feedback + confidence | Local bootstrap script runs full pipeline in ~2 min | 186 tests + Postman + SpotBugs + JaCoCo green before push |

---

## 10. One-Sentence Summary per Area

| Area | Summary |
|------|---------|
| Architecture | Layered, domain-packaged, explicit dependencies — easy to onboard, hard to couple |
| Error Handling | `Result<T,E>` makes failure a type, not a side effect |
| Concurrency | Optimistic locking + reserved stock = no oversell without distributed locks |
| Security | Stateless JWT with instant DB revocation — best of both worlds at this scale |
| Testing | H2 for speed, MySQL for truth — property tests for math, contract tests for API |
| Observability | 14 business metrics + full OpenTelemetry — debug production without guessing |
| CI/CD | Single command runs everything locally; PRs gate on format, tests, static analysis, contract |

---

## 11. "Why This Project?" — Your Narrative

> "I built StormMarket to prove I can make the boring but critical decisions that separate a tutorial app from a production system: explicit error handling, instant token revocation without a cache, optimistic locking for inventory, and a testing strategy that catches real bugs without slowing down developers. Every tradeoff is documented in the Developer Guide — because senior engineering is about justifying choices, not just making them."

---

## Current Status (Verified 2025-11-16)

| Metric | Value |
|--------|-------|
| Tests | 186 pass, 0 failures, 0 errors, 0 skipped |
| Coverage | Instruction 56% / Branch 40% / Line 58% / Method 59% / Class 86% |
| Static Analysis | SpotBugs: 0 bugs, 0 errors / FindSecBugs: 0 issues |
| Formatting | Spotless (Palantir Java Format) compliant |
| Postman | 21 requests, ~48 assertions executed per run (201 declared), 0 failures |
| Flyway Migrations | 25 (V1–V25) |
| Build | `./mvnw verify` — BUILD SUCCESS |