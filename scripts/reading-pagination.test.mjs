import assert from 'node:assert/strict';
import test from 'node:test';
import { paginateReadingCards } from '../src/utils/readingPagination.ts';

function chapter(verses, chapterIdx = 0) {
    return { book: '詩篇', chapter: chapterIdx + 1, ref: `詩篇 ${chapterIdx + 1}章`, chapterIdx, chunkIdx: 0, totalChunks: 1, verses, verseRange: '' };
}
const measure = verse => Math.ceil(Array.from(verse.text).length / 8) * 20;

test('page height is bounded and every verse is preserved in reading order', () => {
    const source = [chapter(Array.from({ length: 30 }, (_, i) => ({ verseNum: String(i + 1), text: '話語'.repeat(i % 11 + 1) })))];
    const pages = paginateReadingCards(source, 100, 10, measure);
    assert.equal(pages.flatMap(page => page.verses).map(v => v.text).join(''), source[0].verses.map(v => v.text).join(''));
    for (const page of pages) assert.ok(page.verses.reduce((sum, verse) => sum + measure(verse), 0) + (page.verses.length - 1) * 10 <= 100);
});

test('a long verse splits without cutting Unicode characters or losing any text', () => {
    const text = '平安🌿與你同在。'.repeat(25);
    const pages = paginateReadingCards([chapter([{ verseNum: '1', text }])], 60, 10, measure);
    assert.ok(pages.length > 1);
    assert.equal(pages.flatMap(page => page.verses).map(verse => verse.text).join(''), text);
    for (const page of pages) for (const verse of page.verses) assert.ok(!/[\uD800-\uDBFF]$|^[\uDC00-\uDFFF]/.test(verse.text));
});

test('chapters remain separate and page counters reflect new pagination', () => {
    const pages = paginateReadingCards([chapter([{ verseNum: '1', text: '光' }]), chapter([{ verseNum: '1', text: '愛'.repeat(90) }], 1)], 60, 10, measure);
    assert.equal(pages[0].chapter, 1);
    const second = pages.filter(page => page.chapter === 2);
    assert.ok(second.length > 1);
    assert.deepEqual(second.map(page => page.chunkIdx), second.map((_, i) => i));
    assert.ok(second.every(page => page.totalChunks === second.length));
});

test('packing does not mutate the cached source shared with the native reader', () => {
    const source = [chapter([{ verseNum: '1', text: '真理'.repeat(100) }])];
    const before = JSON.stringify(source);
    paginateReadingCards(source, 60, 10, measure);
    assert.equal(JSON.stringify(source), before);
});

test('invalid viewports fail explicitly rather than silently losing text', () => {
    assert.throws(() => paginateReadingCards([chapter([{ verseNum: '1', text: '光' }])], 0, 10, measure));
});
