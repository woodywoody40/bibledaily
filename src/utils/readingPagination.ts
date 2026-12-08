import type { Verse } from './bibleApi';
import type { ReadingCard } from './readingPlan';

/** Pack real measured text into book pages without dropping or shortening a verse. */
export function paginateReadingCards(
    source: ReadingCard[],
    capacity: number,
    gap: number,
    measure: (verse: Verse) => number,
): ReadingCard[] {
    if (capacity <= 0) throw new Error('A reading page must have room for text');
    const result: ReadingCard[] = [];
    let groupStart = 0;
    while (groupStart < source.length) {
        const template = source[groupStart];
        let groupEnd = groupStart + 1;
        while (groupEnd < source.length && source[groupEnd].chapterIdx === template.chapterIdx) groupEnd++;
        const chapterPages: Verse[][] = [];
        let page: Verse[] = [];
        let used = 0;
        const commit = () => { if (page.length) chapterPages.push(page); page = []; used = 0; };
        const append = (verse: Verse, height: number) => {
            if (page.length && used + gap + height > capacity) commit();
            used += (page.length ? gap : 0) + height;
            page.push(verse);
        };
        for (const verse of source.slice(groupStart, groupEnd).flatMap(card => card.verses)) {
            const height = measure(verse);
            if (height <= capacity) { append(verse, height); continue; }
            // Only exceptionally long verses need splitting; preserve Unicode characters.
            commit();
            const characters = Array.from(verse.text);
            let offset = 0;
            while (offset < characters.length) {
                let low = 1;
                let high = characters.length - offset;
                let fits = 1;
                while (low <= high) {
                    const count = Math.floor((low + high) / 2);
                    const text = characters.slice(offset, offset + count).join('');
                    if (measure({ ...verse, text }) <= capacity) { fits = count; low = count + 1; }
                    else high = count - 1;
                }
                const segment = { ...verse, text: characters.slice(offset, offset + fits).join('') };
                append(segment, measure(segment));
                offset += fits;
                if (offset < characters.length) commit();
            }
        }
        commit();
        chapterPages.forEach((verses, chunkIdx) => result.push({
            ...template, verses, chunkIdx, totalChunks: chapterPages.length,
            verseRange: `${verses[0].verseNum}─${verses[verses.length - 1].verseNum}`,
        }));
        groupStart = groupEnd;
    }
    return result;
}
