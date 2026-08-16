CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  phone VARCHAR(20),
  password_hash VARCHAR(255),
  auth_provider VARCHAR(20) NOT NULL DEFAULT 'password',
  provider_id VARCHAR(255),
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL,
  last_login_at TIMESTAMPTZ,
  terms_accepted_at TIMESTAMPTZ,
  CONSTRAINT uq_users_provider UNIQUE (auth_provider, provider_id)
);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at);

CREATE TABLE IF NOT EXISTS admins (
  id UUID PRIMARY KEY,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY,
  brand VARCHAR(30) NOT NULL,
  brand_name VARCHAR(80) NOT NULL,
  size VARCHAR(10) NOT NULL,
  refill_price INTEGER NOT NULL,
  new_cylinder_fee INTEGER NOT NULL DEFAULT 2500,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL,
  CONSTRAINT uq_products_brand_size UNIQUE (brand, size)
);

CREATE TABLE IF NOT EXISTS orders (
  id VARCHAR(60) PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  order_access_token_hash CHAR(64),
  brand VARCHAR(30) NOT NULL,
  brand_name VARCHAR(80) NOT NULL,
  size VARCHAR(10) NOT NULL,
  type VARCHAR(10) NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price INTEGER NOT NULL,
  total INTEGER NOT NULL,
  customer_name VARCHAR(100) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  country VARCHAR(100) NOT NULL DEFAULT 'Kenya',
  region VARCHAR(100) NOT NULL,
  area VARCHAR(120) NOT NULL,
  address VARCHAR(250) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Pending',
  payment_status VARCHAR(30) NOT NULL DEFAULT 'Not required',
  payment_method VARCHAR(30) NOT NULL DEFAULT 'WhatsApp',
  mpesa_request_id VARCHAR(100),
  mpesa_receipt VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_access_token_hash ON orders(order_access_token_hash);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_country_region ON orders(country, region);
