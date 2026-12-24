-- Google sign-in for tool submission user accounts.
CREATE TABLE IF NOT EXISTS auth_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subject_hash TEXT NOT NULL UNIQUE,
  email TEXT,
  display_name TEXT,
  avatar_url TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  last_sign_in_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS auth_oauth_requests (
  state_hash TEXT PRIMARY KEY,
  binding_hash TEXT NOT NULL,
  flow TEXT NOT NULL CHECK (flow IN ('oauth', 'one-tap')),
  destination TEXT NOT NULL DEFAULT '/submit',
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS auth_oauth_requests_expires_idx
  ON auth_oauth_requests (expires);

CREATE TABLE IF NOT EXISTS auth_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  expires INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS auth_sessions_user_idx
  ON auth_sessions (user_id);
CREATE INDEX IF NOT EXISTS auth_sessions_expires_idx
  ON auth_sessions (expires);

CREATE TABLE IF NOT EXISTS auth_login_rate (
  bucket TEXT PRIMARY KEY,
  hits INTEGER NOT NULL DEFAULT 0,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS auth_login_rate_expires_idx
  ON auth_login_rate (expires);

ALTER TABLE submit ADD COLUMN user_id INTEGER;
CREATE INDEX IF NOT EXISTS submit_user_idx
  ON submit (user_id, created_at DESC);
