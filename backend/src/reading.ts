import { Hono } from 'hono';
import type { Env } from './types';

/** Reading progress routes — all require valid JWT (set by middleware in index.ts) */
const reading = new Hono<{ Bindings: Env; Variables: { userId: string } }>();

// GET /api/reading — fetch current user's progress
reading.get('/', async (c) => {
    const userId = c.get('userId');
    const row = await c.env.DB.prepare(
        'SELECT * FROM reading_progress WHERE user_id = ?'
    ).bind(userId).first<{
        user_id: string; start_date: string; completed_days: string; current_streak: number;
    }>();
    if (!row) return c.json({ error: 'not_found' }, 404);

    return c.json({
        startDate: row.start_date,
        completedDays: JSON.parse(row.completed_days) as number[],
        currentStreak: row.current_streak,
    });
});

// PATCH /api/reading — sync reading progress from app
reading.patch('/', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json<{
        startDate?: string;
        completedDays?: number[];
        currentStreak?: number;
    }>();

    const existing = await c.env.DB.prepare(
        'SELECT completed_days FROM reading_progress WHERE user_id = ?'
    ).bind(userId).first<{ completed_days: string }>();

    if (!existing) {
        // Create fresh progress
        const today = new Date().toISOString().slice(0, 10);
        await c.env.DB.prepare(
            `INSERT INTO reading_progress (user_id, start_date, completed_days, current_streak)
             VALUES (?, ?, ?, ?)`
        ).bind(
            userId,
            body.startDate ?? today,
            JSON.stringify(body.completedDays ?? []),
            body.currentStreak ?? 0,
        ).run();
        return c.json({ completedDays: body.completedDays ?? [] });
    } else {
        // Merge completed days (union — never remove days on server)
        const serverDone = JSON.parse(existing.completed_days) as number[];
        const clientDone = body.completedDays ?? [];

        // Find newly completed days to log them
        const newDays = clientDone.filter(d => !serverDone.includes(d));
        const merged = [...new Set([...serverDone, ...clientDone])].sort((a, b) => a - b);

        const fields: string[] = ['completed_days = ?', 'updated_at = unixepoch()'];
        const values: unknown[] = [JSON.stringify(merged)];

        if (body.startDate) { fields.push('start_date = ?'); values.push(body.startDate); }
        if (body.currentStreak !== undefined) { fields.push('current_streak = ?'); values.push(body.currentStreak); }

        const setClause = fields.join(', ');

        // Use batch to update progress and insert logs
        const statements = [
            c.env.DB.prepare(`UPDATE reading_progress SET ${setClause} WHERE user_id = ?`).bind(...values, userId)
        ];

        for (const day of newDays) {
            statements.push(
                c.env.DB.prepare('INSERT INTO reading_logs (user_id, day_num) VALUES (?, ?)').bind(userId, day)
            );
        }

        await c.env.DB.batch(statements);

        return c.json({ completedDays: merged });
    }
});

export default reading;
