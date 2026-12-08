import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { SpeechPlayback, speechPieces } from '../src/utils/speechPlayback.ts';
import { readableTypography } from '../src/utils/readability.ts';
import { timedJsonFetch } from '../src/utils/timedFetch.ts';
import { localClock, nextReminderAt, isPushEndpoint, validPreference } from '../backend/src/reminderSchedule.ts';

const verses = [{ book: '創世記', chapter: 1, verseNum: '創1:1', text: '起初，神創造天地。' }, { book: '創世記', chapter: 1, verseNum: '創1:2', text: '地是空虛混沌，淵面黑暗；神的靈運行在水面上。' }];
test('iOS-compatible network timeout aborts a stalled push setup request', async t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const original = globalThis.fetch;
    globalThis.fetch = async (_url, options) => new Promise((_, reject) => options.signal.addEventListener('abort', () => reject(new Error('aborted'))));
    try { const request = timedJsonFetch('https://test.invalid', {}, 1000); t.mock.timers.tick(1001); await assert.rejects(request, /aborted/); }
    finally { globalThis.fetch = original; }
});
test('short speech pieces preserve the complete text and Unicode offsets', () => {
    const long = { ...verses[0], text: '起初，神創造天地。'.repeat(50) + '𠮷' };
    const pieces = speechPieces([long]);
    assert.equal(pieces.map(p => p.text).join(''), long.text);
    assert.ok(pieces.every(p => Array.from(p.text).length <= 45));
    const from = { ...pieces[3].anchor, offset: pieces[3].anchor.offset + 2 };
    assert.equal(speechPieces([long], from).map(p => p.text).join(''), Array.from(long.text).slice(from.offset).join(''));
    assert.equal(speechPieces(verses, { ...verses[1], offset: 3 }).map(p => p.text).join(''), Array.from(verses[1].text).slice(3).join(''));
});
function player() {
    const spoken = [], updates = [];
    const controller = new SpeechPlayback({ speak: s => spoken.push(s), cancel() {} }, text => ({ text }));
    return { controller, spoken, updates, start: (text = verses, anchor) => controller.start(speechPieces(text, anchor), .8, null, update => updates.push(update)) };
}
test('speech resumes at the saved word and ignores canceled mobile-engine callbacks', () => {
    const p = player(); p.start();
    const canceled = p.spoken[0]; canceled.onstart(); canceled.onboundary({ charIndex: '創世記，第 1 章。'.length + 3 });
    p.controller.pause();
    const saved = p.updates.at(-1).anchor;
    assert.equal(p.updates.at(-1).status, 'paused'); assert.equal(saved.offset, 3);
    p.start(verses, saved); const count = p.spoken.length;
    canceled.onend(); canceled.onerror({ error: 'canceled' });
    assert.equal(p.spoken.length, count);
    assert.equal(p.spoken.at(-1).text, '創世記，第 1 章。' + verses[0].text.slice(3));
    assert.equal(p.spoken.at(-1).rate, .8);
    p.controller.stop();
    const updates = p.updates.length; p.controller.pause(); assert.equal(p.updates.length, updates);
});
test('speech advances verse by verse, ends once, and a voice error remains recoverable', () => {
    const p = player(); p.start(); p.spoken[0].onend();
    assert.equal(p.spoken[1].text, verses[1].text);
    p.spoken[1].onend(); assert.equal(p.updates.at(-1).status, 'ended');
    p.start(); p.spoken.at(-1).onerror({ error: 'language-unavailable' });
    assert.equal(p.updates.at(-1).status, 'error'); assert.match(p.updates.at(-1).error, /中文語音/);
    p.controller.stop();
});
test('chapter announcements do not shift scripture offsets or consume any scripture text', () => {
    const pieces = speechPieces([...verses, { ...verses[0], chapter: 2 }]);
    assert.equal(pieces.filter(p => p.prefix).length, 2);
    const p = player(); p.start(); p.spoken[0].onboundary({ charIndex: 2 });
    assert.equal(p.updates.at(-1).anchor.offset, 0); p.controller.stop();
});
test('a mobile engine that never starts gets an actionable error instead of false playback', t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const p = player(); p.start(); t.mock.timers.tick(8001);
    assert.equal(p.updates.at(-1).status, 'error'); assert.match(p.updates.at(-1).error, /沒有啟動/); p.controller.stop();
});
test('easy reading raises supporting text and preserves heading hierarchy', () => {
    assert.deepEqual(readableTypography(11, 17), { fontSize: 18, lineHeight: 28 });
    assert.equal(readableTypography(25, 36).fontSize, 28);
    assert.ok(readableTypography(18).lineHeight >= 27);
});
test('reminders use local time across UTC midnight and never reschedule into today after the time passed', () => {
    assert.equal(nextReminderAt(Date.parse('2026-10-28T23:50:00Z'), 8, 0, 'Asia/Taipei'), Date.parse('2026-10-29T00:00:00Z'));
    assert.equal(nextReminderAt(Date.parse('2026-10-29T00:01:00Z'), 8, 0, 'Asia/Taipei'), Date.parse('2026-10-30T00:00:00Z'));
    assert.equal(localClock(Date.parse('2026-10-29T16:00:00Z'), 'Asia/Taipei').date, '2026-10-30');
});
test('a skipped DST reminder goes at the next available local time; fall-back never adds a second daily reminder', () => {
    assert.equal(nextReminderAt(Date.parse('2026-03-08T06:00:00Z'), 2, 30, 'America/New_York'), Date.parse('2026-03-08T07:00:00Z'));
    assert.equal(nextReminderAt(Date.parse('2026-11-01T05:45:00Z'), 1, 30, 'America/New_York'), Date.parse('2026-11-02T06:30:00Z'));
});
test('push subscription validation only accepts trusted public push services and valid schedules', () => {
    for (const url of ['https://web.push.apple.com/test', 'https://fcm.googleapis.com/fcm/send/test', 'https://updates.push.services.mozilla.com/wpush/v2/test']) assert.ok(isPushEndpoint(url));
    for (const url of ['http://fcm.googleapis.com/test', 'https://127.0.0.1/test', 'https://fcm.googleapis.com.evil.test/test', 'https://fcm.googleapis.com:444/test', 'https://user:pass@fcm.googleapis.com/test']) assert.equal(isPushEndpoint(url), false);
    assert.ok(validPreference({ hour: 8, minute: 0, timeZone: 'Asia/Taipei', completedDate: null }));
    for (const value of [{ hour: 24, minute: 0, timeZone: 'Asia/Taipei', completedDate: null }, { hour: 8, minute: 0, timeZone: 'invalid', completedDate: null }]) assert.equal(validPreference(value), false);
});

