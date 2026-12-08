import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { buildPushPayload, type PushSubscription, type VapidKeys } from '@block65/webcrypto-web-push';
import type { Env } from './types';
import { isPushEndpoint, localClock, nextReminderAt, validPreference } from './reminderSchedule';

export interface PushRow {
    id: string; subscription: string; hour: number; minute: number; time_zone: string;
    completed_date: string | null; next_at: number; attempts: number; last_sent_date: string | null;
}
function keys(env: Env): VapidKeys | null {
    try { const k = JSON.parse(env.WEB_PUSH_KEYS ?? ''); return k.publicKey && k.privateKey && k.subject ? k : null; } catch { return null; }
}
async function digest(value: string) {
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))), n => n.toString(16).padStart(2, '0')).join('');
}
function validSubscription(value: unknown): value is PushSubscription {
    const s = value as PushSubscription | null;
    if (!s || !isPushEndpoint(s.endpoint) || !s.keys) return false;
    return /^[A-Za-z0-9_-]{87}=?$/.test(s.keys.p256dh) && /^[A-Za-z0-9_-]{22}={0,2}$/.test(s.keys.auth);
}
export async function sendPush(env: Env, subscription: PushSubscription, data: object) {
    const vapid = keys(env);
    if (!vapid) throw new Error('push_not_configured');
    if (!isPushEndpoint(subscription.endpoint)) throw new Error('invalid_subscription_endpoint');
    const payload = await buildPushPayload({ data: JSON.stringify(data), options: { ttl: 1200 } }, subscription, vapid);
    // Workers rejects redirect: 'error' before sending anything. Manual preserves
    // the no-redirect boundary without forwarding VAPID or ciphertext elsewhere.
    const provider = new URL(subscription.endpoint).hostname;
    try {
        const response = await fetch(subscription.endpoint, { ...payload, redirect: 'manual', signal: AbortSignal.timeout(10_000) });
        console.info('web-push-result', { provider, status: response.status });
        await response.body?.cancel();
        return response.status;
    } catch (error) {
        console.warn('web-push-transport-error', { provider, error: error instanceof Error ? error.name : 'Error' });
        throw error;
    }
}
const push = new Hono<{ Bindings: Env; Variables: { deviceId: string } }>();
push.use('*', bodyLimit({ maxSize: 16_384, onError: c => c.json({ error: 'body_too_large' }, 413) }));
push.get('/config', c => {
    const vapid = keys(c.env);
    c.header('Cache-Control', 'no-store');
    return vapid ? c.json({ publicKey: vapid.publicKey, ready: true }) : c.json({ error: 'push_not_configured' }, 503);
});
push.use('*', async (c, next) => {
    const origin = c.req.header('Origin');
    const frontend = (c.env.FRONTEND_URL || 'https://bibledaily.pages.dev').replace(/\/$/, '');
    if (origin !== frontend && !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin ?? '')) return c.json({ error: 'invalid_origin' }, 403);
    const token = c.req.header('Authorization')?.match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1];
    if (!token) return c.json({ error: 'device_token_required' }, 401);
    c.set('deviceId', await digest(token));
    c.header('Cache-Control', 'no-store');
    await next();
});
push.put('/subscription', async c => {
    if (!keys(c.env)) return c.json({ error: 'push_not_configured' }, 503);
    const input = await c.req.json().catch(() => null);
    const subscription = input?.subscription;
    if (!validPreference(input) || !validSubscription(subscription)) return c.json({ error: 'invalid_subscription' }, 400);
    const id = c.get('deviceId');
    const now = Date.now();
    const existing = await c.env.DB.prepare('SELECT hour, minute, time_zone, next_at FROM web_push_subscriptions WHERE id=?').bind(id).first<{ hour: number; minute: number; time_zone: string; next_at: number }>();
    const sameSchedule = existing && existing.hour === input.hour && existing.minute === input.minute && existing.time_zone === input.timeZone;
    const nextAt = sameSchedule ? existing.next_at : nextReminderAt(now, input.hour, input.minute, input.timeZone);
    const endpointHash = await digest(subscription.endpoint);
    const owner = await c.env.DB.prepare('SELECT id FROM web_push_subscriptions WHERE endpoint_hash=?').bind(endpointHash).first<{ id: string }>();
    if (owner && owner.id !== id) return c.json({ error: 'subscription_owned' }, 409);
    await c.env.DB.prepare(`INSERT INTO web_push_subscriptions (id, endpoint_hash, subscription, hour, minute, time_zone, completed_date, next_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET endpoint_hash=excluded.endpoint_hash, subscription=excluded.subscription,
        hour=excluded.hour, minute=excluded.minute, time_zone=excluded.time_zone, completed_date=excluded.completed_date,
        next_at=excluded.next_at, updated_at=excluded.updated_at`).bind(id, endpointHash, JSON.stringify(subscription), input.hour, input.minute, input.timeZone, input.completedDate, nextAt, now).run();
    return c.json({ enabled: true, nextAt, timeZone: input.timeZone });
});
push.delete('/subscription', async c => {
    await c.env.DB.prepare('DELETE FROM web_push_subscriptions WHERE id=?').bind(c.get('deviceId')).run();
    return c.json({ enabled: false });
});
push.post('/test', async c => {
    const now = Date.now();
    // Atomic rate limit: concurrent taps cannot generate a burst.
    const row = await c.env.DB.prepare('UPDATE web_push_subscriptions SET last_test_at=? WHERE id=? AND last_test_at<? RETURNING subscription')
        .bind(now, c.get('deviceId'), now - 60_000).first<{ subscription: string }>();
    if (!row) return c.json({ error: 'test_wait_one_minute' }, 429);
    let status: number;
    try {
        status = await sendPush(c.env, JSON.parse(row.subscription), { title: '每日讀經', body: '提醒已準備好。每天留一點時間，與神親近。', url: '/read?today=1', tag: `bibledaily-test-${now}`, expiresAt: now + 1200_000, test: true });
    } catch {
        return c.json({ error: 'push_delivery_failed' }, 502);
    }
    if (status === 404 || status === 410) {
        await c.env.DB.prepare('DELETE FROM web_push_subscriptions WHERE id=?').bind(c.get('deviceId')).run();
        return c.json({ error: 'subscription_expired' }, 410);
    }
    return status >= 200 && status < 300 ? c.json({ accepted: true }) : c.json({ error: 'push_delivery_failed' }, 502);
});

