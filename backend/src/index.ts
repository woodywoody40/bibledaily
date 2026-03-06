import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { Env } from './types';
import { verifyJWT } from './auth';
import authRouter from './auth';
import readingRouter from './reading';
import teamsRouter from './teams';

const app = new Hono<{ Bindings: Env; Variables: { userId: string } }>();

// ── CORS ───────────────────────────────────────────────────────────────────
app.use('*', cors({
    origin: ['https://bibledaily.pages.dev', 'http://localhost:8081'],
    allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Authorization', 'Content-Type'],
    maxAge: 86400,
}));

// ── Public Routes ──────────────────────────────────────────────────────────
app.route('/auth', authRouter);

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

// ── 404 ───────────────────────────────────────────────────────────────────
app.notFound((c) => c.json({ error: 'not_found' }, 404));

export default app;
