import { Hono } from 'hono';
import type { Env } from './types';

/** Reading progress routes — all require valid JWT (set by middleware in index.ts) */
const reading = new Hono<{ Bindings: Env; Variables: { userId: string } }>();

// GET /api/reading — fetch current user's progress (including freeze data)
reading.get('/', async (c) => {
    const userId = c.get('userId');
    const row = await c.env.DB.prepare(
        'SELECT * FROM reading_progress WHERE user_id = ?'
    ).bind(userId).first<{
        user_id: string;
        start_date: string;
        completed_days: string;
        current_streak: number;
        freeze_tickets: number;
        last_freeze_used_date: string | null;
    }>();
    if (!row) return c.json({ error: 'not_found' }, 404);

    return c.json({
        startDate: row.start_date,
        completedDays: JSON.parse(row.completed_days) as number[],
        currentStreak: row.current_streak,
        freezeTickets: row.freeze_tickets ?? 0,
        lastFreezeUsedDate: row.last_freeze_used_date ?? null,
    });
});

// PATCH /api/reading — sync reading progress from app
reading.patch('/', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json<{
        startDate?: string;
        completedDays?: number[];
        currentStreak?: number;
        freezeTickets?: number;
        lastFreezeUsedDate?: string | null;
    }>();

    const existing = await c.env.DB.prepare(
        'SELECT completed_days, freeze_tickets FROM reading_progress WHERE user_id = ?'
    ).bind(userId).first<{ completed_days: string; freeze_tickets: number }>();

    if (!existing) {
        // Create fresh progress
        const today = new Date().toISOString().slice(0, 10);
        await c.env.DB.prepare(
            `INSERT INTO reading_progress
             (user_id, start_date, completed_days, current_streak, freeze_tickets, last_freeze_used_date)
             VALUES (?, ?, ?, ?, ?, ?)`
        ).bind(
            userId,
            body.startDate ?? today,
            JSON.stringify(body.completedDays ?? []),
            body.currentStreak ?? 0,
            body.freezeTickets ?? 0,
            body.lastFreezeUsedDate ?? null,
        ).run();
        return c.json({
            completedDays: body.completedDays ?? [],
            freezeTickets: body.freezeTickets ?? 0,
        });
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
        // Freeze fields — use server-max to prevent ticket inflation on re-sync
        if (body.freezeTickets !== undefined) {
            const serverTickets = existing.freeze_tickets ?? 0;
            // Take the higher value (generous merge — client might have earned offline)
            const mergedTickets = Math.min(Math.max(serverTickets, body.freezeTickets), 3);
            fields.push('freeze_tickets = ?');
            values.push(mergedTickets);
        }
        if (body.lastFreezeUsedDate !== undefined) {
            fields.push('last_freeze_used_date = ?');
            values.push(body.lastFreezeUsedDate);
        }

        const setClause = fields.join(', ');
        const updateStmt = c.env.DB.prepare(
            `UPDATE reading_progress SET ${setClause} WHERE user_id = ?`
        ).bind(...values, userId);

        const statements: any[] = [updateStmt];

        for (const day of newDays) {
            statements.push(
                c.env.DB.prepare('INSERT INTO reading_logs (user_id, day_num) VALUES (?, ?)').bind(userId, day)
            );
        }

        await c.env.DB.batch(statements);

        // Return the authoritative merged freeze_tickets value
        const finalRow = await c.env.DB.prepare(
            'SELECT freeze_tickets, last_freeze_used_date FROM reading_progress WHERE user_id = ?'
        ).bind(userId).first<{ freeze_tickets: number; last_freeze_used_date: string | null }>();

        return c.json({
            completedDays: merged,
            freezeTickets: finalRow?.freeze_tickets ?? 0,
            lastFreezeUsedDate: finalRow?.last_freeze_used_date ?? null,
        });
    }
});

export default reading;