const swSource = (await readFile(new URL('../web/sw.template.js', import.meta.url), 'utf8')).replace('__VERSION__', 'test').replace('__PRECACHE__', '[]');
function worker() {
    const events = new Map(), storage = new Map(), notifications = [], opened = [];
    const cache = { match: async path => storage.get(path)?.clone(), put: async (path, response) => storage.set(path, response.clone()) };
    const context = { self: { location: { origin: 'https://bible.example' }, registration: { showNotification: async (title, options) => notifications.push({ title, options }) }, clients: { matchAll: async () => [], openWindow: async url => opened.push(url) }, addEventListener: (event, fn) => events.set(event, fn) }, caches: { open: async () => cache }, URL, Response, Date };
    vm.runInNewContext(swSource, context);
    return { notifications, opened, async state(value) { await cache.put('/__reminder-state', new Response(JSON.stringify(value))); }, async push(data) { let work; events.get('push')({ data: { json: () => data }, waitUntil: promise => work = promise }); await work; }, async click(url) { let work; events.get('notificationclick')({ notification: { data: { url }, close() {} }, waitUntil: promise => work = promise }); await work; } };
}
test('background push displays a real notification once per day and opens today directly', async () => {
    const w = worker(); const payload = { date: '2026-10-29', expiresAt: Date.now() + 10000 };
    await w.state({ enabled: true }); await w.push(payload); await w.push(payload);
    assert.equal(w.notifications.length, 1); assert.equal(w.notifications[0].options.tag, 'bibledaily-daily-2026-10-29');
    await w.click('/read?today=1'); assert.equal(w.opened[0], 'https://bible.example/read?today=1');
    await w.click('https://evil.test/'); assert.equal(w.opened[1], 'https://bible.example/read?today=1');
});
test('offline completion, disabled preferences and expired notifications are suppressed on device', async () => {
    const w = worker();
    await w.state({ enabled: true, completedDate: '2026-10-29' }); await w.push({ date: '2026-10-29' });
    await w.state({ enabled: false }); await w.push({ test: true });
    await w.state({ enabled: true }); await w.push({ expiresAt: Date.now() - 1 });
    assert.equal(w.notifications.length, 0);
});
