# StormMarket Frontend

React + TypeScript + Vite frontend for the StormMarket e-commerce API.

## Stack

| Layer | Technology |
|-------|------------|
| Framework | React 18 + TypeScript |
| Build | Vite 5 |
| Routing | React Router 6 |
| Server State | TanStack Query (React Query) |
| API Client | openapi-fetch (type-safe) |
| Auth | JWT in memory + sessionStorage persistence |
| Styling | Plain CSS (design system in `src/App.css`) |

## Quick Start

### Prerequisites
- Node.js 18+
- Backend running on `http://localhost:8080` (see main project README)

### Install & Run
```bash
cd stormmarket-frontend
npm install
npm run dev
```

Opens at `http://localhost:5173` with Vite proxy forwarding `/v1/*` to `http://localhost:8080`.

---

## Project Structure

```
stormmarket-frontend/
├── src/
│   ├── api/
│   │   ├── client.ts      # openapi-fetch client + auth interceptor
│   │   └── schema.ts      # OpenAPI paths (replace with generated)
│   ├── components/
│   │   └── Header.tsx     # Navigation + auth/user menu
│   ├── context/
│   │   ├── AuthContext.tsx   # JWT auth state + login/register/logout
│   │   └── QueryProvider.tsx # React Query setup
│   ├── pages/
│   │   ├── ProductListPage.tsx     # Catalog grid
│   │   ├── ProductDetailPage.tsx   # Product view + add to cart
│   │   ├── LoginPage.tsx           # Username/password login
│   │   ├── RegisterPage.tsx        # Registration with validation
│   │   ├── CartPage.tsx            # Cart with qty/coupons
│   │   ├── CheckoutPage.tsx        # Guest + authenticated checkout
│   │   ├── OrderHistoryPage.tsx    # User order list
│   │   ├── OrderDetailPage.tsx     # Order details
│   │   └── NotFoundPage.tsx        # 404
│   ├── types/
│   │   └── api.ts         # TypeScript interfaces matching backend DTOs
│   ├── App.tsx            # Routing + providers
│   ├── main.tsx           # Entry point
│   ├── App.css            # Complete design system
│   └── index.css          # Global styles
├── vite.config.ts         # Dev proxy: /v1 → http://localhost:8080
└── package.json
```

---

## Environment Configuration

The frontend works with all backend profiles via the Vite dev proxy:

| Backend Profile | Backend URL | Frontend Proxy |
|-----------------|-------------|----------------|
| `local` (default) | `http://localhost:8080` | `http://localhost:5173/v1` → `localhost:8080` |
| `demo` | `http://localhost:8080` | Same |
| `prod` | Your production API | Configure `VITE_API_URL` or use reverse proxy |

### Vite Proxy (Development)

```typescript
// vite.config.ts
server: {
  port: 5173,
  proxy: {
    '/v1': {
      target: 'http://localhost:8080',
      changeOrigin: true,
      cookieDomainRewrite: 'localhost', // Critical for cookie dev
    },
  },
}
```

This solves CORS and cross-origin cookie issues during local development.

---

## Auth Flow

### Current Implementation (JWT Bearer)

1. **Login** (`POST /v1/auth/login`) → returns `{ token, user }`
2. **Token stored** in React state (memory) + `user` in `sessionStorage`
3. **Auth interceptor** adds `Authorization: Bearer <token>` to all requests
4. **Protected routes** (`/cart`, `/checkout`, `/orders`) require auth via `ProtectedRoute`
4. **Logout** clears token, user, and React Query cache

### Token Persistence

| Storage | Purpose |
|---------|---------|
| React state (memory) | Access token for API calls |
| `sessionStorage` | User object for page refresh hydration |

> **Limitation**: No `/auth/me` endpoint exists yet. User persists via `sessionStorage` across refreshes. Add `/v1/auth/me` to backend for true session hydration.

### Future: Refresh Token Flow (WorkOS v2)

When backend adds refresh tokens:
- Access token: short-lived (15 min), in memory
- Refresh token: long-lived (30 days), httpOnly cookie
- `/v1/auth/refresh` endpoint rotates tokens
- Axios interceptor handles 401 → refresh → retry

---

## Pages & Features

| Page | Route | Auth | Features |
|------|-------|------|----------|
| Product List | `/` | Public | Grid, search, pagination |
| Product Detail | `/products/:id` | Public | Image, description, add to cart |
| Login | `/login` | Public | Username/password, redirect param |
| Register | `/register` | Public | Validation, auto-login after |
| Cart | `/cart` | Required | Qty updates, coupons, clear |
| Checkout | `/checkout` | Required* | Guest + authenticated, shipping form |
| Order History | `/orders` | Required | List with status badges |
| Order Detail | `/orders/:id` | Required | Items, shipping, totals, timeline |

