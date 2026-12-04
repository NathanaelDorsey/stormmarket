# Storm Market Seed Data & Environment Setup

This project supports **three distinct database environments** with profile-based configuration:

| Environment | Profile | Database | Seed Data | Use Case |
|-------------|---------|----------|-----------|----------|
| **Production** | `prod` | `stormmarket` (MySQL) | ❌ **Never** | Live customer data |
| **Demo/Staging** | `demo` | `stormmarket_demo` (MySQL) | ✅ Yes | Demos, QA, stakeholder reviews |
| **Local Dev** | `local` (default) | `stormmarket_local` (MySQL) | ✅ Yes | Daily development |
| **Test (CI)** | `test` | H2 (in-memory) | Via API | Automated tests only |

---

## Quick Start

### 1. Start Databases (Docker)
```bash
# Start both local and demo databases
docker-compose up -d

# Or just local
docker-compose up -d mysql-local

# Access phpMyAdmin at http://localhost:8081
```

### 2. Run Application
```bash
# Terminal 1: Backend
# Local development (default profile = local)
./mvnw spring-boot:run

# Demo/staging
./mvnw spring-boot:run -Dspring.profiles.active=demo

# Production
./mvnw spring-boot:run -Dspring.profiles.active=prod
```

### 3. Start Frontend (Optional)
```bash
# Terminal 2: Frontend
cd stormmarket-frontend
npm install
npm run dev

# Open http://localhost:5173
```

### 4. Verify Seed Data Loaded
```bash
# Local (port 8080)
curl http://localhost:8080/v1/products
curl http://localhost:8080/v1/categories

# Demo (port 8080 with demo profile)
curl http://localhost:8080/v1/products

# Frontend proxy (port 5173 → 8080)
curl http://localhost:5173/v1/products
```

---

## Login Credentials (Demo & Local Only)

| Username | Password | Role | Status |
|----------|----------|------|--------|
| `admin` | `Password123!` | ADMIN | Active |
| `johndoe` | `Password123!` | USER | Active |
| `janesmith` | `Password123!` | USER | Active |
| `bobwilson` | `Password123!` | USER | Active |
| `alicebrown` | `Password123!` | USER | Active |
| `inactive` | `Password123!` | USER | **Inactive** |

> **Production**: No default users. Create admin via secure process.

---

## Coupon Codes (Demo & Local)

| Code | Discount | Min Order | Type |
|------|----------|-----------|------|
| `WELCOME10` | 10% off | $0 | Percentage |
| `SAVE20` | 20% off | $100 | Percentage |
| `FLAT15` | $15 off | $75 | Fixed |
| `FREESHIP` | Free shipping | $0 | Fixed |
| `VIP25` | 25% off | $200 | Percentage |
| `EXPIRED` | 10% off (expired) | $0 | Percentage |

---

## Configuration Files

```
src/main/resources/
├── application.yaml           # Common config (all profiles)
├── application-local.yaml     # Local dev (seed data ON)
├── application-demo.yaml      # Demo/staging (seed data ON)
├── application-prod.yaml      # Production (seed data OFF)
├── application-test.yaml      # CI tests (H2, no Flyway)
└── db/migration/
    ├── V1__create_users.sql ... V25__add_coupon_code_to_carts_and_orders.sql
    └── V99__seed_dev_data.sql  # ← Only runs in local/demo profiles
```

---

## How Seed Data Exclusion Works

The `FlywayConfig.java` creates profile-specific Flyway beans:

```java
@Profile("prod")
@Bean Flyway flywayProd() { ... .ignoreMigrationPatterns("V99*") ... }

@Profile("!prod")
@Bean Flyway flywayNonProd() { ... includes V99 ... }
```

**Result**: V99 migration runs in `local` and `demo`, but **never in `prod`**.

---

## Environment Variables

Copy `.env.example` to `.env` and fill in:

```bash
# Database URLs (each profile uses different DB!)
STORMMARKET_LOCAL_DB_URL=jdbc:mysql://localhost:3306/stormmarket_local
STORMMARKET_DEMO_DB_URL=jdbc:mysql://localhost:3306/stormmarket_demo
STORMMARKET_DB_URL=jdbc:mysql://prod-host:3306/stormmarket

# JWT Keys (required for all profiles)
STORMMARKET_JWT_PRIVATE_KEY_LOCATION=file:/path/to/private-key.pem
STORMMARKET_JWT_PUBLIC_KEY_LOCATION=file:/path/to/public-key.pem
```

See `.env.example` for all options.

---

## Manual Seed Migration

If you need to run seed migration manually against an existing database:

```bash
# Local database
./scripts/seed-database.sh local

# Demo database
./scripts/seed-database.sh demo

# Production - BLOCKED
./scripts/seed-database.sh prod  # Will fail with error
```

---

## Data Summary (Seed Migration V99)

| Entity | Count |
|--------|-------|
| Categories | 8 |
| Users | 6 (1 admin, 4 active, 1 inactive) |
| Products | 40 (5 per category) |
| Coupons | 6 |
| Carts | 4 (pre-populated) |
| Orders | 6 (various statuses) |
| Payments | 5 |
| Order Events | 4 |
| Shipping Addresses | 4 |

---

## Auth Endpoints (Seed Data Aware)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/v1/auth/register` | POST | Create new user |
| `/v1/auth/login` | POST | Login, returns access token, sets httpOnly refresh cookie |
| `/v1/auth/me` | GET | Get current user profile (requires Bearer token) |
| `/v1/auth/refresh` | POST | Rotate access + refresh tokens (uses httpOnly cookie) |
| `/v1/auth/logout` | POST | Clear refresh cookie |

---

## Production Deployment Checklist

- [ ] Set `SPRING_PROFILES_ACTIVE=prod`
- [ ] Configure `STORMMARKET_DB_URL` to production MySQL
- [ ] Configure JWT keys via `STORMMARKET_JWT_PRIVATE_KEY_LOCATION` / `PUBLIC`
- [ ] Configure S3 file storage via `STORMMARKET_FILE_STORAGE_TYPE=s3`
- [ ] Set `OTEL_EXPORTER_OTLP_ENDPOINT` for tracing
- [ ] **Verify no seed data exists** - run `SELECT * FROM users;` should be empty
- [ ] Create initial admin user via secure process