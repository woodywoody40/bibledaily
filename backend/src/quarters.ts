import { Hono } from 'hono';
import type { Env } from './types';

const quarters = new Hono<{ Bindings: Env; Variables: { userId: string } }>();

// Default quarter split (pre-calculated for 365-day plan)
const DEFAULT_QUARTERS = [
    { quarter: 1, label: '第一季', start_day: 1, end_day: 91 },
    { quarter: 2, label: '第二季', start_day: 92, end_day: 182 },
    { quarter: 3, label: '第三季', start_day: 183, end_day: 273 },
    { quarter: 4, label: '第四季', start_day: 274, end_day: 365 },
];

/** Calculate current plan day from start_date */
function calcCurrentDay(startDate: string): number {
    const start = new Date(startDate + 'T00:00:00');
    const today = new Date();
    const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const startDateObj = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const diff = Math.round((todayDate.getTime() - startDateObj.getTime()) / (1000 * 60 * 60 * 24));
    return Math.max(1, Math.min(diff + 1, 365));
}

// ── GET /api/quarters — get quarter definitions + progress + settlement ────
quarters.get('/', async (c) => {
    const userId = c.get('userId');

    const progress = await c.env.DB.prepare(
        'SELECT start_date, completed_days FROM reading_progress WHERE user_id = ?'
    ).bind(userId).first<{ start_date: string; completed_days: string }>();

    if (!progress) {
        return c.json({ error: 'no_reading_progress' }, 404);
    }

    const completedDays: number[] = JSON.parse(progress.completed_days || '[]');
    const currentDay = calcCurrentDay(progress.start_date);

    // Get all quarter records for this user
    const { results: records } = await c.env.DB.prepare(
        'SELECT * FROM quarter_records WHERE user_id = ? ORDER BY start_day'
    ).bind(userId).all() as {
        results: {
            id: string; quarter: number; label: string;
            start_day: number; end_day: number;
            completed_at: number | null; is_custom: number;
            fully_completed: number | null;
        }[];
    };

    const existingMap = new Map<number, typeof records[number]>();
    const customQuarters: typeof records = [];

    for (const r of records) {
        if (r.is_custom) {
            customQuarters.push(r);
        } else {
            existingMap.set(r.quarter, r);
        }
    }

    // Build the full quarter list
    const quarters = DEFAULT_QUARTERS.map(dq => {
        const existing = existingMap.get(dq.quarter);
        const totalDays = dq.end_day - dq.start_day + 1;
        const completedCount = completedDays.filter(d => d >= dq.start_day && d <= dq.end_day).length;
        const allDone = completedCount === totalDays;
        const isPast = currentDay > dq.end_day;
        const settled = existing?.completed_at != null;
        const fullyCompleted = existing?.fully_completed === 1;

        // Determine status
        let status: 'done' | 'settled' | 'pending' = 'pending';
        if (settled && fullyCompleted) status = 'done';
        else if (settled) status = 'settled';
        else if (allDone) status = 'done'; // all done but not yet persisted (edge case)

        return {
            id: existing?.id ?? null,
            quarter: dq.quarter,
            label: dq.label,
            start_day: dq.start_day,
            end_day: dq.end_day,
            completed_at: existing?.completed_at ?? null,
            is_custom: false,
            fully_completed: fullyCompleted,
            status,
            is_past: isPast,
            totalDays,
            completedCount,
            pct: Math.round((completedCount / totalDays) * 100),
        };
    });

    // Add custom quarters
    for (const cq of customQuarters) {
        const totalDays = cq.end_day - cq.start_day + 1;
        const completedCount = completedDays.filter(d => d >= cq.start_day && d <= cq.end_day).length;
        const settled = cq.completed_at != null;
        const fullyCompleted = cq.fully_completed === 1;

        let status: 'done' | 'settled' | 'pending' = 'pending';
        if (settled && fullyCompleted) status = 'done';
        else if (settled) status = 'settled';
        else if (completedCount === totalDays) status = 'done';

        quarters.push({
            id: cq.id,
            quarter: 0,
            label: cq.label,
            start_day: cq.start_day,
            end_day: cq.end_day,
            completed_at: cq.completed_at,
            is_custom: true,
            fully_completed: fullyCompleted,
            status,
            is_past: currentDay > cq.end_day,
            totalDays,
            completedCount,
            pct: Math.round((completedCount / totalDays) * 100),
        });
    }

    return c.json({ quarters, currentDay });
});

