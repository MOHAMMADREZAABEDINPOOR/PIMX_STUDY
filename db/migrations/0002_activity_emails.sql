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
