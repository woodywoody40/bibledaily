import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { Env } from './types';
import { verifyJWT } from './auth';
import authRouter from './auth';
import readingRouter from './reading';
import teamsRouter from './teams';
import quartersRouter from './quarters';
import pushRouter, { deliverDueReminders } from './push';

const app = new Hono<{ Bindings: Env; Variables: { userId: string } }>();

// ── CORS ───────────────────────────────────────────────────────────────────
const DEFAULT_ORIGINS = ['https://bibledaily.pages.dev'];

app.use('*', cors({
    origin: (origin, c) => {
        if (!origin) return origin;

        const configured = (c.env.FRONTEND_URL ?? '').replace(/\/$/, '');
        if (configured && origin === configured) return origin;
        if (DEFAULT_ORIGINS.includes(origin)) return origin;
        if (/^https?:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/.test(origin)) return origin;

        return null;
    },
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Authorization', 'Content-Type'],
    maxAge: 86400,
}));

// ── Public Routes ──────────────────────────────────────────────────────────
app.route('/auth', authRouter);
app.route('/push', pushRouter);

app.get('/health', (c) => c.json({ ok: true, ts: Date.now() }));

// ── JWT Auth Middleware ────────────────────────────────────────────────────
app.use('/api/*', async (c, next) => {
    const auth = c.req.header('Authorization');
    if (!auth?.startsWith('Bearer ')) return c.json({ error: 'unauthorized' }, 401);

    const token = auth.slice(7);
    const payload = await verifyJWT(token, c.env.JWT_SECRET);
    if (!payload) return c.json({ error: 'invalid_token' }, 401);

    c.set('userId', payload.sub);
    await next();
});

// ── GET /api/me ────────────────────────────────────────────────────────────
app.get('/api/me', async (c) => {
    const userId = c.get('userId');
    const user = await c.env.DB.prepare(
        'SELECT id, display_name, picture_url, created_at FROM users WHERE id=?'
    ).bind(userId).first<{ id: string; display_name: string; picture_url: string; created_at: number }>();
    if (!user) return c.json({ error: 'user_not_found' }, 404);
    return c.json({ id: user.id, name: user.display_name, avatar: user.picture_url });
});

// ── PUT /api/push-token — register or refresh device push token ────────────
app.put('/api/push-token', async (c) => {
    const userId = c.get('userId');
    const { token, platform } = await c.req.json<{ token: string; platform?: string }>();
    if (!token?.startsWith('ExponentPushToken[')) {
        return c.json({ error: 'invalid_token_format' }, 400);
    }
    await c.env.DB.prepare(`
        INSERT INTO push_tokens (user_id, token, platform, updated_at)
        VALUES (?, ?, ?, unixepoch())
        ON CONFLICT(user_id, token) DO UPDATE SET
            platform   = excluded.platform,
            updated_at = unixepoch()
    `).bind(userId, token, platform ?? 'unknown').run();
    return c.json({ ok: true });
});

// ── Protected Routes ───────────────────────────────────────────────────────
app.route('/api/reading', readingRouter);
app.route('/api/teams', teamsRouter);
app.route('/api/quarters', quartersRouter);

// ── 404 ───────────────────────────────────────────────────────────────────
app.notFound((c) => c.json({ error: 'not_found' }, 404));

export default {
    fetch: app.fetch,
    async scheduled(_event: unknown, env: Env) {
        console.log('daily-reminders', JSON.stringify(await deliverDueReminders(env)));
    },
};
