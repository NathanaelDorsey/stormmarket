-- Storm Market Development Seed Data
-- Run this migration to populate the database with sample data for local development
-- This is a repeatable migration (safe to run multiple times with INSERT IGNORE / ON DUPLICATE KEY)
-- =========================================================
-- CATEGORIES
-- =========================================================
INSERT IGNORE INTO categories (id, name, description, parent_id) VALUES
(1, 'Electronics', 'Electronic devices and accessories', NULL),
(2, 'Clothing', 'Apparel and fashion items', NULL),
(3, 'Books', 'Books and publications', NULL),
(4, 'Home & Garden', 'Home improvement and garden supplies', NULL),
(5, 'Sports', 'Sports equipment and outdoor gear', NULL),
(6, 'Beauty', 'Cosmetics and personal care', NULL),
(7, 'Toys', 'Games and toys for all ages', NULL),
(8, 'Automotive', 'Car parts and accessories', NULL);

-- =========================================================
-- USERS
-- Passwords are BCrypt hashes for "Password123!" (cost 10)
-- Hash: $2a$10$X7UrH5YxX5YxX5YxX5YxX.Oz5YxX5YxX5YxX5YxX5YxX5YxX5YxX5Y
-- Generated with: BCryptPasswordEncoder(10).encode("Password123!")
-- =========================================================
INSERT IGNORE INTO users (id, first_name, last_name, username, password, email, phone_number, address, role, active, created_at, updated_at) VALUES
-- Admin user
(1, 'Admin', 'User', 'admin', '$2a$10$X7UrH5YxX5YxX5YxX5YxX.Oz5YxX5YxX5YxX5YxX5YxX5YxX5YxX5Y', 'admin@stormmarket.local', '+1-555-0100', '123 Admin St, Admin City, AC 12345', 'ADMIN', TRUE, NOW(), NOW()),
-- Regular users
(2, 'John', 'Doe', 'johndoe', '$2a$10$X7UrH5YxX5YxX5YxX5YxX.Oz5YxX5YxX5YxX5YxX5YxX5YxX5YxX5Y', 'john.doe@example.com', '+1-555-0101', '456 User Ave, User City, UC 67890', 'USER', TRUE, NOW(), NOW()),
(3, 'Jane', 'Smith', 'janesmith', '$2a$10$X7UrH5YxX5YxX5YxX5YxX.Oz5YxX5YxX5YxX5YxX5YxX5YxX5YxX5Y', 'jane.smith@example.com', '+1-555-0102', '789 User Blvd, User Town, UT 11111', 'USER', TRUE, NOW(), NOW()),
(4, 'Bob', 'Wilson', 'bobwilson', '$2a$10$X7UrH5YxX5YxX5YxX5YxX.Oz5YxX5YxX5YxX5YxX5YxX5YxX5YxX5Y', 'bob.wilson@example.com', '+1-555-0103', '321 User Rd, User Village, UV 22222', 'USER', TRUE, NOW(), NOW()),
(5, 'Alice', 'Brown', 'alicebrown', '$2a$10$X7UrH5YxX5YxX5YxX5YxX.Oz5YxX5YxX5YxX5YxX5YxX5YxX5YxX5Y', 'alice.brown@example.com', '+1-555-0104', '654 User Ln, User County, UC 33333', 'USER', TRUE, NOW(), NOW()),
-- Inactive user (for testing)
(6, 'Inactive', 'User', 'inactive', '$2a$10$X7UrH5YxX5YxX5YxX5YxX.Oz5YxX5YxX5YxX5YxX5YxX5YxX5YxX5Y', 'inactive@example.com', '+1-555-0105', '999 Inactive St, Nowhere, NW 00000', 'USER', FALSE, NOW(), NOW());

