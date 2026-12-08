import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

const origin = 'https://bible.example';
const script = (await readFile(new URL('../web/sw.template.js', import.meta.url), 'utf8')).replace('__VERSION__', 'test-version').replace('__PRECACHE__', '[]');

function worker() {
    const events = new Map();
    const stored = new Map();
    let networkCalls = 0;
    let offline = false;
    const cache = {
        async match(request) { return stored.get(new URL(typeof request === 'string' ? request : request.url, origin).href)?.clone(); },
        async put(request, response) { stored.set(new URL(typeof request === 'string' ? request : request.url, origin).href, response.clone()); },
    };
    vm.runInNewContext(script, {
        self: { location: { origin }, addEventListener: (name, callback) => events.set(name, callback) },
        caches: { open: async () => cache, match: request => cache.match(request) },
        fetch: async request => {
            networkCalls++;
            if (offline) throw new TypeError('Offline');
            const response = new Response(`content:${request.url ?? request}`);
            Object.defineProperty(response, 'type', { value: 'basic' });
            return response;
        },
        URL, Request, Response,
    });
    return {
        setOffline() { offline = true; },
        calls() { return networkCalls; },
        async fetch(path, mode = 'cors') {
            const request = { url: new URL(path, origin).href, method: 'GET', mode };
            let response;
            events.get('fetch')({ request, respondWith: value => { response = value; } });
            return response;
        },
    };
}

test('daily text is cached after the first request and readable offline', async () => {
    const w = worker();
    const path = '/reading-days/cuv-0.0.7-v1/day-001.json';
    const first = await (await w.fetch(path)).text();
    w.setOffline();
    assert.equal(await (await w.fetch(path)).text(), first);
    assert.equal(w.calls(), 1);
});

test('the complete offline Bible chunk remains available from the static cache', async () => {
    const w = worker();
    const path = '/_expo/static/js/web/bibleSearch-example.js';
    await w.fetch(path);
    w.setOffline();
    assert.equal(await (await w.fetch(path)).text(), `content:${origin}${path}`);
    assert.equal(w.calls(), 1);
});

test('offline navigation uses the last successfully cached application shell', async () => {
    const w = worker();
    await w.fetch('/read', 'navigate');
    w.setOffline();
    const response = await w.fetch('/bible', 'navigate');
    assert.equal(response.status, 200);
    assert.equal(await response.text(), `content:${origin}/read`);
});

test('API endpoints and other origins are not intercepted as reading assets', async () => {
    const w = worker();
    assert.equal(await w.fetch('/api/reading'), undefined);
    assert.equal(await w.fetch('https://other.example/reading-days/day-001.json'), undefined);
    assert.equal(w.calls(), 0);
});

test('public scripture navigation never poisons the offline application shell', async () => {
    const w = worker();
    await w.fetch('/read', 'navigate');
    await w.fetch('/scripture/psa/23/', 'navigate');
    w.setOffline();
    assert.equal(await (await w.fetch('/bible', 'navigate')).text(), `content:${origin}/read`);
    assert.equal(await (await w.fetch('/scripture/psa/23/', 'navigate')).text(), `content:${origin}/scripture/psa/23/`);
});

test('an unvisited public guide cannot fall back to a private application page offline', async () => {
    const w = worker();
    await w.fetch('/read', 'navigate');
    w.setOffline();
    assert.equal((await w.fetch('/guides/teams/', 'navigate')).status, 503);
});

test('visiting only public documents does not turn one into the offline app shell', async () => {
    const w = worker();
    await w.fetch('/guides/install/', 'navigate');
    w.setOffline();
    assert.equal((await w.fetch('/read', 'navigate')).status, 503);
});
