-- Payment reversal tracking (a customer-side M-Pesa reversal does not arrive as a webhook; ops records it)
ALTER TABLE payments ADD COLUMN reversed_at TEXT;
ALTER TABLE payments ADD COLUMN reversal_reason TEXT;
ALTER TABLE payments ADD COLUMN queried_at TEXT;

-- Money leaving GDM: vendor withdrawals and buyer refunds, both paid via Daraja B2C.
-- id doubles as the B2C OriginatorConversationID, so a retried request can never pay twice.
CREATE TABLE payouts (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('vendor_payout','refund')),
  user_id TEXT NOT NULL REFERENCES users(id),
  order_id TEXT REFERENCES orders(id),
  phone TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  status TEXT NOT NULL CHECK (status IN ('pending_approval','queued','processing','success','failed','rejected')),
  conversation_id TEXT,
  mpesa_receipt TEXT,
  result_desc TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  approved_by TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  completed_at TEXT
);
CREATE INDEX idx_payouts_user ON payouts(user_id, created_at DESC);
CREATE INDEX idx_payouts_status ON payouts(status);
CREATE UNIQUE INDEX idx_payouts_one_refund_per_order ON payouts(order_id) WHERE kind = 'refund' AND status != 'rejected';

-- Replay protection for money-moving POSTs (client sends Idempotency-Key)
CREATE TABLE idempotency_keys (
  key TEXT PRIMARY KEY,
  request_hash TEXT NOT NULL,
  status INTEGER NOT NULL DEFAULT 0,
  body TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