/** Durable schedules run independently of any open page or login session. */
export async function deliverDueReminders(env: Env, now = Date.now(), deliver = sendPush) {
    const stats = { claimed: 0, sent: 0, skipped: 0, expired: 0, failed: 0 };
    if (!keys(env)) return stats;
    const rows = await env.DB.prepare('SELECT id FROM web_push_subscriptions WHERE next_at<=? AND retry_at<=? AND lease_until<=? ORDER BY next_at LIMIT 40').bind(now, now, now).all<{ id: string }>();
    const nextTimes = new Map<string, number>();
    for (const { id } of rows.results) {
        const row = await env.DB.prepare('UPDATE web_push_subscriptions SET lease_until=? WHERE id=? AND next_at<=? AND retry_at<=? AND lease_until<=? RETURNING *')
            .bind(now + 90_000, id, now, now, now).first<PushRow>();
        if (!row) continue;
        stats.claimed++;
        const date = localClock(row.next_at, row.time_zone).date;
        const scheduleKey = `${row.time_zone}:${row.hour}:${row.minute}`;
        let next = nextTimes.get(scheduleKey);
        if (!next) { next = nextReminderAt(now, row.hour, row.minute, row.time_zone); nextTimes.set(scheduleKey, next); }
        const advance = (sent: boolean) => env.DB.prepare('UPDATE web_push_subscriptions SET next_at=?, retry_at=0, lease_until=0, attempts=0, last_sent_date=CASE WHEN ? THEN ? ELSE last_sent_date END WHERE id=? AND lease_until=?')
            .bind(next, sent ? 1 : 0, date, id, now + 90_000).run();
        if (row.completed_date === date || row.last_sent_date === date || now - row.next_at > 3600_000) { await advance(false); stats.skipped++; continue; }
        try {
            const status = await deliver(env, JSON.parse(row.subscription), { title: '每日讀經', body: '今天的經文已準備好，點一下接著讀，也可以慢慢聽。', url: '/read?today=1', tag: `bibledaily-daily-${date}`, date, expiresAt: now + 1200_000 });
            if (status === 404 || status === 410) {
                await env.DB.prepare('DELETE FROM web_push_subscriptions WHERE id=?').bind(id).run(); stats.expired++;
            } else if (status >= 200 && status < 300) { await advance(true); stats.sent++; }
            else throw new Error('delivery_failed');
        } catch {
            stats.failed++;
            if (row.attempts >= 4) await advance(false);
            else await env.DB.prepare('UPDATE web_push_subscriptions SET attempts=attempts+1, retry_at=?, lease_until=0 WHERE id=? AND lease_until=?')
                .bind(now + Math.min(15, 2 ** row.attempts) * 60_000, id, now + 90_000).run();
        }
    }
    return stats;
}
export default push;