*Checkout also supports guest flow (no auth required)

---

## API Client (openapi-fetch)

### Type-Safe Calls

```typescript
import { productApi, cartApi, orderApi, authApi } from '@/api/client';

// Products
const products = await productApi.getAll();
const product = await productApi.getById(1);
const results = await productApi.search({ name: 'shirt', page: 0, size: 10 });

// Cart (requires auth)
const cart = await cartApi.get();
await cartApi.addItem(productId, quantity);
await cartApi.updateItem(productId, quantity);
await cartApi.removeItem(productId);
await cartApi.applyCoupon('WELCOME10');

// Orders (requires auth)
const order = await orderApi.place(); // Uses current user's cart
const history = await orderApi.getHistory();
const detail = await orderApi.getById(orderId);

// Auth
const { token, user } = await authApi.login(username, password);
await authApi.register({ firstName, lastName, username, email, password });
```

### Generate Types from OpenAPI (Recommended)

```bash
# Start backend first
./mvnw spring-boot:run

# Generate types (run from stormmarket-frontend/)
npx openapi-typescript http://localhost:8080/v3/api-docs -o src/api/schema.ts
```

This replaces manual `schema.ts` with types derived from SpringDoc OpenAPI.

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server (port 5173) |
| `npm run build` | Type-check + production build |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint (if configured) |

---

## Connecting to Different Backends

### Local Development (Default)
```bash
# Backend on localhost:8080 (local profile)
# Frontend on localhost:5173
# Proxy handles /v1 → localhost:8080
```

### Demo/Staging
```bash
# Option 1: Same machine, different port
# Backend on localhost:8081 (demo profile)
# Update vite.config.ts proxy target

# Option 2: Deployed demo backend
# Set VITE_API_URL=https://demo-api.stormmarket.com
# Remove proxy, use direct calls
```

### Production
```bash
# Build for production
npm run build

# Deploy dist/ to Vercel/Netlify/Cloudflare Pages
# Configure API_URL environment variable
# Use reverse proxy or same-domain deployment for cookies
```

---

## Design System (CSS)

All styles in `src/App.css` using CSS custom properties:

```css
:root {
  --color-primary: #2563eb;
  --color-primary-hover: #1d4ed8;
  --color-success: #16a34a;
  --color-danger: #dc2626;
  --color-warning: #d97706;
  --color-bg: #f8fafc;
  --color-surface: #ffffff;
  --color-border: #e2e8f0;
  --color-text: #1e293b;
  --color-text-muted: #64748b;
  --shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  --shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.1);
  --radius-sm: 0.375rem;
  --radius-md: 0.5rem;
  --radius-lg: 0.75rem;
}
```

### Components
- `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-outline`, `.btn-danger`
- `.form-input`, `.form-label`, `.form-group`, `.form-error`
- `.card`, `.card-header`, `.card-body`, `.card-footer`
- `.product-grid`, `.product-card`, `.product-image`
- `.cart-table`, `.cart-item`, `.cart-summary`
- `.order-card`, `.order-status`, `.status-*`
- `.auth-page`, `.alert`, `.empty-state`, `.pagination`

---

## Testing

```bash
# Unit tests (if added)
npm run test

# E2E tests (if Playwright added)
npm run test:e2e
```

---

## WorkOS Integration (Future v2)

When adding WorkOS SSO/Magic Auth:

1. Backend adds `/v1/auth/workos/login` and `/v1/auth/workos/callback`
2. Frontend adds "Sign in with WorkOS" button → `window.location.href = '/v1/auth/workos/login'`
3. Backend handles OAuth flow, mints JWT, sets refresh cookie
4. Frontend callback page reads access token from hash fragment
5. Store access token in memory, continue with existing auth flow

See main project `SEED_DATA.md` and `README.md` for backend WorkOS plan.

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| `ECONNREFUSED` on `/v1/products` | Backend not running. Start with `./mvnw spring-boot:run` |
| CORS errors | Use Vite dev proxy (already configured) |
| Login works but refresh loses user | Add `/v1/auth/me` endpoint to backend |
| 401 on authenticated requests | Check `Authorization` header in Network tab |
| Types out of sync | Run `npx openapi-typescript http://localhost:8080/v3/api-docs -o src/api/schema.ts` |

---

## Learn More

- [Vite Documentation](https://vite.dev/)
- [React Router](https://reactrouter.com/)
- [TanStack Query](https://tanstack.com/query/latest)
- [openapi-fetch](https://openapi-ts.dev/openapi-fetch/)
- [StormMarket Backend README](../README.md)
- [Seed Data & Environments](../SEED_DATA.md)