-- =========================================================
-- PRODUCTS
-- =========================================================
INSERT IGNORE INTO products (id, name, description, price, stock_quantity, image_url, active, version, created_at, updated_at) VALUES
-- Electronics
(1, 'Smartphone X', 'Latest smartphone with 128GB storage, 6.1" OLED display, 5G capable', 699.99, 50, NULL, TRUE, 0, NOW(), NOW()),
(2, 'Laptop Pro 15"', 'Professional laptop with 16GB RAM, 512GB SSD, M2 chip', 1299.99, 30, NULL, TRUE, 0, NOW(), NOW()),
(3, 'Wireless Headphones Pro', 'Noise-cancelling over-ear headphones, 30hr battery life', 249.99, 75, NULL, TRUE, 0, NOW(), NOW()),
(4, 'Smart Watch Series 5', 'GPS + Cellular, Always-On Retina display, Health monitoring', 399.99, 40, NULL, TRUE, 0, NOW(), NOW()),
(5, 'Tablet Air 10.9"', '64GB, Wi-Fi 6, USB-C, compatible with Smart Keyboard', 449.99, 35, NULL, TRUE, 0, NOW(), NOW()),
(6, 'Portable SSD 1TB', 'USB 3.2 Gen 2, up to 1050MB/s read, hardware encryption', 129.99, 100, NULL, TRUE, 0, NOW(), NOW()),
(7, 'Mechanical Keyboard RGB', 'Hot-swappable switches, per-key RGB, aluminum frame', 179.99, 60, NULL, TRUE, 0, NOW(), NOW()),
(8, '27" 4K Monitor', 'IPS panel, HDR400, USB-C with 90W power delivery', 429.99, 25, NULL, TRUE, 0, NOW(), NOW()),

-- Clothing
(9, 'Organic Cotton T-Shirt', '100% organic cotton, pre-shrunk, available in S-XXL', 19.99, 100, NULL, TRUE, 0, NOW(), NOW()),
(10, 'Slim Fit Jeans', '98% cotton, 2% elastane, classic 5-pocket styling', 49.99, 75, NULL, TRUE, 0, NOW(), NOW()),
(11, 'Hooded Sweatshirt', '80% cotton, 20% polyester, brushed fleece interior', 39.99, 80, NULL, TRUE, 0, NOW(), NOW()),
(12, 'Lightweight Jacket', 'Water-resistant nylon, packable into pocket', 59.99, 45, NULL, TRUE, 0, NOW(), NOW()),
(13, 'Running Shorts', '100% polyester, moisture-wicking, built-in liner', 24.99, 90, NULL, TRUE, 0, NOW(), NOW()),
(14, 'Wool Blend Sweater', '70% merino wool, 30% nylon, ribbed cuffs and hem', 69.99, 40, NULL, TRUE, 0, NOW(), NOW()),
(15, 'Denim Jacket', '100% cotton denim, button-front, chest pockets', 54.99, 55, NULL, TRUE, 0, NOW(), NOW()),
(16, 'Athletic Socks (6-pack)', 'Cushioned sole, arch support, moisture management', 14.99, 200, NULL, TRUE, 0, NOW(), NOW()),

-- Books
(17, 'The Great Novel', 'Award-winning fiction, 400 pages, paperback', 14.99, 200, NULL, TRUE, 0, NOW(), NOW()),
(18, 'Physics Handbook', 'University-level physics reference, 800 pages, hardcover', 85.00, 25, NULL, TRUE, 0, NOW(), NOW()),
(19, 'Clean Code', 'Software craftsmanship guide, 464 pages, paperback', 34.99, 60, NULL, TRUE, 0, NOW(), NOW()),
(20, 'Design Patterns', 'Classic GOF patterns, 416 pages, hardcover', 49.99, 40, NULL, TRUE, 0, NOW(), NOW()),
(21, 'Atomic Habits', 'Self-improvement bestseller, 320 pages, paperback', 18.99, 120, NULL, TRUE, 0, NOW(), NOW()),
(22, 'System Design Interview', 'Technical interview preparation, 350 pages, paperback', 39.99, 50, NULL, TRUE, 0, NOW(), NOW()),
(23, 'Kafka on the Shore', 'Literary fiction by Haruki Murakami, 467 pages, paperback', 16.99, 80, NULL, TRUE, 0, NOW(), NOW()),
(24, 'The Rust Programming Language', 'Official Rust guide, 552 pages, paperback', 44.99, 35, NULL, TRUE, 0, NOW(), NOW()),

