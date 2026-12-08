import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { build } from '../backend/node_modules/esbuild/lib/main.js';
import { Miniflare } from '../backend/node_modules/miniflare/dist/src/index.js';

// Run the actual API in workerd: Node's fetch accepts options that Workers rejects.
const bundle = await build({ entryPoints: ['backend/src/index.ts'], bundle: true, write: false, platform: 'browser', format: 'esm', target: 'es2022' });
const migration = await readFile(new URL('../backend/migrations/0001_web_push.sql', import.meta.url), 'utf8');
const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const privateKey = await crypto.subtle.exportKey('jwk', pair.privateKey);
const publicKey = Buffer.from(await crypto.subtle.exportKey('raw', pair.publicKey)).toString('base64url');
const origin = 'https://bibledaily.pages.dev';
const subscription = {
    endpoint: 'https://fcm.googleapis.com/fcm/send/runtime-fixture',
    keys: { p256dh: publicKey, auth: Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString('base64url') },
};
async function fixture(t, endpoint = subscription.endpoint) {
    // Every outbound request stays in this local handler, including redirects.
    let provider = () => new Response('Unexpected fixture request', { status: 598 });
    const mf = new Miniflare({
        modules: true, script: bundle.outputFiles[0].text,
        compatibilityDate: '2025-01-01', compatibilityFlags: ['nodejs_compat'],
        d1Databases: ['DB'], outboundService: request => provider(request),
        bindings: { FRONTEND_URL: origin, WEB_PUSH_KEYS: JSON.stringify({ publicKey, privateKey: privateKey.d, subject: origin }) },
    });
    t.after(() => mf.dispose());
    const db = await mf.getD1Database('DB');
    await db.batch(migration.replace(/^--.*$/gm, '').split(';').map(sql => sql.trim()).filter(Boolean).map(sql => db.prepare(sql)));
    const headers = { Origin: origin, Authorization: `Bearer ${'a'.repeat(43)}`, 'Content-Type': 'application/json' };
    const registered = await mf.dispatchFetch('https://api.example/push/subscription', {
        method: 'PUT', headers,
        body: JSON.stringify({ subscription: { ...subscription, endpoint }, hour: 8, minute: 0, timeZone: 'Asia/Taipei', completedDate: null }),
    });
    assert.equal(registered.status, 200);
    return { mf, db, setProvider: handler => { provider = handler; }, send: () => mf.dispatchFetch('https://api.example/push/test', { method: 'POST', headers }) };
}

for (const [name, endpoint] of [['FCM', subscription.endpoint], ['Apple', 'https://web.push.apple.com/runtime-fixture']]) {
    test(`workerd sends an encrypted ${name} test push to its provider`, async t => {
        const { setProvider, send } = await fixture(t, endpoint);
        let calls = 0;
        setProvider(async request => {
            calls++;
            assert.equal(request.url, endpoint);
            assert.equal(request.method, 'POST');
            assert.equal(request.headers.get('content-encoding'), 'aes128gcm');
            assert.match(request.headers.get('authorization'), /^vapid t=/);
            assert.ok((await request.arrayBuffer()).byteLength > 100);
            return new Response(null, { status: 201 });
        });
        const response = await send();
        assert.equal(response.status, 200);
        assert.deepEqual(await response.json(), { accepted: true });
        assert.equal(calls, 1);
    });
}

test('workerd refuses provider redirects without forwarding VAPID or encrypted payload', async t => {
    const { setProvider, send } = await fixture(t);
    let redirected = 0, originalCalls = 0;
    setProvider(request => {
        if (request.url === subscription.endpoint) {
            originalCalls++;
            return new Response(null, { status: 307, headers: { Location: 'https://untrusted.invalid/collect' } });
        }
        redirected++; return new Response(null, { status: 201 });
    });
    const response = await send();
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { error: 'push_delivery_failed' });
    assert.equal(originalCalls, 1);
    assert.equal(redirected, 0);
});

test('workerd reports a provider failure as recoverable and retains subscription', async t => {
    const { setProvider, send, db } = await fixture(t);
    setProvider(() => new Response(null, { status: 503 }));
    const response = await send();
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { error: 'push_delivery_failed' });
    assert.equal((await db.prepare('SELECT count(*) AS n FROM web_push_subscriptions').first()).n, 1);
});

test('workerd removes an expired provider subscription and reports expiration', async t => {
    const { setProvider, send, db } = await fixture(t);
    setProvider(() => new Response(null, { status: 410 }));
    const response = await send();
    assert.equal(response.status, 410);
    assert.deepEqual(await response.json(), { error: 'subscription_expired' });
    assert.equal((await db.prepare('SELECT count(*) AS n FROM web_push_subscriptions').first()).n, 0);
});
