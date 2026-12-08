import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

const origin = 'https://bible.example';
const template = await readFile(new URL('../web/sw.template.js', import.meta.url), 'utf8');

function worker(version, existingCaches = {}) {
    const events = new Map();
    const stores = new Map(Object.entries(existingCaches).map(([name, paths]) => [name, new Map(paths.map(p => [new URL(p, origin).href, new Response('x')]))]));
    const open = name => {
        if (!stores.has(name)) stores.set(name, new Map());
        const store = stores.get(name);
        const key = request => new URL(typeof request === 'string' ? request : request.url, origin).href;
        return {
            async match(request) { return store.get(key(request))?.clone(); },
            async put(request, response) { store.set(key(request), response.clone()); },
            async delete(request) { return store.delete(key(request)); },
            async keys() { return [...store.keys()].map(url => ({ url })); },
        };
    };
    const shown = [];
    const script = template.replace('__VERSION__', version).replace('__PRECACHE__', '[]');
    vm.runInNewContext(script, {
        self: {
            location: { origin },
            addEventListener: (name, callback) => events.set(name, callback),
            clients: { claim: async () => {} },
            registration: { showNotification: async (title, options) => { shown.push({ title, options }); } },
        },
        caches: {
            open: async name => open(name),
            keys: async () => [...stores.keys()],
            delete: async name => stores.delete(name),
        },
        URL, Request, Response, Date, Number,
    });
    const dispatch = async (name, event = {}) => {
        let pending;
        events.get(name)({ ...event, waitUntil: promise => { pending = promise; } });
        await pending;
    };
    return { stores, shown, dispatch };
}

test('activation keeps the current and newest previous release, and unrelated caches', async () => {
    const w = worker('bibledaily-300', {
        'bibledaily-100': ['/a.js'],
        'bibledaily-200': ['/b.js'],
        'bibledaily-300': [],
        'bibledaily-reminder-state': ['/__reminder-state'],
        'bibledaily-reading-days': ['/reading-days/day-001.json'],
    });
    await w.dispatch('activate');
    assert.deepEqual([...w.stores.keys()].sort(), ['bibledaily-200', 'bibledaily-300', 'bibledaily-reading-days', 'bibledaily-reminder-state']);
});

test('a daily reminder prunes seen markers older than three days', async () => {
    const w = worker('bibledaily-1', {
        'bibledaily-reminder-state': [
            '/__reminder-state',
            '/__reminder-seen/2026-12-01',
            '/__reminder-seen/2026-12-04',
            '/__reminder-seen/2026-12-05',
            '/__reminder-seen/2026-12-07',
        ],
    });
    await w.dispatch('push', { data: { json: () => ({ date: '2026-12-08' }) } });
    assert.equal(w.shown.length, 1);
    const remaining = [...w.stores.get('bibledaily-reminder-state').keys()].map(url => new URL(url).pathname).sort();
    assert.deepEqual(remaining, [
        '/__reminder-seen/2026-12-05',
        '/__reminder-seen/2026-12-07',
        '/__reminder-seen/2026-12-08',
        '/__reminder-state',
    ]);
});

test('a test reminder neither records nor prunes seen markers', async () => {
    const w = worker('bibledaily-1', { 'bibledaily-reminder-state': ['/__reminder-seen/2020-01-01'] });
    await w.dispatch('push', { data: { json: () => ({ test: true }) } });
    assert.equal(w.shown.length, 1);
    assert.deepEqual([...w.stores.get('bibledaily-reminder-state').keys()].map(url => new URL(url).pathname), ['/__reminder-seen/2020-01-01']);
});
