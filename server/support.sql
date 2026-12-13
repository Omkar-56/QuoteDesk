CREATE TABLE IF NOT EXISTS store_accounts (
  id SERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer','agent')),
  failures INTEGER NOT NULL DEFAULT 0,
  last_failure TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS store_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES store_accounts(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE IF NOT EXISTS store_tickets (
  id SERIAL PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES store_accounts(id),
  subject TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Delivery','Damaged stationery','Returns','Product question','Payment')),
  order_number TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open','In progress','Resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE store_tickets ADD COLUMN IF NOT EXISTS assigned_to INTEGER REFERENCES store_accounts(id);
CREATE INDEX IF NOT EXISTS store_tickets_customer ON store_tickets(customer_id, updated_at DESC);
CREATE TABLE IF NOT EXISTS store_messages (
  id SERIAL PRIMARY KEY,
  ticket_id INTEGER NOT NULL REFERENCES store_tickets(id),
  sender_id INTEGER NOT NULL REFERENCES store_accounts(id),
  author TEXT NOT NULL CHECK (author IN ('Customer','Support agent')),
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS store_ticket_thread ON store_messages(ticket_id,id);
ALTER TABLE store_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_messages ENABLE ROW LEVEL SECURITY;
