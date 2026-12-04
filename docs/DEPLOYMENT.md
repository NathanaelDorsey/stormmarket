# StormMarket Deployment Guide

This guide covers deploying the Spring Boot backend and React frontend to various hosting platforms.

---

## Architecture Overview

```
┌─────────────────┐     ┌─────────────────┐
│   Frontend      │────▶│   Backend       │
│   (React/Vite)  │     │   (Spring Boot) │
│                 │     │                 │
│  app.example.com│     │  api.example.com│
└─────────────────┘     └─────────────────┘
         │                       │
         │                       │
         ▼                       ▼
┌─────────────────────────────────────────┐
│            Shared Domain                │
│         .example.com (cookies)          │
└─────────────────────────────────────────┘
```

---

## Backend Configuration

### Environment Variables (Production)

```bash
# Database
STORMMARKET_DB_PASSWORD=your-secure-password
SPRING_DATASOURCE_URL=jdbc:mysql://your-db-host:3306/stormmarket

# JWT Keys (generate with: openssl genrsa -out private-key.pem 2048 && openssl rsa -in private-key.pem -pubout -out public-key.pem)
STORMMARKET_JWT_PRIVATE_KEY_LOCATION=file:/app/keys/private-key.pem
STORMMARKET_JWT_PUBLIC_KEY_LOCATION=file:/app/keys/public-key.pem

# Cookie Settings (Production)
# For same parent domain (app.example.com + api.example.com):
SERVER_SERVLET_COOKIE_DOMAIN=.example.com
SERVER_SERVLET_COOKIE_SECURE=true
SERVER_SERVLET_COOKIE_SAME_SITE=none

# For single domain with path proxy (app.example.com/v1 -> backend):
# SERVER_SERVLET_COOKIE_DOMAIN=app.example.com
# SERVER_SERVLET_COOKIE_SECURE=true
# SERVER_SERVLET_COOKIE_SAME_SITE=lax

# CORS - Frontend origin
ALLOWED_ORIGINS=https://app.example.com

# Server
SERVER_PORT=8080
```

### Application Properties (`application-prod.yml`)

```yaml
server:
  port: 8080
  servlet:
    cookie:
      same-site: none      # Required for cross-subdomain cookies
      secure: true         # Requires HTTPS
      domain: ${SERVER_SERVLET_COOKIE_DOMAIN:.example.com}

spring:
  datasource:
    url: ${SPRING_DATASOURCE_URL}
    password: ${STORMMARKET_DB_PASSWORD}
  flyway:
    enabled: true

# CORS
cors:
  allowed-origins: ${ALLOWED_ORIGINS}
  allow-credentials: true
```

---

## Frontend Configuration

### Environment Variables (Production)

```bash
# API Base URL
VITE_API_URL=https://api.example.com/v1

# For same-origin deployment (if using path proxy):
# VITE_API_URL=/v1
```

### Build for Production

```bash
cd stormmarket-frontend
npm run build
# Output in dist/
```

---

## Hosting Platform Configurations

### Option 1: Vercel (Frontend) + Railway/Render (Backend)

#### Vercel (Frontend)
1. Connect GitHub repo
2. Set Framework Preset: **Vite**
3. Build Command: `npm run build`
4. Output Directory: `dist`
5. Environment Variables:
   ```
   VITE_API_URL=https://your-backend.railway.app/v1
   ```
6. Add custom domain: `app.example.com`

#### Railway/Render (Backend)
1. Connect GitHub repo
2. Build: `./mvnw package -DskipTests`
3. Start: `java -jar target/stormmarket-0.0.1-SNAPSHOT.jar`
4. Environment Variables (see above)
5. Add custom domain: `api.example.com`

#### Cookie Domain Setup
- Backend: `SERVER_SERVLET_COOKIE_DOMAIN=.example.com`
- Both subdomains must use HTTPS

---

### Option 2: Cloudflare Pages (Frontend) + Cloudflare Workers/Tunnel (Backend)

#### Cloudflare Pages (Frontend)
1. Connect GitHub repo
2. Build Command: `npm run build`
3. Output Directory: `dist`
4. Custom domain: `app.example.com`

#### Backend via Cloudflare Tunnel
```bash
# On your server
cloudflared tunnel create stormmarket
cloudflared tunnel route dns stormmarket api.example.com
cloudflared tunnel run --url http://localhost:8080 stormmarket
```

Or use **Cloudflare Workers** with a Docker container.

#### Cookie Domain
- Backend: `SERVER_SERVLET_COOKIE_DOMAIN=.example.com`

---

### Option 3: Hostinger VPS (Full Control)

#### Single VPS with Nginx Reverse Proxy

