-- Additive only: existing accounts, reading records and teams remain intact.
CREATE TABLE IF NOT EXISTS web_push_subscriptions (
    id TEXT PRIMARY KEY,
    endpoint_hash TEXT UNIQUE NOT NULL,
    subscription TEXT NOT NULL,
    hour INTEGER NOT NULL,
    minute INTEGER NOT NULL,
    time_zone TEXT NOT NULL,
    completed_date TEXT,
    next_at INTEGER NOT NULL,
    retry_at INTEGER NOT NULL DEFAULT 0,
    lease_until INTEGER NOT NULL DEFAULT 0,
    attempts INTEGER NOT NULL DEFAULT 0,
    last_sent_date TEXT,
    last_test_at INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_web_push_due ON web_push_subscriptions(next_at, retry_at, lease_until);