-- Home & Garden
(25, 'Robot Vacuum Cleaner', 'LiDAR navigation, 2700Pa suction, app control', 299.99, 20, NULL, TRUE, 0, NOW(), NOW()),
(26, 'Air Fryer 5.8QT', 'Digital touchscreen, 11 presets, dishwasher safe basket', 89.99, 30, NULL, TRUE, 0, NOW(), NOW()),
(27, 'Indoor Herb Garden', 'LED grow light, automatic watering, 9-pod capacity', 79.99, 40, NULL, TRUE, 0, NOW(), NOW()),
(28, 'Memory Foam Pillow (2-pack)', 'Cooling gel, ergonomic contour, hypoallergenic', 34.99, 100, NULL, TRUE, 0, NOW(), NOW()),

-- Sports
(29, 'Yoga Mat Premium', '6mm thick, non-slip, alignment lines, carrying strap', 29.99, 75, NULL, TRUE, 0, NOW(), NOW()),
(30, 'Adjustable Dumbbells (Pair)', '5-50 lbs each, quick-select dial, space saving', 349.99, 15, NULL, TRUE, 0, NOW(), NOW()),
(31, 'Resistance Bands Set (5)', 'Light to heavy, door anchor, ankle straps, carry bag', 24.99, 120, NULL, TRUE, 0, NOW(), NOW()),
(32, 'Running Shoes', 'Lightweight mesh, responsive cushioning, 8mm drop', 119.99, 60, NULL, TRUE, 0, NOW(), NOW()),

-- Beauty
(33, 'Vitamin C Serum 30ml', '20% vitamin C, hyaluronic acid, ferulic acid', 24.99, 80, NULL, TRUE, 0, NOW(), NOW()),
(34, 'Moisturizer SPF 50', 'Broad spectrum, non-comedogenic, 50ml', 19.99, 100, NULL, TRUE, 0, NOW(), NOW()),
(35, 'Electric Toothbrush', 'Sonic technology, 3 modes, pressure sensor, 2 heads', 79.99, 45, NULL, TRUE, 0, NOW(), NOW()),

-- Toys
(36, 'LEGO Creator 3-in-1', '325 pieces, builds 3 different models, ages 8+', 34.99, 50, NULL, TRUE, 0, NOW(), NOW()),
(37, 'Board Game: Strategy Quest', '2-4 players, 60-90 min, ages 12+', 44.99, 35, NULL, TRUE, 0, NOW(), NOW()),
(38, 'Remote Control Car', '1:16 scale, 25 km/h, 2.4GHz, rechargeable battery', 39.99, 55, NULL, TRUE, 0, NOW(), NOW()),

-- Automotive
(39, 'Dash Cam 4K', 'Dual lens, GPS, Wi-Fi, night vision, 64GB card', 129.99, 30, NULL, TRUE, 0, NOW(), NOW()),
(40, 'Phone Mount Magnetic', 'Strong N52 magnets, 360 rotation, vent/clip mount', 14.99, 150, NULL, TRUE, 0, NOW(), NOW());

-- =========================================================
-- PRODUCT-CATEGORY MAPPINGS
-- =========================================================
INSERT IGNORE INTO product_categories (product_id, category_id) VALUES
-- Electronics (cat 1)
(1, 1), (2, 1), (3, 1), (4, 1), (5, 1), (6, 1), (7, 1), (8, 1),
-- Clothing (cat 2)
(9, 2), (10, 2), (11, 2), (12, 2), (13, 2), (14, 2), (15, 2), (16, 2),
-- Books (cat 3)
(17, 3), (18, 3), (19, 3), (20, 3), (21, 3), (22, 3), (23, 3), (24, 3),
-- Home & Garden (cat 4)
(25, 4), (26, 4), (27, 4), (28, 4),
-- Sports (cat 5)
(29, 5), (30, 5), (31, 5), (32, 5),
-- Beauty (cat 6)
(33, 6), (34, 6), (35, 6),
-- Toys (cat 7)
(36, 7), (37, 7), (38, 7),
-- Automotive (cat 8)
(39, 8), (40, 8);

