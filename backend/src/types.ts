import type { D1Database } from '@cloudflare/workers-types';

export interface Env {
    DB: D1Database;
    WEB_PUSH_KEYS?: string;
    LINE_CHANNEL_ID: string;
    LINE_CHANNEL_SECRET: string;
    JWT_SECRET: string;
    APP_SCHEME: string;   // "bibledaily"
    FRONTEND_URL: string;
}

export interface JWTPayload {
    sub: string;       // user UUID
    lineId: string;
    name: string;
    pic: string;
    iat: number;
    exp: number;
}

export interface User {
    id: string;
    line_id: string;
    display_name: string;
    picture_url: string;
    created_at: number;
    updated_at: number;
}

export interface ReadingProgress {
    user_id: string;
    start_date: string;
    completed_days: number[];
    current_streak: number;
    updated_at: number;
}

export interface Team {
    id: string;
    name: string;
    created_by: string;
    created_at: number;
}

export interface TeamMember {
    team_id: string;
    user_id: string;
    joined_at: number;
    // Joined from users:
    display_name?: string;
    picture_url?: string;
    // Joined from reading_progress:
    current_day?: number;
    completed_count?: number;
    current_streak?: number;
}
