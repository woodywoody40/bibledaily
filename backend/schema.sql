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
    freeze_tickets       INTEGER NOT NULL DEFAULT 0, -- 安息日券張數 (0–3)
    last_freeze_used_date TEXT DEFAULT NULL,         -- ISO "YYYY-MM-DD" or NULL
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

-- ── Migration helpers (run manually if table already exists) ─────────────────
-- ALTER TABLE reading_progress ADD COLUMN freeze_tickets INTEGER NOT NULL DEFAULT 0;
-- ALTER TABLE reading_progress ADD COLUMN last_freeze_used_date TEXT DEFAULT NULL;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_team_members_user ON team_members(user_id);
CREATE INDEX IF NOT EXISTS idx_team_members_team ON team_members(team_id);
CREATE INDEX IF NOT EXISTS idx_reading_logs_user ON reading_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_push_tokens_user  ON push_tokens(user_id);