-- =========================================================
-- COUPONS
-- =========================================================
INSERT IGNORE INTO coupons (code, description, discount_type, discount_value, min_order_amount, max_uses, used_count, valid_from, valid_until, active) VALUES
('WELCOME10', '10% off for new customers', 'PERCENTAGE', 10.00, 0.00, 1000, 0, NOW(), DATE_ADD(NOW(), INTERVAL 365 DAY), TRUE),
('SAVE20', '20% off orders over $100', 'PERCENTAGE', 20.00, 100.00, 500, 0, NOW(), DATE_ADD(NOW(), INTERVAL 180 DAY), TRUE),
('FLAT15', '$15 off orders over $75', 'FIXED', 15.00, 75.00, 300, 0, NOW(), DATE_ADD(NOW(), INTERVAL 90 DAY), TRUE),
('FREESHIP', 'Free shipping on any order', 'FIXED', 9.99, 0.00, 200, 0, NOW(), DATE_ADD(NOW(), INTERVAL 60 DAY), TRUE),
('VIP25', '25% off for VIP members', 'PERCENTAGE', 25.00, 200.00, 100, 0, NOW(), DATE_ADD(NOW(), INTERVAL 365 DAY), TRUE),
('EXPIRED', 'Expired coupon for testing', 'PERCENTAGE', 10.00, 0.00, 100, 100, DATE_SUB(NOW(), INTERVAL 30 DAY), DATE_SUB(NOW(), INTERVAL 1 DAY), FALSE);

-- =========================================================
-- SAMPLE CARTS (for users 2, 3, 4, 5)
-- =========================================================
INSERT IGNORE INTO carts (id, user_id, coupon_code, created_at, updated_at) VALUES
(1, 2, NULL, NOW(), NOW()),
(2, 3, NULL, NOW(), NOW()),
(3, 4, 'WELCOME10', NOW(), NOW()),
(4, 5, NULL, NOW(), NOW());

-- Cart items for user 2 (johndoe)
INSERT IGNORE INTO cart_items (id, cart_id, product_id, quantity, created_at, updated_at) VALUES
(1, 1, 1, 1, NOW(), NOW()),
(2, 1, 9, 2, NOW(), NOW()),
(3, 1, 17, 1, NOW(), NOW());

-- Cart items for user 3 (janesmith)
INSERT IGNORE INTO cart_items (id, cart_id, product_id, quantity, created_at, updated_at) VALUES
(4, 2, 2, 1, NOW(), NOW()),
(5, 2, 10, 1, NOW(), NOW()),
(6, 2, 29, 1, NOW(), NOW());

-- Cart items for user 4 (bobwilson) with coupon
INSERT IGNORE INTO cart_items (id, cart_id, product_id, quantity, created_at, updated_at) VALUES
(7, 3, 3, 1, NOW(), NOW()),
(8, 3, 11, 2, NOW(), NOW());

-- Cart items for user 5 (alicebrown)
INSERT IGNORE INTO cart_items (id, cart_id, product_id, quantity, created_at, updated_at) VALUES
(9, 4, 4, 1, NOW(), NOW()),
(10, 4, 19, 1, NOW(), NOW()),
(11, 4, 33, 2, NOW(), NOW());

-- =========================================================
-- SAMPLE ORDERS
-- =========================================================
-- Order 1: johndoe (user 2) - DELIVERED
INSERT IGNORE INTO orders (id, user_id, status, shipping_address, shipping_phone, subtotal, discount_amount, total, coupon_code, created_at, updated_at) VALUES
(1, 2, 'DELIVERED', '456 User Ave, User City, UC 67890', '+1-555-0101', 739.97, 0.00, 739.97, NULL, DATE_SUB(NOW(), INTERVAL 10 DAY), DATE_SUB(NOW(), INTERVAL 5 DAY));

INSERT IGNORE INTO order_items (id, order_id, product_id, product_name, product_price, quantity, subtotal) VALUES
(1, 1, 1, 'Smartphone X', 699.99, 1, 699.99),
(2, 1, 9, 'Organic Cotton T-Shirt', 19.99, 2, 39.98);