**Nginx Config** (`/etc/nginx/sites-available/stormmarket`):
```nginx
# Frontend
server {
    listen 443 ssl http2;
    server_name app.example.com;
    root /var/www/stormmarket-frontend/dist;
    index index.html;

    ssl_certificate /etc/letsencrypt/live/example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/example.com/privkey.pem;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # Proxy API calls to backend
    location /v1/ {
        proxy_pass http://localhost:8080/v1/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cookie_path / /;  # Preserve cookie path
    }
}

# Backend (optional direct access)
server {
    listen 443 ssl http2;
    server_name api.example.com;
    ssl_certificate /etc/letsencrypt/live/example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/example.com/privkey.pem;

    location / {
        proxy_pass http://localhost:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

**Backend Environment** (same VPS):
```bash
SERVER_SERVLET_COOKIE_DOMAIN=.example.com
SERVER_SERVLET_COOKIE_SECURE=true
SERVER_SERVLET_COOKIE_SAME_SITE=none
ALLOWED_ORIGINS=https://app.example.com
```

**SSL with Let's Encrypt**:
```bash
sudo certbot --nginx -d app.example.com -d api.example.com
```

---

### Option 4: Docker Compose (Self-Hosted)

```yaml
# docker-compose.yml
version: '3.8'

services:
  mysql:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: ${DB_ROOT_PASSWORD}
      MYSQL_DATABASE: stormmarket
      MYSQL_USER: stormmarket
      MYSQL_PASSWORD: ${DB_PASSWORD}
    volumes:
      - mysql_data:/var/lib/mysql
    networks:
      - stormmarket

  backend:
    build: ./stormmarket
    ports:
      - "8080:8080"
    environment:
      SPRING_DATASOURCE_URL: jdbc:mysql://mysql:3306/stormmarket
      STORMMARKET_DB_PASSWORD: ${DB_PASSWORD}
      STORMMARKET_JWT_PRIVATE_KEY_LOCATION: file:/app/keys/private-key.pem
      STORMMARKET_JWT_PUBLIC_KEY_LOCATION: file:/app/keys/public-key.pem
      SERVER_SERVLET_COOKIE_DOMAIN: ${COOKIE_DOMAIN}
      SERVER_SERVLET_COOKIE_SECURE: "true"
      SERVER_SERVLET_COOKIE_SAME_SITE: "none"
      ALLOWED_ORIGINS: https://${FRONTEND_DOMAIN}
    volumes:
      - ./keys:/app/keys:ro
    depends_on:
      - mysql
    networks:
      - stormmarket

  frontend:
    build: ./stormmarket-frontend
    ports:
      - "80:80"
      - "443:443"
    environment:
      VITE_API_URL: https://${BACKEND_DOMAIN}/v1
    depends_on:
      - backend
    networks:
      - stormmarket

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./letsencrypt:/etc/letsencrypt:ro
    depends_on:
      - frontend
      - backend
    networks:
      - stormmarket

volumes:
  mysql_data:

networks:
  stormmarket:
```

---

## JWT Key Generation

```bash
# Generate RSA key pair
openssl genrsa -out private-key.pem 2048
openssl rsa -in private-key.pem -pubout -out public-key.pem

# Convert to PKCS#8 (required by Spring)
openssl pkcs8 -topk8 -inform PEM -outform PEM -nocrypt -in private-key.pem -out private-key-pkcs8.pem

# Use private-key-pkcs8.pem for STORMMARKET_JWT_PRIVATE_KEY_LOCATION
# Use public-key.pem for STORMMARKET_JWT_PUBLIC_KEY_LOCATION
```

---

## Cookie Configuration Summary

| Deployment Model | Cookie Domain | SameSite | Secure | Notes |
|------------------|---------------|----------|--------|-------|
| **Subdomains** (app/api.example.com) | `.example.com` | `none` | `true` | Recommended |
| **Path Proxy** (app.example.com/v1) | `app.example.com` | `lax` | `true` | Single domain |
| **Localhost Dev** | `localhost` | `lax` | `false` | Vite proxy handles |

---

## Health Checks

### Backend
```bash
curl https://api.example.com/actuator/health
```

### Frontend
```bash
curl -I https://app.example.com
```

---

## Monitoring

- **Actuator**: `/actuator/health`, `/actuator/metrics`
- **Prometheus**: `/actuator/prometheus`
- **Logs**: JSON structured logging via Logstash encoder

---

## Quick Checklist

- [ ] Generate RSA keys for JWT
- [ ] Configure MySQL database
- [ ] Set all environment variables
- [ ] Configure cookie domain for your deployment model
- [ ] Set up HTTPS (Let's Encrypt or platform SSL)
- [ ] Configure CORS allowed origins
- [ ] Test login → refresh page → user persists
- [ ] Test token refresh after 1 hour
- [ ] Test logout clears cookie
- [ ] Verify CSRF protection (SameSite=Lax/None)