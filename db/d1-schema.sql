CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  username TEXT NOT NULL DEFAULT '',
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  plan TEXT NOT NULL DEFAULT 'free',
  blocked INTEGER NOT NULL DEFAULT 0,
  active_seconds INTEGER NOT NULL DEFAULT 0,
  created INTEGER NOT NULL,
  last_login INTEGER,
  last_seen INTEGER NOT NULL DEFAULT 0,
  device_type TEXT NOT NULL DEFAULT '',
  device_os TEXT NOT NULL DEFAULT '',
  device_browser TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  uid TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  seen INTEGER NOT NULL,
  created INTEGER NOT NULL,
  heartbeat INTEGER NOT NULL,
  device TEXT NOT NULL,
  region TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS devices (
  uid TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  fingerprint TEXT NOT NULL,
  device TEXT NOT NULL,
  region TEXT NOT NULL,
  seen INTEGER NOT NULL,
  PRIMARY KEY(uid, fingerprint)
);

CREATE TABLE IF NOT EXISTS codes (
  email TEXT NOT NULL,
  purpose TEXT NOT NULL,
  digest TEXT NOT NULL,
  issued INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(email, purpose)
);

CREATE TABLE IF NOT EXISTS rate (
  bucket TEXT PRIMARY KEY,
  hits INTEGER NOT NULL,
  expires INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS usage_totals (
  uid TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  tokens INTEGER NOT NULL DEFAULT 0,
  measured INTEGER NOT NULL DEFAULT 0,
  unmeasured INTEGER NOT NULL DEFAULT 0,
  input_tokens INTEGER NOT NULL DEFAULT 0,
  output_tokens INTEGER NOT NULL DEFAULT 0,
  reasoning_tokens INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS usage_provider_totals (
  uid TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider_id TEXT NOT NULL,
  provider_name TEXT NOT NULL DEFAULT '',
  input_tokens INTEGER NOT NULL DEFAULT 0,
  output_tokens INTEGER NOT NULL DEFAULT 0,
  reasoning_tokens INTEGER NOT NULL DEFAULT 0,
  total_tokens INTEGER NOT NULL DEFAULT 0,
  requests INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(uid, provider_id)
);

CREATE TABLE IF NOT EXISTS usage_events (
  uid TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event TEXT NOT NULL,
  seen INTEGER NOT NULL,
  PRIMARY KEY(uid, event)
);

CREATE TABLE IF NOT EXISTS managed (
  id TEXT PRIMARY KEY,
  uid TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  model TEXT NOT NULL,
  secret TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS directory (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  description TEXT NOT NULL,
  free_models TEXT NOT NULL DEFAULT '',
  token_quota TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS activity_email_preferences (
  uid TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
  language TEXT NOT NULL DEFAULT 'fa' CHECK (language IN ('fa', 'en')),
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS activity_daily (
  uid TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  active_seconds INTEGER NOT NULL DEFAULT 0,
  tokens INTEGER NOT NULL DEFAULT 0,
  unmeasured_requests INTEGER NOT NULL DEFAULT 0,
  requests INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (uid, day)
);

CREATE TABLE IF NOT EXISTS activity_milestone_sends (
  uid TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  milestone TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'pending' CHECK (state IN ('pending', 'sent')),
  created_at INTEGER NOT NULL,
  sent_at INTEGER,
  PRIMARY KEY (uid, milestone)
);

CREATE TABLE IF NOT EXISTS activity_weekly_sends (
  uid TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  week_start TEXT NOT NULL,
  sent_at INTEGER NOT NULL,
  PRIMARY KEY (uid, week_start)
);

CREATE INDEX IF NOT EXISTS activity_daily_day_idx ON activity_daily(day);
CREATE INDEX IF NOT EXISTS activity_weekly_sends_period_idx ON activity_weekly_sends(week_start);
