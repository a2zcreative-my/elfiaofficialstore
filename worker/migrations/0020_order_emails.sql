-- elfia-store 0020 - emails a customer gets about their order (store v1.61.0).
--
-- One row per email. The unique key is what stops the same email being
-- queued twice. No address is kept here: it is read from the order.

CREATE TABLE order_emails (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  kind TEXT NOT NULL,
  ref TEXT NOT NULL DEFAULT '',
  tries INTEGER NOT NULL DEFAULT 0,
  next_at TEXT NOT NULL DEFAULT (datetime('now')),
  done_at TEXT,
  result TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (order_id, kind, ref)
);
CREATE INDEX idx_order_emails_due ON order_emails(done_at, next_at);
