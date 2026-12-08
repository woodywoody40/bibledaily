import { Hono } from 'hono';
import type { Env } from './types';

/** Reading progress routes — all require a valid JWT. */
const reading = new Hono<{ Bindings: Env; Variables: { userId: string } }>();

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidStartDate(value: unknown): value is string {
    return typeof value === 'string'
        && DATE_RE.test(value)
        && !Number.isNaN(new Date(`${value}T00:00:00Z`).getTime());
}

function normalizeDays(value: unknown): number[] | null {
    if (!Array.isArray(value) || value.length > 365) return null;
    const days = value.filter(day => Number.isInteger(day) && day >= 1 && day <= 365);
    return days.length === value.length ? [...new Set(days)].sort((a, b) => a - b) : null;
}

function progressResponse(startDate: string, completedDays: number[], currentStreak: number) {
    return { startDate, completedDays, currentStreak };
}

reading.get('/', async (c) => {
    const userId = c.get('userId');
    const row = await c.env.DB.prepare(
        `SELECT user_id, start_date, completed_days, current_streak
         FROM reading_progress
         WHERE user_id = ?`
    ).bind(userId).first<{
        user_id: string;
        start_date: string;
        completed_days: string;
        current_streak: number;
    }>();

    if (!row) return c.json({ error: 'not_found' }, 404);

    let days: number[] = [];
    try {
        days = normalizeDays(JSON.parse(row.completed_days)) ?? [];
    } catch {
        days = [];
    }

    return c.json(progressResponse(row.start_date, days, row.current_streak ?? 0));
});

reading.patch('/', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json<{
        startDate?: string;
        completedDays?: number[];
        currentStreak?: number;
    }>().catch(() => ({} as {
        startDate?: string;
        completedDays?: number[];
        currentStreak?: number;
    }));

    if (body.startDate !== undefined && !isValidStartDate(body.startDate)) {
        return c.json({ error: 'invalid_start_date' }, 400);
    }

    let clientDone: number[] | undefined;
    if (body.completedDays !== undefined) {
        const normalized = normalizeDays(body.completedDays);
        if (!normalized) return c.json({ error: 'invalid_completed_days' }, 400);
        clientDone = normalized;
    }

    if (body.currentStreak !== undefined
        && (!Number.isInteger(body.currentStreak) || body.currentStreak < 0 || body.currentStreak > 365)) {
        return c.json({ error: 'invalid_streak' }, 400);
    }

    const existing = await c.env.DB.prepare(
        'SELECT start_date, completed_days, current_streak FROM reading_progress WHERE user_id = ?'
    ).bind(userId).first<{ start_date: string; completed_days: string; current_streak: number }>();

    if (!existing) {
        const startDate = body.startDate ?? new Date().toISOString().slice(0, 10);
        const done = clientDone ?? [];
        await c.env.DB.prepare(
            `INSERT INTO reading_progress
             (user_id, start_date, completed_days, current_streak)
             VALUES (?, ?, ?, ?)`
        ).bind(userId, startDate, JSON.stringify(done), body.currentStreak ?? 0).run();

        return c.json(progressResponse(startDate, done, body.currentStreak ?? 0));
    }

    let serverDone: number[] = [];
    try {
        serverDone = normalizeDays(JSON.parse(existing.completed_days)) ?? [];
    } catch {
        serverDone = [];
    }

    const merged = [...new Set([...serverDone, ...(clientDone ?? [])])].sort((a, b) => a - b);
    const newDays = merged.filter(day => !serverDone.includes(day));
    const startDate = body.startDate ?? existing.start_date;
    const currentStreak = body.currentStreak ?? existing.current_streak ?? 0;

    const statements = [
        c.env.DB.prepare(
            `UPDATE reading_progress
             SET start_date = ?, completed_days = ?, current_streak = ?, updated_at = unixepoch()
             WHERE user_id = ?`
        ).bind(startDate, JSON.stringify(merged), currentStreak, userId),
    ];
    for (const day of newDays) {
        statements.push(
            c.env.DB.prepare('INSERT INTO reading_logs (user_id, day_num) VALUES (?, ?)').bind(userId, day)
        );
    }
    await c.env.DB.batch(statements);

    return c.json(progressResponse(startDate, merged, currentStreak));
});

/** Reset is explicit so offline resets can be replayed instead of resurrecting old days. */
reading.post('/reset', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json<{ startDate?: string }>().catch(() => ({} as { startDate?: string }));
    if (body.startDate !== undefined && !isValidStartDate(body.startDate)) {
        return c.json({ error: 'invalid_start_date' }, 400);
    }

    const startDate = body.startDate ?? new Date().toISOString().slice(0, 10);

    await c.env.DB.batch([
        c.env.DB.prepare(
            `INSERT INTO reading_progress (user_id, start_date, completed_days, current_streak)
             VALUES (?, ?, '[]', 0)
             ON CONFLICT(user_id) DO UPDATE SET
                start_date = excluded.start_date,
                completed_days = '[]',
                current_streak = 0,
                updated_at = unixepoch()`
        ).bind(userId, startDate),
        c.env.DB.prepare('DELETE FROM reading_logs WHERE user_id = ?').bind(userId),
    ]);

    return c.json(progressResponse(startDate, [], 0));
});

export default reading;