// ── POST /api/quarters — create a custom quarter ───────────────────────────
quarters.post('/', async (c) => {
    const userId = c.get('userId');
    const { label, start_day, end_day } = await c.req.json<{
        label: string; start_day: number; end_day: number;
    }>();

    if (!label?.trim()) return c.json({ error: 'label_required' }, 400);
    if (!start_day || !end_day) return c.json({ error: 'start_end_required' }, 400);
    if (start_day < 1 || end_day > 365) return c.json({ error: 'day_out_of_range' }, 400);
    if (start_day > end_day) return c.json({ error: 'start_after_end' }, 400);

    const id = crypto.randomUUID();
    await c.env.DB.prepare(
        `INSERT INTO quarter_records (id, user_id, quarter, label, start_day, end_day, is_custom)
         VALUES (?, ?, 0, ?, ?, ?, 1)`
    ).bind(id, userId, label.trim(), start_day, end_day).run();

    return c.json({ id, label: label.trim(), start_day, end_day, is_custom: true }, 201);
});

// ── PUT /api/quarters/:id/custom — update a custom quarter ─────────────────
quarters.put('/:id/custom', async (c) => {
    const userId = c.get('userId');
    const recordId = c.req.param('id');
    const { label, start_day, end_day } = await c.req.json<{
        label?: string; start_day?: number; end_day?: number;
    }>();

    const record = await c.env.DB.prepare(
        'SELECT * FROM quarter_records WHERE id = ? AND user_id = ? AND is_custom = 1'
    ).bind(recordId, userId).first();
    if (!record) return c.json({ error: 'not_found' }, 404);

    const updates: string[] = [];
    const values: unknown[] = [];

    if (label !== undefined) { updates.push('label = ?'); values.push(label.trim()); }
    if (start_day !== undefined) { updates.push('start_day = ?'); values.push(start_day); }
    if (end_day !== undefined) { updates.push('end_day = ?'); values.push(end_day); }

    if (updates.length === 0) return c.json({ error: 'nothing_to_update' }, 400);

    values.push(recordId);
    await c.env.DB.prepare(
        `UPDATE quarter_records SET ${updates.join(', ')} WHERE id = ?`
    ).bind(...values).run();

    return c.json({ ok: true });
});

// ── DELETE /api/quarters/:id — delete a custom quarter ─────────────────────
quarters.delete('/:id', async (c) => {
    const userId = c.get('userId');
    const recordId = c.req.param('id');

    const record = await c.env.DB.prepare(
        'SELECT * FROM quarter_records WHERE id = ? AND user_id = ? AND is_custom = 1'
    ).bind(recordId, userId).first();
    if (!record) return c.json({ error: 'not_found_or_not_custom' }, 404);

    await c.env.DB.prepare('DELETE FROM quarter_records WHERE id = ?').bind(recordId).run();
    return c.json({ ok: true });
});

