import type { ReadingCard } from './readingPlan';

export type ReadingAnchor = { book: string; chapter: number; verseNum: string; offset: number };
export type ReadingBookmark = { day: number; startDate: string; anchor: ReadingAnchor; updatedAt: number };
export const READING_FONTS = { small: 16, standard: 18, large: 22 } as const;
export type ReadingFont = keyof typeof READING_FONTS;
export const isReadingFont = (value: unknown): value is ReadingFont => value === 'small' || value === 'standard' || value === 'large';

export function isReadingAnchor(value: unknown): value is ReadingAnchor {
    const a = value as ReadingAnchor | null;
    return !!a && typeof a.book === 'string' && a.book.length > 0 && Number.isInteger(a.chapter) && a.chapter > 0 &&
        typeof a.verseNum === 'string' && a.verseNum.length > 0 && Number.isInteger(a.offset) && a.offset >= 0;
}

/** Store a scripture location, independent of screen size and page numbering. */
export function anchorForPage(cards: ReadingCard[], index: number): ReadingAnchor | null {
    const card = cards[index];
    const verse = card?.verses[0];
    if (!verse) return null;
    const offset = cards.slice(0, index).filter(c => c.book === card.book && c.chapter === card.chapter)
        .flatMap(c => c.verses).filter(v => v.verseNum === verse.verseNum)
        .reduce((sum, v) => sum + Array.from(v.text).length, 0);
    return { book: card.book, chapter: card.chapter, verseNum: verse.verseNum, offset };
}

export function pageForAnchor(cards: ReadingCard[], anchor: ReadingAnchor | null | undefined): number {
    if (!anchor) return 0;
    let offset = 0;
    let lastMatch = -1;
    for (let index = 0; index < cards.length; index++) {
        const card = cards[index];
        if (card.book !== anchor.book || card.chapter !== anchor.chapter) continue;
        for (const verse of card.verses) {
            if (verse.verseNum !== anchor.verseNum) continue;
            lastMatch = index;
            offset += Array.from(verse.text).length;
            if (anchor.offset < offset) return index;
        }
    }
    return Math.max(0, lastMatch);
}

export function validBookmarks(value: unknown): Record<string, ReadingBookmark> {
    if (!value || typeof value !== 'object') return {};
    return Object.fromEntries(Object.entries(value).filter(([key, b]) => b &&
        Number.isInteger(b.day) && b.day >= 1 && b.day <= 365 && /^\d{4}-\d{2}-\d{2}$/.test(b.startDate) &&
        key === `${b.startDate}:${b.day}` && Number.isFinite(b.updatedAt) && isReadingAnchor(b.anchor))
        .sort(([, a], [, b]) => b.updatedAt - a.updatedAt).slice(0, 365));
}