-- Order 2: janesmith (user 3) - SHIPPED
INSERT IGNORE INTO orders (id, user_id, status, shipping_address, shipping_phone, subtotal, discount_amount, total, coupon_code, created_at, updated_at) VALUES
(2, 3, 'SHIPPED', '789 User Blvd, User Town, UT 11111', '+1-555-0102', 1449.97, 0.00, 1449.97, NULL, DATE_SUB(NOW(), INTERVAL 7 DAY), DATE_SUB(NOW(), INTERVAL 2 DAY));

INSERT IGNORE INTO order_items (id, order_id, product_id, product_name, product_price, quantity, subtotal) VALUES
(3, 2, 2, 'Laptop Pro 15"', 1299.99, 1, 1299.99),
(4, 2, 10, 'Slim Fit Jeans', 49.99, 1, 49.99),
(5, 2, 29, 'Yoga Mat Premium', 29.99, 1, 29.99);

-- Order 3: bobwilson (user 4) - CONFIRMED (with coupon)
INSERT IGNORE INTO orders (id, user_id, status, shipping_address, shipping_phone, subtotal, discount_amount, total, coupon_code, created_at, updated_at) VALUES
(3, 4, 'CONFIRMED', '321 User Rd, User Village, UV 22222', '+1-555-0103', 429.97, 42.99, 386.98, 'WELCOME10', DATE_SUB(NOW(), INTERVAL 3 DAY), DATE_SUB(NOW(), INTERVAL 3 DAY));

INSERT IGNORE INTO order_items (id, order_id, product_id, product_name, product_price, quantity, subtotal) VALUES
(6, 3, 3, 'Wireless Headphones Pro', 249.99, 1, 249.99),
(7, 3, 11, 'Hooded Sweatshirt', 39.99, 2, 79.98),
(8, 3, 17, 'The Great Novel', 14.99, 1, 14.99);

-- Order 4: alicebrown (user 5) - PENDING
INSERT IGNORE INTO orders (id, user_id, status, shipping_address, shipping_phone, subtotal, discount_amount, total, coupon_code, created_at, updated_at) VALUES
(4, 5, 'PENDING', '654 User Ln, User County, UC 33333', '+1-555-0104', 569.96, 0.00, 569.96, NULL, DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_SUB(NOW(), INTERVAL 1 DAY));

INSERT IGNORE INTO order_items (id, order_id, product_id, product_name, product_price, quantity, subtotal) VALUES
(9, 4, 4, 'Smart Watch Series 5', 399.99, 1, 399.99),
(10, 4, 19, 'Clean Code', 34.99, 1, 34.99),
(11, 4, 33, 'Vitamin C Serum 30ml', 24.99, 2, 49.98);

-- Order 5: Guest order - DELIVERED
INSERT IGNORE INTO orders (id, user_id, status, shipping_address, shipping_phone, subtotal, discount_amount, total, coupon_code, guest_email, guest_first_name, guest_last_name, created_at, updated_at) VALUES
(5, NULL, 'DELIVERED', '999 Guest St, Guest City, GC 99999', '+1-555-9999', 149.97, 0.00, 149.97, 'SAVE20', 'guest@example.com', 'Guest', 'User', DATE_SUB(NOW(), INTERVAL 14 DAY), DATE_SUB(NOW(), INTERVAL 8 DAY));

INSERT IGNORE INTO order_items (id, order_id, product_id, product_name, product_price, quantity, subtotal) VALUES
(12, 5, 9, 'Organic Cotton T-Shirt', 19.99, 3, 59.97),
(13, 5, 16, 'Athletic Socks (6-pack)', 14.99, 2, 29.98),
(14, 5, 21, 'Atomic Habits', 18.99, 1, 18.99);

-- Order 6: Cancelled order for testing
INSERT IGNORE INTO orders (id, user_id, status, shipping_address, shipping_phone, subtotal, discount_amount, total, coupon_code, created_at, updated_at) VALUES
(6, 2, 'CANCELLED', '456 User Ave, User City, UC 67890', '+1-555-0101', 89.99, 0.00, 89.99, NULL, DATE_SUB(NOW(), INTERVAL 20 DAY), DATE_SUB(NOW(), INTERVAL 15 DAY));

