import { Hono } from 'hono';
import type { Env } from './types';

const teams = new Hono<{ Bindings: Env; Variables: { userId: string } }>();

function genCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

// ── Expo Push helper ──────────────────────────────────────────────────────────
async function sendExpoPush(tokens: string[], title: string, body: string, data?: object) {
    if (!tokens.length) return;
    const messages = tokens.map(to => ({
        to,
        sound: 'default',
        title,
        body,
        data: data ?? {},
        priority: 'high',
    }));
    try {
        await fetch('https://exp.host/--/api/v2/push/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(messages),
        });
    } catch (_) {
        // Best-effort — silently ignore push failures
    }
}

// POST /api/teams — create a new team
teams.post('/', async (c) => {
    const userId = c.get('userId');
    const { name } = await c.req.json<{ name: string }>();
    if (!name?.trim()) return c.json({ error: 'name_required' }, 400);

    // Generate unique 6-char code
    let code = genCode();
    for (let i = 0; i < 5; i++) {
        const exists = await c.env.DB.prepare('SELECT id FROM teams WHERE id=?').bind(code).first();
        if (!exists) break;
        code = genCode();
    }

    await c.env.DB.batch([
        c.env.DB.prepare('INSERT INTO teams (id, name, created_by) VALUES (?,?,?)').bind(code, name.trim(), userId),
        c.env.DB.prepare('INSERT INTO team_members (team_id, user_id) VALUES (?,?)').bind(code, userId),
    ]);

    return c.json({ inviteCode: code, name: name.trim() }, 201);
});

// POST /api/teams/join — join via invite code
teams.post('/join', async (c) => {
    const userId = c.get('userId');
    const { code } = await c.req.json<{ code: string }>();
    if (!code) return c.json({ error: 'code_required' }, 400);

    const team = await c.env.DB.prepare('SELECT * FROM teams WHERE id=?').bind(code.toUpperCase()).first<{ id: string; name: string }>();
    if (!team) return c.json({ error: 'team_not_found' }, 404);

    // Already member?
    const already = await c.env.DB.prepare('SELECT 1 FROM team_members WHERE team_id=? AND user_id=?').bind(team.id, userId).first();
    if (already) return c.json({ error: 'already_member' }, 409);

    await c.env.DB.prepare('INSERT INTO team_members (team_id, user_id) VALUES (?,?)').bind(team.id, userId).run();
    return c.json({ inviteCode: team.id, name: team.name });
});

// GET /api/teams/:id — team info + leaderboard
teams.get('/:id', async (c) => {
    const userId = c.get('userId');
    const teamId = c.req.param('id');

    const team = await c.env.DB.prepare('SELECT * FROM teams WHERE id=?').bind(teamId).first<{ id: string; name: string; created_by: string }>();
    if (!team) return c.json({ error: 'not_found' }, 404);

    // Check membership
    const member = await c.env.DB.prepare('SELECT 1 FROM team_members WHERE team_id=? AND user_id=?').bind(teamId, userId).first();
    if (!member) return c.json({ error: 'not_member' }, 403);

    // Get all members + progress
    const { results } = (await c.env.DB.prepare(`
        SELECT
            u.id, u.display_name, u.picture_url,
            rp.start_date, rp.completed_days, rp.current_streak
        FROM team_members tm
        JOIN users u ON u.id = tm.user_id
        LEFT JOIN reading_progress rp ON rp.user_id = tm.user_id
        WHERE tm.team_id = ?
        ORDER BY json_array_length(COALESCE(rp.completed_days,'[]')) DESC
    `).bind(teamId).all()) as {
        results: {
            id: string; display_name: string; picture_url: string;
            start_date: string; completed_days: string; current_streak: number;
        }[];
    };

    const MS = 1000 * 60 * 60 * 24;

    // The browser sends getTimezoneOffset() so "today" follows the viewer's
    // calendar day instead of the Worker's UTC day.
    const rawTzOffset = Number(c.req.query('tzOffset') ?? 0);
    const tzOffset = Number.isFinite(rawTzOffset) && Math.abs(rawTzOffset) <= 840 ? rawTzOffset : 0;
    const localNow = new Date(Date.now() - tzOffset * 60_000);
    const todayUtc = Date.UTC(localNow.getUTCFullYear(), localNow.getUTCMonth(), localNow.getUTCDate());

    const members = results.map(m => {
        let done: number[] = [];
        try {
            done = JSON.parse(m.completed_days ?? '[]') as number[];
        } catch {
            done = [];
        }
        const startDate = m.start_date ?? new Date().toISOString().slice(0, 10);
        const startUtc = Date.parse(`${startDate}T00:00:00Z`);
        const elapsed = Number.isNaN(startUtc) ? 0 : Math.max(0, Math.floor((todayUtc - startUtc) / MS));
        const currentDay = Math.min(elapsed + 1, 365);
        return {
            id: m.id,
            name: m.display_name,
            avatar: m.picture_url,
            isMe: m.id === userId,
            currentDay,
            doneToday: done.includes(currentDay),
            completedCount: done.length,
            streak: m.current_streak ?? 0,
        };
    });

    // Get recent activities (last 5)
    const { results: logs } = await c.env.DB.prepare(`
        SELECT
            l.day_num, l.created_at, u.display_name
        FROM reading_logs l
        JOIN users u ON u.id = l.user_id
        JOIN team_members tm ON tm.user_id = l.user_id
        WHERE tm.team_id = ?
        ORDER BY l.created_at DESC
        LIMIT 5
    `).bind(teamId).all() as { results: { day_num: number; created_at: number; display_name: string }[] };

    const activities = logs.map(l => ({
        user: l.display_name,
        day: l.day_num,
        time: l.created_at,
    }));

    return c.json({ inviteCode: team.id, name: team.name, members, activities });
});

