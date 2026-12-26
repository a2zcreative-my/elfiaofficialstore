-- elfia-store 0019 - every payment page an order was given (store v1.49.0).
--
-- orders.bill_id holds only the newest intent. A customer who pressed Pay
-- twice and paid on the first page was therefore never credited.
-- One row per intent. Older rows are kept, never overwritten.

CREATE TABLE payment_intents (
  intent_id TEXT PRIMARY KEY,
  order_id INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_payment_intents_order ON payment_intents(order_id);
INSERT OR IGNORE INTO payment_intents (intent_id, order_id)
  SELECT bill_id, id FROM orders WHERE substr(bill_id, 1, 3) = 'pi_';
