/**
 * Bible API utility using chinese-bible-search (和合本正體字)
 * The underlying bibleText.js is ~3.6MB loaded once into memory.
 * All lookups are synchronous O(1) via pre-built index.
 */

export type Verse = {
    verseNum: string;  // e.g. "1", "2:3"
    text: string;
};

type BibleSearch = {
    setOptions: (options: {
        onError: (err: string, source?: string) => void;
        onTitle: (title: string) => void;
        onTextLine: (prefix: string, text: string) => void;
    }) => void;
    indexSearch: (reference: string) => void;
};

let bibleSearch: BibleSearch | null = null;
let loading: Promise<void> | null = null;

/**
 * Load the ~3.6MB Bible index on demand instead of putting it in the
 * initial web bundle. Safe to call repeatedly.
 */
export function preloadBibleSearch(): Promise<void> {
    if (bibleSearch) return Promise.resolve();
    if (!loading) {
        loading = import('chinese-bible-search')
            .then((mod: any) => {
                bibleSearch = (mod.default ?? mod) as BibleSearch;
            })
            .catch(err => {
                loading = null;
                throw err;
            });
    }
    return loading;
}

export function isBibleSearchReady(): boolean {
    return bibleSearch !== null;
}

function ensureConfigured(
    onTitle: (t: string) => void,
    onVerse: (prefix: string, text: string) => void,
): BibleSearch {
    if (!bibleSearch) throw new Error('Bible data is still loading');
    const search = bibleSearch;
    search.setOptions({
        onError: (err: string, source?: string) => {
            // Silently ignore lookup errors (e.g. invalid reference)
            console.warn('[Bible]', err, source ?? '');
        },
        onTitle,
        onTextLine: onVerse,
    });
    return search;
}

/**
 * Returns all verses for a given book + chapter.
 * bookName must be Traditional Chinese (正體字), e.g. '創世記', '馬太福音'
 */
export function getChapterVerses(bookName: string, chapter: number): Verse[] {
    const verses: Verse[] = [];
    let title = '';

    const search = ensureConfigured(
        (t) => { title = t; },
        (prefix, text) => {
            verses.push({ verseNum: prefix.trim(), text: text.trim() });
        },
    );

    // indexSearch format: book + chapter number (no space needed)
    // e.g. '?��?�?'  '馬太福音5'
    const aliases: Readonly<Record<string, string>> = {
        哀歌: '耶利米哀歌', 腓立比書: '腓利比書',
        約翰一書: '約翰壹書', 約翰二書: '約翰貳書', 約翰三書: '約翰參書',
    };
    search.indexSearch(`${aliases[bookName] ?? bookName}${chapter}`);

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
