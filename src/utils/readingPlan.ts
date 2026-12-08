import biblePlan from '../constants/biblePlan.json';
import { Platform } from 'react-native';
import readingContent from '../constants/readingContent.json';
import { getChapterVerses, preloadBibleSearch, type Verse } from './bibleApi';

export type DailyPassage = { book: string; chapter: number; ref: string };
export type ReadingCard = {
    book: string; chapter: number; ref: string;
    chapterIdx: number; chunkIdx: number; totalChunks: number;
    verses: Verse[]; verseRange: string;
};

const VERSES_PER_PAGE = 6;
const sessions = new Map<number, Promise<ReadingCard[]>>();

export function getDayPassages(day: number): DailyPassage[] {
    const safeDay = Number.isFinite(day) ? Math.max(1, Math.min(365, Math.trunc(day))) : 1;
    return biblePlan[safeDay - 1]?.passages ?? [];
}

/** Build once per day. Page changes never reload or re-parse the Bible index. */
export function buildReadingCards(day: number): Promise<ReadingCard[]> {
    const existing = sessions.get(day);
    if (existing) return existing;
    const pending = (async () => {
        const passages = getDayPassages(day);
        let dailyVerses: Verse[][] | undefined;
        if (Platform.OS === 'web') {
            try {
                // PWA reads a few KB for today, rather than parsing the whole Bible on entry.
                const response = await fetch(`${readingContent.directory}day-${String(day).padStart(3, '0')}.json`, { cache: 'force-cache' });
                if (!response.ok) throw new Error('Daily content unavailable');
                const data = await response.json();
                if (data.version !== readingContent.version || data.day !== day || data.passages?.length !== passages.length) throw new Error('Invalid daily content');
                dailyVerses = passages.map((passage, index) => {
                    const entry = data.passages[index];
                    if (entry.book !== passage.book || entry.chapter !== passage.chapter || !Array.isArray(entry.verses) || !entry.verses.length || !entry.verses.every((verse: Verse) => typeof verse.verseNum === 'string' && typeof verse.text === 'string')) throw new Error('Invalid passage');
                    return entry.verses as Verse[];
                });
            } catch { /* The bundled index remains the offline and native fallback. */ }
        }
        if (!dailyVerses) await preloadBibleSearch();
        const cards: ReadingCard[] = [];
        passages.forEach((passage, chapterIdx) => {
            let verses: Verse[] = dailyVerses?.[chapterIdx] ?? [];
            if (!dailyVerses) try { verses = getChapterVerses(passage.book, passage.chapter); } catch { /* Preserve the existing fallback. */ }
            if (!verses.length) verses = [{ verseNum: '1', text: '暫無資料。' }];
            const totalChunks = Math.ceil(verses.length / VERSES_PER_PAGE);
            for (let chunkIdx = 0; chunkIdx < totalChunks; chunkIdx++) {
                const chunk = verses.slice(chunkIdx * VERSES_PER_PAGE, (chunkIdx + 1) * VERSES_PER_PAGE);
                const first = chunk[0].verseNum;
                const last = chunk[chunk.length - 1].verseNum;
                cards.push({ ...passage, chapterIdx, chunkIdx, totalChunks, verses: chunk, verseRange: first === last ? first : `${first}─${last}` });
            }
        });
        return cards;
    })().catch(error => { sessions.delete(day); throw error; });
    sessions.set(day, pending);
    if (sessions.size > 8) sessions.delete(sessions.keys().next().value!);
    return pending;
}
