import assert from 'node:assert/strict';
import test from 'node:test';
import { anchorForPage, pageForAnchor, validBookmarks, isReadingFont } from '../src/utils/readingPosition.ts';
import { paginateReadingCards } from '../src/utils/readingPagination.ts';
import { reconcileProgress } from '../src/utils/progressSync.ts';
import { readingStatusText } from '../src/utils/readingStatus.ts';

const chapter = (text, chapter = 1, verseNum = '1') => ({ book: '創世記', chapter, ref: '', chapterIdx: chapter - 1, chunkIdx: 0, totalChunks: 1, verses: [{ verseNum, text }], verseRange: '' });
const measure = v => Array.from(v.text).length * 10;

test('saved scripture returns to the same Unicode offset after font or viewport repagination', () => {
    const source = [chapter('起初🌿神創造天地'.repeat(30))];
    const original = paginateReadingCards(source, 100, 0, measure);
    const anchor = anchorForPage(original, 7);
    assert.equal(anchor.offset, 70);
    const larger = paginateReadingCards(source, 60, 0, measure);
    const index = pageForAnchor(larger, anchor);
    assert.ok(anchorForPage(larger, index).offset <= anchor.offset);
    assert.ok(anchorForPage(larger, index + 1).offset > anchor.offset);
    assert.equal(pageForAnchor(original, anchor), 7);
});
test('chapter and verse identities do not collide; stale bookmarks start safely at page one', () => {
    const cards = [chapter('一'), chapter('二', 2), chapter('三', 2, '2')];
    assert.equal(pageForAnchor(cards, anchorForPage(cards, 1)), 1);
    assert.equal(pageForAnchor(cards, { book: '不存在', chapter: 1, verseNum: '1', offset: 0 }), 0);
});
test('persisted bookmarks reject corruption and stay scoped to the reading plan', () => {
    const bookmark = { day: 1, startDate: '2026-10-29', anchor: anchorForPage([chapter('光')], 0), updatedAt: 1 };
    assert.deepEqual(validBookmarks(JSON.parse(JSON.stringify({ '2026-10-29:1': bookmark, bad: bookmark }))), { '2026-10-29:1': bookmark });
    assert.deepEqual(validBookmarks({ '2026-10-29:1': { ...bookmark, anchor: { ...bookmark.anchor, offset: -1 } } }), {});
});
test('invalid persisted font values cannot escape the three readable sizes', () => {
    for (const font of ['small', 'standard', 'large']) assert.equal(isReadingFont(font), true);
    for (const font of ['__proto__', 'toString', 'huge', null, 0]) assert.equal(isReadingFont(font), false);
});

function syncFixture() {
    let local = { startDate: '2026-10-29', completedDays: [1], currentStreak: 1, pendingSync: true, pendingReset: false, revision: 1 };
    let remote = { startDate: local.startDate, completedDays: [], currentStreak: 0 };
    let owner = 'user-1'; let online = true; let onPush; let pushes = 0;
    const deps = {
        read: () => ({ ...local, completedDays: [...local.completedDays] }), identity: () => owner, online: () => online,
        apply: patch => { local = { ...local, ...patch }; },
        fetch: async () => ({ ...remote }),
        push: async data => { pushes++; await onPush?.(); remote = data; return data; },
        reset: async date => { remote = { startDate: date, completedDays: [], currentStreak: 0 }; return remote; },
    };
    return { deps, get local() { return local; }, get pushes() { return pushes; }, edit: patch => { local = { ...local, ...patch, revision: local.revision + 1 }; }, onPush: cb => { onPush = cb; }, owner: value => { owner = value; }, offline: () => { online = false; } };
}
test('offline progress is retained and only marked synced after an actual server acknowledgement', async () => {
    const f = syncFixture(); f.offline();
    assert.equal(await reconcileProgress(f.deps), false);
    assert.equal(f.local.pendingSync, true); assert.equal(f.pushes, 0);
});
test('a failed sync keeps the completion queue for retry', async () => {
    const f = syncFixture(); f.onPush(() => { throw new Error('network failed'); });
    await assert.rejects(reconcileProgress(f.deps));
    assert.equal(f.local.pendingSync, true); assert.deepEqual(f.local.completedDays, [1]);
    f.onPush(undefined);
    assert.equal(await reconcileProgress(f.deps), true); assert.equal(f.local.pendingSync, false);
});
test('an older acknowledgement cannot clear a newer completion made during sync', async () => {
    const f = syncFixture();
    f.onPush(() => { if (f.pushes === 1) f.edit({ completedDays: [1, 2], pendingSync: true }); });
    assert.equal(await reconcileProgress(f.deps), true);
    assert.deepEqual(f.local.completedDays, [1, 2]); assert.equal(f.local.pendingSync, false); assert.equal(f.pushes, 2);
});
test('changing account during a request cannot apply the previous account response', async () => {
    const f = syncFixture(); f.onPush(() => f.owner('user-2'));
    assert.equal(await reconcileProgress(f.deps), false); assert.equal(f.local.pendingSync, true);
});
test('an offline reset followed by completion uploads the new plan after the reset', async () => {
    const f = syncFixture(); f.edit({ pendingReset: true, pendingSync: true, completedDays: [2] });
    assert.equal(await reconcileProgress(f.deps), true);
    assert.deepEqual(f.local.completedDays, [2]); assert.equal(f.local.pendingReset, false); assert.equal(f.local.pendingSync, false);
});
test('locally retained completions missing from the cloud are reconciled before claiming success', async () => {
    const f = syncFixture(); f.edit({ pendingSync: false });
    assert.equal(await reconcileProgress(f.deps), true); assert.equal(f.pushes, 1); assert.deepEqual(f.local.completedDays, [1]);
});
const status = { online: true, ready: false, checking: false, storageError: false, signedIn: true, pending: false, syncing: false, syncError: false, synced: false };
test('UI never claims offline availability or cloud success without confirmation', () => {
    assert.match(readingStatusText(status).offline, /尚未下載/);
    assert.match(readingStatusText(status).progress, /尚未確認/);
    assert.match(readingStatusText({ ...status, synced: true }).progress, /已同步/);
    assert.match(readingStatusText({ ...status, synced: true, pending: true }).progress, /等待同步/);
    assert.match(readingStatusText({ ...status, storageError: true }).progress, /無法保存/);
    assert.match(readingStatusText({ ...status, online: false, ready: true }).offline, /離線中.*可閱讀/);
    assert.equal(readingStatusText({ ...status, signedIn: false }).retry, false);
});
