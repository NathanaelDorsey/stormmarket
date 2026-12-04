- **File storage** — toggleable local/S3 via `STORMMARKET_FILE_STORAGE_TYPE`; local default (`uploads/products`, `/v1/files` base URL).
- **Migrations** — 25 versioned Flyway SQL migrations (`V1__create_users.sql` … `V25__add_coupon_code_to_carts_and_orders.sql`) + V26 schema enhancement + V27 seed migration in `src/main/resources/db/migration/`.

---

## Frontend Architecture (`stormmarket-frontend/`)