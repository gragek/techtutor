CREATE TABLE IF NOT EXISTS conversation_shares (
  id SERIAL PRIMARY KEY,
  conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS conversation_shares_token_idx ON conversation_shares(token);

CREATE TABLE IF NOT EXISTS search_events (
  id SERIAL PRIMARY KEY,
  query TEXT NOT NULL,
  result_count INTEGER NOT NULL,
  source TEXT NOT NULL DEFAULT 'global',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS search_events_created_at_idx ON search_events(created_at);
