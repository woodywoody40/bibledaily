import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFile } from 'node:fs/promises';
import { build } from '../backend/node_modules/esbuild/lib/main.js';
const bundle = await build({ stdin: { contents: "export { default } from './backend/src/index.ts'; export { deliverDueReminders, sendPush } from './backend/src/push.ts';", resolveDir: process.cwd() }, bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022' });
const { default: app, deliverDueReminders, sendPush } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const sql = await readFile(new URL('../backend/migrations/0001_web_push.sql', import.meta.url), 'utf8');
const initialSchema = await readFile(new URL('../backend/schema.sql', import.meta.url), 'utf8');
test('fresh setup includes reminders and the additive migration preserves existing reading records', () => {
    const db = new DatabaseSync(':memory:'); db.exec(initialSchema);
    db.exec("INSERT INTO users(id,line_id,display_name) VALUES('fixture','fixture','Fixture'); INSERT INTO reading_progress(user_id,start_date,completed_days) VALUES('fixture','2026-10-28','[1]')");
    db.exec(sql); db.exec(sql);
    assert.equal(db.prepare("SELECT completed_days FROM reading_progress WHERE user_id='fixture'").get().completed_days, '[1]');
    assert.equal(db.prepare('SELECT count(*) AS n FROM web_push_subscriptions').get().n, 0); db.close();
});
const ec = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const jwk = await crypto.subtle.exportKey('jwk', ec.privateKey);
const publicKey = Buffer.from(await crypto.subtle.exportKey('raw', ec.publicKey)).toString('base64url');
const keys = JSON.stringify({ publicKey, privateKey: jwk.d, subject: 'https://bibledaily.pages.dev' });
const subscription = { endpoint: 'https://fcm.googleapis.com/fcm/send/unit-test', expirationTime: null, keys: { p256dh: publicKey, auth: Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString('base64url') } };
const token = 'a'.repeat(43), origin = 'https://bibledaily.pages.dev';
function env() {
    const db = new DatabaseSync(':memory:'); db.exec(sql);
    const D1 = { prepare(sql) {
        let values = [];
        const query = { bind(...v) { values = v; return query; }, async first() { return db.prepare(sql).get(...values) ?? null; }, async all() { return { results: db.prepare(sql).all(...values), success: true }; }, async run() { return { success: true, meta: db.prepare(sql).run(...values) }; } }; return query;
    } };
    return { DB: D1, db, WEB_PUSH_KEYS: keys, FRONTEND_URL: origin, JWT_SECRET: 'test-only' };
}
function request(e, path, method = 'GET', body, auth = token, requestOrigin = origin) { return app.fetch(new Request('https://api.example' + path, { method, headers: { Origin: requestOrigin, Authorization: `Bearer ${auth}`, 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) }), e); }
const settings = { subscription, hour: 8, minute: 0, timeZone: 'Asia/Taipei', completedDate: null };
test('anonymous device registration works without LINE and preserves once-daily history during edits', async () => {
    const e = env(); const response = await request(e, '/push/subscription', 'PUT', settings);
    assert.equal(response.status, 200); assert.equal((await response.json()).enabled, true);
    e.db.exec("UPDATE web_push_subscriptions SET last_sent_date='2026-10-29'");
    assert.equal((await request(e, '/push/subscription', 'PUT', { ...settings, hour: 9 })).status, 200);
    assert.equal(e.db.prepare('SELECT last_sent_date FROM web_push_subscriptions').get().last_sent_date, '2026-10-29');
    assert.equal((await request(e, '/push/subscription', 'DELETE')).status, 200);
    assert.equal(e.db.prepare('SELECT count(*) AS n FROM web_push_subscriptions').get().n, 0); e.db.close();
});
test('device ownership, origin, malformed JSON and private endpoints are rejected', async () => {
    const e = env();
    assert.equal((await request(e, '/push/subscription', 'PUT', settings, 'invalid')).status, 401);
    assert.equal((await request(e, '/push/subscription', 'PUT', settings, token, 'https://evil.test')).status, 403);
    assert.equal((await app.fetch(new Request('https://api.example/push/subscription', { method: 'PUT', headers: { Origin: origin, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: '{' }), e)).status, 400);
    assert.equal((await request(e, '/push/subscription', 'PUT', { ...settings, subscription: { ...subscription, endpoint: 'https://127.0.0.1/internal' } })).status, 400);
    await request(e, '/push/subscription', 'PUT', settings);
    assert.equal((await request(e, '/push/subscription', 'PUT', settings, 'b'.repeat(43))).status, 409); e.db.close();
});
test('a requested test push is rate-limited, and public configuration never includes private key material', async () => {
    const e = env(); const original = globalThis.fetch;
    globalThis.fetch = async () => new Response(null, { status: 201 });
    try {
        const config = await (await request(e, '/push/config')).json();
        assert.equal(config.publicKey, publicKey); assert.equal(config.privateKey, undefined);
        await request(e, '/push/subscription', 'PUT', settings);
        assert.equal((await request(e, '/push/test', 'POST')).status, 200);
        assert.equal((await request(e, '/push/test', 'POST')).status, 429);
    } finally { globalThis.fetch = original; e.db.close(); }
});
async function due(e, changes = {}) {
    await request(e, '/push/subscription', 'PUT', settings);
    const now = Date.parse('2026-10-29T00:00:00Z');
    e.db.prepare('UPDATE web_push_subscriptions SET next_at=?,completed_date=?,last_sent_date=?,attempts=?').run(now, changes.completed ?? null, changes.sent ?? null, changes.attempts ?? 0);
    return now;
}
test('closed-app scheduler sends once, advances tomorrow, and overlapping cron claims do not duplicate', async () => {
    const e = env(), now = await due(e); let sent = 0;
    const deliver = async () => { sent++; await new Promise(resolve => setTimeout(resolve, 10)); return 201; };
    await Promise.all([deliverDueReminders(e, now, deliver), deliverDueReminders(e, now, deliver)]);
    assert.equal(sent, 1);
    const row = e.db.prepare('SELECT * FROM web_push_subscriptions').get();
    assert.equal(row.next_at, Date.parse('2026-10-30T00:00:00Z')); assert.equal(row.last_sent_date, '2026-10-29');
    await deliverDueReminders(e, now + 60_000, deliver); assert.equal(sent, 1); e.db.close();
});
test('completed and already-notified days are skipped; an expired subscription is removed', async () => {
    for (const changes of [{ completed: '2026-10-29' }, { sent: '2026-10-29' }]) {
        const e = env(), now = await due(e, changes); let calls = 0;
        await deliverDueReminders(e, now, async () => { calls++; return 201; }); assert.equal(calls, 0); e.db.close();
    }
    const e = env(), now = await due(e);
    await deliverDueReminders(e, now, async () => 410);
    assert.equal(e.db.prepare('SELECT count(*) AS n FROM web_push_subscriptions').get().n, 0); e.db.close();
});
test('temporary delivery failures retry with backoff and stale reminders never arrive hours late', async () => {
    const e = env(), now = await due(e);
    await deliverDueReminders(e, now, async () => 503);
    const row = e.db.prepare('SELECT * FROM web_push_subscriptions').get(); assert.equal(row.attempts, 1); assert.equal(row.retry_at, now + 60_000);
    let calls = 0; await deliverDueReminders(e, now + 3600_001, async () => { calls++; return 201; });
    assert.equal(calls, 0); assert.equal(e.db.prepare('SELECT next_at FROM web_push_subscriptions').get().next_at, Date.parse('2026-10-30T00:00:00Z')); e.db.close();
});
test('Apple and Android pushes use aes128gcm and VAPID, without exposing private keys', async () => {
    const e = env(); const original = globalThis.fetch; const requests = [];
    globalThis.fetch = async (url, payload) => { requests.push({ url, payload }); return new Response(null, { status: 201 }); };
    try {
        for (const endpoint of ['https://web.push.apple.com/unit-test', subscription.endpoint]) assert.equal(await sendPush(e, { ...subscription, endpoint }, { title: '每日讀經' }), 201);
        for (const { payload } of requests) {
            const headers = new Headers(payload.headers);
            assert.equal(headers.get('content-encoding'), 'aes128gcm'); assert.match(headers.get('authorization'), /^vapid t=/);
            assert.ok(!headers.get('authorization').includes(jwk.d));
            assert.ok(payload.body.byteLength > 100);
            assert.equal(payload.redirect, 'manual');
        }
    } finally { globalThis.fetch = original; e.db.close(); }
});

test('transport exceptions from test push return a retryable error without deleting the device', async () => {
    const e = env(); const original = globalThis.fetch;
    globalThis.fetch = async () => { throw new TypeError('fixture network error'); };
    try {
        await request(e, '/push/subscription', 'PUT', settings);
        const response = await request(e, '/push/test', 'POST');
        assert.equal(response.status, 502);
        assert.deepEqual(await response.json(), { error: 'push_delivery_failed' });
        assert.equal(e.db.prepare('SELECT count(*) AS n FROM web_push_subscriptions').get().n, 1);
    } finally { globalThis.fetch = original; e.db.close(); }
});
