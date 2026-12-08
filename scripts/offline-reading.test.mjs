import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import ts from 'typescript';
import { readFile } from 'node:fs/promises';

const content = JSON.parse(await readFile(new URL('../src/constants/readingContent.json', import.meta.url), 'utf8'));
const source = (await readFile(new URL('../src/utils/offlineReading.web.ts', import.meta.url), 'utf8')).replace(/import content[^;]+;/, `const content = ${JSON.stringify(content)};`);
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
function fixture({ online = true, cached = false, brokenCache = false, invalid = false } = {}) {
    const navigator = { onLine: online }; const stored = new Map(); let requests = 0;
    const daily = { version: content.version, day: 1, passages: [{ verses: [{ verseNum: '創1:1', text: '起初，神創造天地。' }] }] };
    if (cached) stored.set(`${content.directory}day-001.json`, new Response(JSON.stringify(daily)));
    const exports = {};
    vm.runInNewContext(compiled, {
        exports, navigator, Response, AbortController, setTimeout, clearTimeout,
        caches: {
            match: async url => stored.get(url)?.clone(),
            open: async () => ({ put: async (url, response) => { if (brokenCache) throw new Error('quota'); stored.set(url, response.clone()); } }),
        },
        fetch: async () => { requests++; if (!navigator.onLine) throw new Error('offline'); return new Response(JSON.stringify(invalid ? { version: 'old' } : daily)); },
    });
    return { prepare: exports.prepareOfflineDay, offline: () => { navigator.onLine = false; }, get requests() { return requests; } };
}
test('offline readiness means real persistent scripture; it survives reopening without network', async () => {
    const f = fixture(); assert.equal(await f.prepare(1), true); f.offline(); assert.equal(await f.prepare(1), true); assert.equal(f.requests, 1);
});
test('uncached or invalid scripture never reports ready', async () => {
    const offline = fixture({ online: false }); assert.equal(await offline.prepare(1), false); assert.equal(offline.requests, 0);
    assert.equal(await fixture({ invalid: true }).prepare(1), false);
});
test('cache quota failure cannot produce a false available-offline status', async () => {
    assert.equal(await fixture({ brokenCache: true }).prepare(1), false);
});
test('cached content stays usable even if downloading is unavailable', async () => {
    const f = fixture({ online: false, cached: true }); assert.equal(await f.prepare(1), true); assert.equal(f.requests, 0);
});
test('new service worker releases preserve durable scripture and other origin caches', async () => {
    const events = {}; const removed = [];
    const sw = (await readFile(new URL('../web/sw.template.js', import.meta.url), 'utf8')).replace('__VERSION__', 'bibledaily-3').replace('__PRECACHE__', '[]');
    vm.runInNewContext(sw, {
        self: { addEventListener: (name, cb) => { events[name] = cb; }, clients: { claim: async () => {} } },
        caches: { keys: async () => ['bibledaily-1', 'bibledaily-2', 'bibledaily-3', `bibledaily-reading-content-${content.version}`, 'unrelated-cache'], delete: async key => removed.push(key) },
    });
    let completed; events.activate({ waitUntil: p => { completed = p; } }); await completed;
    // The newest previous release stays for pages that were open during the update.
    assert.deepEqual(removed, ['bibledaily-1']);
});
