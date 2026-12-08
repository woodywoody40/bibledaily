-- BibleDaily D1 Schema
-- Run: wrangler d1 execute bibledaily-db --remote --file=schema.sql

-- ── Users ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
    id           TEXT PRIMARY KEY,          -- UUID v4
    line_id      TEXT UNIQUE NOT NULL,      -- LINE UID e.g. "Uxxxxxxxx"
    display_name TEXT NOT NULL,
    picture_url  TEXT DEFAULT '',
    created_at   INTEGER DEFAULT (unixepoch()),
    updated_at   INTEGER DEFAULT (unixepoch())
);

-- ── Reading Progress ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reading_progress (
    user_id              TEXT PRIMARY KEY,
    start_date           TEXT NOT NULL,              -- ISO "YYYY-MM-DD"
    completed_days       TEXT NOT NULL DEFAULT '[]', -- JSON array of ints
    current_streak       INTEGER NOT NULL DEFAULT 0,
    updated_at           INTEGER DEFAULT (unixepoch()),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ── Teams ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS teams (
    id         TEXT PRIMARY KEY,           -- 6-char uppercase invite code
    name       TEXT NOT NULL,
    created_by TEXT NOT NULL,
    created_at INTEGER DEFAULT (unixepoch()),
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
);

-- ── Team Members ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS team_members (
    team_id   TEXT NOT NULL,
    user_id   TEXT NOT NULL,
    joined_at INTEGER DEFAULT (unixepoch()),
    PRIMARY KEY (team_id, user_id),
    FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ── Reading Logs (for activity feed) ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reading_logs (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    TEXT NOT NULL,
    day_num    INTEGER NOT NULL,
    created_at INTEGER DEFAULT (unixepoch()),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ── Push Tokens (for Nudge notifications) ───────────────────────────────────
-- One token per user per device (upsert on login / token refresh)
CREATE TABLE IF NOT EXISTS push_tokens (
    user_id    TEXT NOT NULL,
    token      TEXT NOT NULL,
    platform   TEXT DEFAULT 'unknown',     -- 'android' | 'ios'
    updated_at INTEGER DEFAULT (unixepoch()),
    PRIMARY KEY (user_id, token),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ── Quarter Milestones ─────────────────────────────────────────────────────
-- Default quarters use 1–4; user-defined ranges use quarter = 0.
CREATE TABLE IF NOT EXISTS quarter_records (
    id              TEXT PRIMARY KEY,
    user_id         TEXT NOT NULL,
    quarter         INTEGER NOT NULL DEFAULT 0,
    label           TEXT NOT NULL,
    start_day       INTEGER NOT NULL,
    end_day         INTEGER NOT NULL,
    completed_at    INTEGER,
    is_custom       INTEGER NOT NULL DEFAULT 0,
    fully_completed INTEGER,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_team_members_user ON team_members(user_id);
CREATE INDEX IF NOT EXISTS idx_team_members_team ON team_members(team_id);
CREATE INDEX IF NOT EXISTS idx_reading_logs_user ON reading_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_push_tokens_user  ON push_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_quarter_records_user ON quarter_records(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_quarter_records_default
    ON quarter_records(user_id, quarter) WHERE is_custom = 0;

-- Durable PWA daily reminders (also in migrations/0001_web_push.sql).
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
