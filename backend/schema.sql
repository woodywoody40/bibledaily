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
    user_id        TEXT PRIMARY KEY,
    start_date     TEXT NOT NULL,           -- ISO "YYYY-MM-DD", the date of plan day 1
    completed_days TEXT NOT NULL DEFAULT '[]', -- JSON array of ints e.g. [1,2,3]
    current_streak INTEGER NOT NULL DEFAULT 0,
    updated_at     INTEGER DEFAULT (unixepoch()),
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

-- ── Reading Logs (for activity feed) ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reading_logs (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    TEXT NOT NULL,
    day_num    INTEGER NOT NULL,
    created_at INTEGER DEFAULT (unixepoch()),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_team_members_user ON team_members(user_id);
CREATE INDEX IF NOT EXISTS idx_team_members_team ON team_members(team_id);
CREATE INDEX IF NOT EXISTS idx_reading_logs_user ON reading_logs(user_id);
