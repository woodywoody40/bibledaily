/**
 * Bible API utility using chinese-bible-search (和合本正體字)
 * The underlying bibleText.js is ~3.6MB loaded once into memory.
 * All lookups are synchronous O(1) via pre-built index.
 */

// @ts-ignore – no type declarations for this package
import bibleSearch from 'chinese-bible-search';

export type Verse = {
    verseNum: string;  // e.g. "1", "2:3"
    text: string;
};

let isConfigured = false;

function ensureConfigured(
    onTitle: (t: string) => void,
    onVerse: (prefix: string, text: string) => void,
) {
    bibleSearch.setOptions({
        onError: (err: string, source?: string) => {
            // Silently ignore lookup errors (e.g. invalid reference)
            console.warn('[Bible]', err, source ?? '');
        },
        onTitle,
        onTextLine: onVerse,
    });
}

/**
 * Returns all verses for a given book + chapter.
 * bookName must be Traditional Chinese (正體字), e.g. '創世記', '馬太福音'
 */
export function getChapterVerses(bookName: string, chapter: number): Verse[] {
    const verses: Verse[] = [];
    let title = '';

    ensureConfigured(
        (t) => { title = t; },
        (prefix, text) => {
            verses.push({ verseNum: prefix.trim(), text: text.trim() });
        },
    );

    // indexSearch format: book + chapter number (no space needed)
    // e.g. '創世記1'  '馬太福音5'
    bibleSearch.indexSearch(`${bookName}${chapter}`);

    return verses;
}

/**
 * Returns the full text of a chapter as a single joined string.
 * Useful for the card reader view.
 */
export function getChapterText(bookName: string, chapter: number): string {
    const verses = getChapterVerses(bookName, chapter);
    if (!verses.length) return `（${bookName} 第 ${chapter} 章）\n\n暫無資料。`;
    return verses.map(v => `${v.verseNum} ${v.text}`).join('\n');
}

/**
 * Quick verse lookup, e.g. getVerse('約翰福音', 3, 16)
 */
export function getVerse(bookName: string, chapter: number, verse: number): string {
    const verses = getChapterVerses(bookName, chapter);
    const v = verses.find(v => v.verseNum === String(verse));
    return v?.text ?? '';
}
