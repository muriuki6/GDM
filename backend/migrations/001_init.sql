CREATE TABLE users (
  id TEXT PRIMARY KEY,
  phone TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('buyer','vendor','admin')),
  avatar TEXT,
  points_balance INTEGER NOT NULL DEFAULT 0 CHECK (points_balance >= 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE otp_codes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phone TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  consumed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_otp_phone ON otp_codes(phone, id DESC);

CREATE TABLE vendors (
  user_id TEXT PRIMARY KEY REFERENCES users(id),
  business_name TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT 'Gikomba',
  is_pro INTEGER NOT NULL DEFAULT 0,
  kebs_verified INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE products (
  id TEXT PRIMARY KEY,
  vendor_id TEXT NOT NULL REFERENCES vendors(user_id),
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price > 0),
  image TEXT NOT NULL,
  grade TEXT NOT NULL CHECK (grade IN ('A','B','C')),
  service_life_months INTEGER NOT NULL CHECK (service_life_months > 0),
  is_eco_certified INTEGER NOT NULL DEFAULT 0,
  fabric_type TEXT NOT NULL,
  origin TEXT NOT NULL,
  importer_id TEXT NOT NULL,
  kebs_certified INTEGER NOT NULL DEFAULT 0,
  measurements TEXT NOT NULL DEFAULT '{}',
  defects TEXT NOT NULL DEFAULT '[]',
  transparency_score INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending_qc' CHECK (status IN ('pending_qc','active','reserved','sold','rejected')),
  qc_note TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_products_status ON products(status, category);
CREATE INDEX idx_products_vendor ON products(vendor_id);

CREATE TABLE orders (
  id TEXT PRIMARY KEY,
  buyer_id TEXT NOT NULL REFERENCES users(id),
  product_id TEXT NOT NULL REFERENCES products(id),
  vendor_id TEXT NOT NULL REFERENCES vendors(user_id),
  price INTEGER NOT NULL,
  commission INTEGER NOT NULL,
  vendor_amount INTEGER NOT NULL,
  points_redeemed INTEGER NOT NULL DEFAULT 0,
  amount_due INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN
    ('pending_payment','in_escrow','dispatched','delivered','confirmed','released','disputed','refunded','cancelled','expired')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  expires_at TEXT NOT NULL,
  paid_at TEXT, dispatched_at TEXT, delivered_at TEXT, confirmed_at TEXT, release_at TEXT, released_at TEXT,
  dispute_reason TEXT, resolution TEXT
);
CREATE INDEX idx_orders_buyer ON orders(buyer_id, created_at DESC);
CREATE INDEX idx_orders_vendor ON orders(vendor_id, created_at DESC);
CREATE INDEX idx_orders_status ON orders(status);

CREATE TABLE order_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT NOT NULL REFERENCES orders(id),
  status TEXT NOT NULL,
  note TEXT,
  actor_id TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_events_order ON order_events(order_id, id);

CREATE TABLE payments (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id),
  phone TEXT NOT NULL,
  amount INTEGER NOT NULL,
  merchant_request_id TEXT,
  checkout_request_id TEXT UNIQUE,
  mpesa_receipt TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','success','failed')),
  result_desc TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  completed_at TEXT
);
CREATE INDEX idx_payments_order ON payments(order_id);

-- Immutable audit trail behind the vendor's "Digital Financial Ledger".
CREATE TABLE ledger_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vendor_id TEXT NOT NULL REFERENCES vendors(user_id),
  order_id TEXT NOT NULL REFERENCES orders(id),
  kind TEXT NOT NULL CHECK (kind IN ('sale','commission','escrow_release','refund')),
  amount INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_ledger_vendor ON ledger_entries(vendor_id, id DESC);

CREATE TABLE closet_items (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  order_id TEXT NOT NULL UNIQUE REFERENCES orders(id),
  product_id TEXT NOT NULL REFERENCES products(id),
  acquired_at TEXT NOT NULL,
  service_life_end TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','returned')),
  returned_at TEXT,
  collection_point TEXT,
  points_earned INTEGER NOT NULL DEFAULT 0,
  weight_kg REAL NOT NULL DEFAULT 0
);
CREATE INDEX idx_closet_user ON closet_items(user_id, status);

CREATE TABLE points_transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users(id),
  delta INTEGER NOT NULL,
  reason TEXT NOT NULL,
  ref TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_points_user ON points_transactions(user_id, id DESC);