// DELETE /api/teams/:id/leave — leave team
teams.delete('/:id/leave', async (c) => {
    const userId = c.get('userId');
    const teamId = c.req.param('id');
    await c.env.DB.prepare('DELETE FROM team_members WHERE team_id=? AND user_id=?').bind(teamId, userId).run();
    return c.json({ ok: true });
});

// POST /api/teams/:id/nudge — send an interaction/push to a teammate
teams.post('/:id/nudge', async (c) => {
    const senderUserId = c.get('userId');
    const teamId = c.req.param('id');
    const body = await c.req.json<{ targetUserId: string; type?: string }>();
    const { targetUserId, type = 'nudge' } = body;

    if (!targetUserId) return c.json({ error: 'targetUserId_required' }, 400);
    if (targetUserId === senderUserId) return c.json({ error: 'cannot_nudge_self' }, 400);

    // Verify both users are in this team
    const [senderMember, targetMember] = await Promise.all([
        c.env.DB.prepare('SELECT 1 FROM team_members WHERE team_id=? AND user_id=?').bind(teamId, senderUserId).first(),
        c.env.DB.prepare('SELECT 1 FROM team_members WHERE team_id=? AND user_id=?').bind(teamId, targetUserId).first(),
    ]);
    if (!senderMember || !targetMember) return c.json({ error: 'not_member' }, 403);

    // Get sender name
    const sender = await c.env.DB.prepare('SELECT display_name FROM users WHERE id=?')
        .bind(senderUserId).first<{ display_name: string }>();
    const senderName = sender?.display_name ?? '隊友';

    // Get target's push tokens
    const { results: tokenRows } = await c.env.DB.prepare(
        'SELECT token FROM push_tokens WHERE user_id=?'
    ).bind(targetUserId).all() as { results: { token: string }[] };
    const tokens = tokenRows.map(r => r.token);

    // Customize message based on interaction type
    let title = '你的讀經小隊在呼喚你！';
    let message = `${senderName} 正在等你一起完成今天的讀經任務！`;

    if (type === 'fire') {
        title = '來自隊友的鼓勵！';
        message = `${senderName} 覺得你超棒，傳送了一個火力支援給你！`;
    } else if (type === 'pray') {
        title = '隊友為你禱告';
        message = `${senderName} 正在為你讀經的進度禱告守望！`;
    } else if (type === 'clap') {
        title = '太棒了！';
        message = `${senderName} 為你的讀經進度拍手叫好！`;
    }

    await sendExpoPush(
        tokens,
        title,
        message,
        { url: '/(tabs)/read' }
    );

    return c.json({ ok: true, pushed: tokens.length });
});

export default teams;