// ── POST /api/quarters/check — check and settle quarters ───────────────────
// Two settlement triggers:
//   1. Full completion → all days in range done → fully_completed = 1
//   2. Time passed → currentDay > endDay → auto-settle with actual stats
quarters.post('/check', async (c) => {
    const userId = c.get('userId');

    const progress = await c.env.DB.prepare(
        'SELECT start_date, completed_days FROM reading_progress WHERE user_id = ?'
    ).bind(userId).first<{ start_date: string; completed_days: string }>();

    if (!progress) return c.json({ error: 'no_progress' }, 404);

    const completedDays: number[] = JSON.parse(progress.completed_days || '[]');
    const currentDay = calcCurrentDay(progress.start_date);

    // Get all quarter records for this user
    const { results: records } = await c.env.DB.prepare(
        'SELECT * FROM quarter_records WHERE user_id = ?'
    ).bind(userId).all() as {
        results: {
            id: string; quarter: number; label: string;
            start_day: number; end_day: number;
            completed_at: number | null; is_custom: number;
            fully_completed: number | null;
        }[];
    };

    // Build all quarter definitions (default + custom)
    // Include BOTH unsettled quarters AND already-settled ones (for upgrade check)
    const defaultIds: Record<number, string> = {};
    const allQuarters: {
        id: string; quarter: number; label: string;
        start_day: number; end_day: number; is_custom: number;
        completed_at: number | null; fully_completed: number | null;
    }[] = [];

    for (const dq of DEFAULT_QUARTERS) {
        const existing = records.find(r => r.quarter === dq.quarter && !r.is_custom);
        if (existing) {
            defaultIds[dq.quarter] = existing.id;
            // Include if unsettled OR settled-but-not-fully-completed (for upgrade)
            if (!existing.completed_at || existing.fully_completed === 0) {
                allQuarters.push({
                    id: existing.id, quarter: dq.quarter, label: dq.label,
                    start_day: dq.start_day, end_day: dq.end_day, is_custom: 0,
                    completed_at: existing.completed_at,
                    fully_completed: existing.fully_completed,
                });
            }
        } else {
            const id = crypto.randomUUID();
            await c.env.DB.prepare(
                `INSERT INTO quarter_records (id, user_id, quarter, label, start_day, end_day)
                 VALUES (?, ?, ?, ?, ?, ?)`
            ).bind(id, userId, dq.quarter, dq.label, dq.start_day, dq.end_day).run();
            defaultIds[dq.quarter] = id;
            allQuarters.push({
                id, quarter: dq.quarter, label: dq.label,
                start_day: dq.start_day, end_day: dq.end_day, is_custom: 0,
                completed_at: null, fully_completed: null,
            });
        }
    }

    // Add custom quarters (unsettled OR settled-but-not-fully-completed)
    for (const r of records) {
        if (r.is_custom && (!r.completed_at || r.fully_completed === 0)) {
            allQuarters.push({
                id: r.id, quarter: 0, label: r.label,
                start_day: r.start_day, end_day: r.end_day, is_custom: 1,
                completed_at: r.completed_at, fully_completed: r.fully_completed,
            });
        }
    }

    const now = Math.floor(Date.now() / 1000);
    const newlyCompleted: { id: string; label: string; quarter: number; type: 'full' | 'settled' | 'upgraded' }[] = [];

    for (const q of allQuarters) {
        const totalDays = q.end_day - q.start_day + 1;
        const qCompletedCount = completedDays.filter(
            d => d >= q.start_day && d <= q.end_day
        ).length;
        const allDone = qCompletedCount === totalDays;
        const isPast = currentDay > q.end_day;
        const wasSettled = q.completed_at != null && q.fully_completed === 0;

        // Trigger 1: Full completion (new or upgrade from settled)
        if (allDone && !wasSettled) {
            // Fresh full completion
            await c.env.DB.prepare(
                'UPDATE quarter_records SET completed_at = ?, fully_completed = 1 WHERE id = ?'
            ).bind(now, q.id).run();
            newlyCompleted.push({ id: q.id, label: q.label, quarter: q.quarter, type: 'full' });
        } else if (allDone && wasSettled) {
            // Upgrade: was auto-settled, now fully completed via catch-up
            await c.env.DB.prepare(
                'UPDATE quarter_records SET fully_completed = 1 WHERE id = ?'
            ).bind(q.id).run();
            newlyCompleted.push({ id: q.id, label: q.label, quarter: q.quarter, type: 'upgraded' });
        }
        // Trigger 2: Time passed — auto-settle (only for never-settled quarters)
        else if (isPast && !q.completed_at) {
            await c.env.DB.prepare(
                'UPDATE quarter_records SET completed_at = ?, fully_completed = 0 WHERE id = ?'
            ).bind(now, q.id).run();
            newlyCompleted.push({ id: q.id, label: q.label, quarter: q.quarter, type: 'settled' });
        }
    }

    const fullCount = newlyCompleted.filter(n => n.type === 'full').length;
    const settledCount = newlyCompleted.filter(n => n.type === 'settled').length;
    const upgradedCount = newlyCompleted.filter(n => n.type === 'upgraded').length;

    const parts: string[] = [];
    if (fullCount > 0) parts.push(`🎉 ${newlyCompleted.filter(n => n.type === 'full').map(n => n.label).join('、')} 全部完成！`);
    if (upgradedCount > 0) parts.push(`⬆️ ${newlyCompleted.filter(n => n.type === 'upgraded').map(n => n.label).join('、')} 補讀完成，升等為全部完成！`);
    if (settledCount > 0) parts.push(`📋 ${newlyCompleted.filter(n => n.type === 'settled').map(n => n.label).join('、')} 已自動結算。`);
    const message = parts.join('\n');

    return c.json({ newlyCompleted, message });
});

// ── GET /api/quarters/records — get all settled quarter records ────────────
quarters.get('/records', async (c) => {
    const userId = c.get('userId');

    const { results } = await c.env.DB.prepare(
        `SELECT id, quarter, label, start_day, end_day, completed_at, is_custom, fully_completed
         FROM quarter_records
         WHERE user_id = ? AND completed_at IS NOT NULL
         ORDER BY completed_at DESC`
    ).bind(userId).all() as {
        results: {
            id: string; quarter: number; label: string;
            start_day: number; end_day: number;
            completed_at: number; is_custom: number;
            fully_completed: number | null;
        }[];
    };

    return c.json({ records: results });
});

export default quarters;