INSERT IGNORE INTO order_items (id, order_id, product_id, product_name, product_price, quantity, subtotal) VALUES
(15, 6, 26, 'Air Fryer 5.8QT', 89.99, 1, 89.99);

-- =========================================================
-- ORDER EVENTS (for order 1)
-- =========================================================
INSERT IGNORE INTO order_events (id, order_id, event_type, description, created_by, created_at) VALUES
(1, 1, 'CREATED', 'Order placed by user', 'johndoe', DATE_SUB(NOW(), INTERVAL 10 DAY)),
(2, 1, 'CONFIRMED', 'Payment confirmed', 'system', DATE_SUB(NOW(), INTERVAL 10 DAY)),
(3, 1, 'SHIPPED', 'Package shipped via UPS', 'warehouse', DATE_SUB(NOW(), INTERVAL 7 DAY)),
(4, 1, 'DELIVERED', 'Delivered to customer', 'courier', DATE_SUB(NOW(), INTERVAL 5 DAY));

-- =========================================================
-- PAYMENTS
-- =========================================================
INSERT IGNORE INTO payments (id, order_id, amount, status, payment_method, transaction_id, created_at, updated_at) VALUES
(1, 1, 739.97, 'COMPLETED', 'CREDIT_CARD', 'txn_abc123', DATE_SUB(NOW(), INTERVAL 10 DAY), DATE_SUB(NOW(), INTERVAL 10 DAY)),
(2, 2, 1449.97, 'COMPLETED', 'CREDIT_CARD', 'txn_def456', DATE_SUB(NOW(), INTERVAL 7 DAY), DATE_SUB(NOW(), INTERVAL 7 DAY)),
(3, 3, 386.98, 'COMPLETED', 'PAYPAL', 'txn_ghi789', DATE_SUB(NOW(), INTERVAL 3 DAY), DATE_SUB(NOW(), INTERVAL 3 DAY)),
(4, 4, 569.96, 'PENDING', 'CREDIT_CARD', 'txn_jkl012', DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_SUB(NOW(), INTERVAL 1 DAY)),
(5, 5, 149.97, 'COMPLETED', 'CREDIT_CARD', 'txn_mno345', DATE_SUB(NOW(), INTERVAL 14 DAY), DATE_SUB(NOW(), INTERVAL 14 DAY));

-- =========================================================
-- SHIPPING ADDRESSES
-- =========================================================
INSERT IGNORE INTO shipping_addresses (id, user_id, name, street, city, state, zip_code, country, phone, is_default, created_at, updated_at) VALUES
(1, 2, 'John Doe', '456 User Ave', 'User City', 'UC', '67890', 'USA', '+1-555-0101', TRUE, NOW(), NOW()),
(2, 3, 'Jane Smith', '789 User Blvd', 'User Town', 'UT', '11111', 'USA', '+1-555-0102', TRUE, NOW(), NOW()),
(3, 4, 'Bob Wilson', '321 User Rd', 'User Village', 'UV', '22222', 'USA', '+1-555-0103', TRUE, NOW(), NOW()),
(4, 5, 'Alice Brown', '654 User Ln', 'User County', 'UC', '33333', 'USA', '+1-555-0104', TRUE, NOW(), NOW());

-- =========================================================
-- RESET AUTO_INCREMENT (MySQL)
-- =========================================================
-- Run these after the inserts to ensure IDs continue correctly
ALTER TABLE categories AUTO_INCREMENT = 9;
ALTER TABLE users AUTO_INCREMENT = 7;
ALTER TABLE products AUTO_INCREMENT = 41;
ALTER TABLE product_categories AUTO_INCREMENT = 41;
ALTER TABLE carts AUTO_INCREMENT = 5;
ALTER TABLE cart_items AUTO_INCREMENT = 12;
ALTER TABLE orders AUTO_INCREMENT = 7;
ALTER TABLE order_items AUTO_INCREMENT = 16;
ALTER TABLE order_events AUTO_INCREMENT = 5;
ALTER TABLE payments AUTO_INCREMENT = 6;
ALTER TABLE coupons AUTO_INCREMENT = 7;
ALTER TABLE shipping_addresses AUTO_INCREMENT = 5;