import content from '../constants/readingContent.json';

export const READING_CACHE = `bibledaily-reading-content-${content.version}`;
const urlFor = (day: number) => `${content.directory}day-${String(day).padStart(3, '0')}.json`;

async function valid(response: Response | undefined, day: number) {
    if (!response?.ok) return false;
    try {
        const data = await response.clone().json();
        return data.version === content.version && data.day === day && Array.isArray(data.passages) && data.passages.length > 0 &&
            data.passages.every((p: { verses?: { verseNum: string; text: string }[] }) => p.verses?.length && p.verses.every(v => typeof v.verseNum === 'string' && typeof v.text === 'string'));
    } catch { return false; }
}

/** Report availability only after verifying the scripture actually exists in persistent cache. */
export async function prepareOfflineDay(day: number): Promise<boolean> {
    if (!('caches' in globalThis)) return false;
    try {
        const url = urlFor(day);
        if (await valid(await caches.match(url), day)) return true;
        if (navigator.onLine === false) return false;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 10_000);
        try {
            const response = await fetch(url, { cache: 'force-cache', signal: controller.signal });
            if (!await valid(response, day)) return false;
            const cache = await caches.open(READING_CACHE);
            await cache.put(url, response);
            return true;
        } finally { clearTimeout(timer); }
    } catch { return false; }
}
