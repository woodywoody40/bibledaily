import { memo, useMemo, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { useTheme, type ThemeColors } from '../store/useThemeStore';
import { useReducedMotion } from '../utils/motion';
import { buildReadingCards, type ReadingCard } from '../utils/readingPlan';
import { paginateReadingCards } from '../utils/readingPagination';
import type { Verse } from '../utils/bibleApi';
import type { PwaReadingSessionProps } from './PwaReadingSession';
import AppIcon from './AppIcon';
import ReadingFontControl from './ReadingFontControl';
import ReadingStatus from './ReadingStatus';
import { useReaderStore } from '../store/useReaderStore';
import { useBibleStore } from '../store/useBibleStore';
import { READING_FONTS, anchorForPage, pageForAnchor, type ReadingAnchor } from '../utils/readingPosition';
import { prepareOfflineDay } from '../utils/offlineReading.web';
import { useDeviceStatusStore } from '../store/useDeviceStatusStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { useListeningStore } from '../store/useListeningStore';
import { pauseListening, stopListening } from '../services/listening.web';
import ListeningControls from './ListeningControls.web';

const CSS = `
.pwa-reader { position:relative; display:flex; flex:1; flex-direction:column; width:100%; height:100%; max-height:100dvh; min-height:0; overflow:hidden; font-family:inherit; box-sizing:border-box; }
.pwa-reader * { box-sizing:border-box; }
.pwa-reader button { font:inherit; cursor:pointer; border:0; -webkit-tap-highlight-color:transparent; }
.pwa-reader button:disabled { cursor:default; opacity:.35; }
.pwa-reader button:active:not(:disabled) { opacity:.75; }
.pwa-reader__header { display:grid; grid-template-columns:48px 1fr 48px; align-items:center; padding: max(6px,env(safe-area-inset-top)) 16px 4px; flex-shrink:0; }
.pwa-reader__back { display:flex; width:48px; height:48px; align-items:center; background:transparent; color:inherit; }
.pwa-reader__font-toggle { width:48px; height:48px; background:transparent; color:inherit; font-size:17px !important; font-weight:600 !important; }
.pwa-reader__settings { flex-shrink:0; padding:10px 24px 16px; border-bottom:1px solid var(--reader-border); }
.pwa-reader__heading { text-align:center; }
.pwa-reader__heading p { margin:0 0 3px; font-size:12px; color:var(--reader-muted); }
.pwa-reader__heading h1 { margin:0; font-size:19px; line-height:27px; font-weight:600; }
.pwa-reader__progress { display:flex; min-height:24px; flex-shrink:0; justify-content:center; gap:4px; padding:9px 24px 12px; }
.pwa-reader__step { flex:1; max-width:18px; height:3px; border-radius:2px; background:var(--reader-border); }
.pwa-reader__step[data-read=true] { background:var(--reader-accent); }
.pwa-reader__body { position:relative; display:flex; flex:1; min-height:0; }
.pwa-reader__pager { display:flex; flex:1; min-height:0; width:100%; overflow-x:auto; overflow-y:hidden; scroll-snap-type:x mandatory; overscroll-behavior-x:contain; touch-action:pan-x pan-y pinch-zoom; scrollbar-width:none; -webkit-overflow-scrolling:touch; }
.pwa-reader__pager::-webkit-scrollbar { display:none; }
.pwa-reader__page { flex:0 0 100%; width:100%; min-width:0; height:100%; min-height:0; overflow-y:auto; overflow-x:hidden; overscroll-behavior-y:contain; scroll-snap-align:start; scroll-snap-stop:always; touch-action:pan-x pan-y pinch-zoom; -webkit-overflow-scrolling:touch; padding:18px 32px 28px; }
.pwa-reader__chapter { display:flex; align-items:flex-start; justify-content:space-between; gap:16px; padding-bottom:20px; border-bottom:1px solid var(--reader-border); }
.pwa-reader__book { color:var(--reader-muted); font-size:12px; margin:0 0 5px; }
.pwa-reader__chapter h2 { font-size:19px; line-height:27px; font-weight:600; margin:0; }
.pwa-reader__chunk { color:var(--reader-muted); background:var(--reader-tint); padding:5px 9px; border-radius:8px; font-size:12px; white-space:nowrap; }
.pwa-reader__verses { padding-top:22px; }
.pwa-reader__verse { display:grid; grid-template-columns:max-content minmax(0,1fr); column-gap:10px; align-items:baseline; margin:0 0 17px; }
.pwa-reader__verse:last-child { margin-bottom:0; }
.pwa-reader__number { font-size:11px; color:var(--reader-muted); line-height:1.8; }
.pwa-reader__text { font-size:var(--reader-font,18px); line-height:1.85; letter-spacing:.3px; overflow-wrap:anywhere; user-select:text; -webkit-user-select:text; }
.pwa-reader__footer { flex-shrink:0; padding:12px 24px max(12px,env(safe-area-inset-bottom)); border-top:1px solid var(--reader-border); }
.pwa-reader__nav { display:grid; grid-template-columns:minmax(0,1fr) auto minmax(0,1fr); gap:12px; align-items:center; }
.pwa-reader__nav button { min-height:56px; border-radius:12px; padding:10px 8px; display:flex; align-items:center; justify-content:center; gap:4px; font-size:14px; font-weight:500; color:var(--reader-ink); background:var(--reader-tint); }
.pwa-reader__nav output { font-size:12px; color:var(--reader-muted); white-space:nowrap; text-align:center; }
.pwa-reader__nav .pwa-reader__finish { color:var(--reader-on-accent); background:var(--reader-accent); }
.pwa-reader__hint { color:var(--reader-muted); font-size:11px; line-height:18px; margin:9px 0 0; text-align:center; }
.pwa-reader__listening { flex-shrink:0; padding:8px 24px 12px; border-bottom:1px solid var(--reader-border); }
.pwa-reader__listen-row { display:flex; gap:10px; }
.pwa-reader__listen-row button { min-height:56px; padding:10px 12px; border-radius:12px; color:var(--reader-ink); background:var(--reader-tint); }
.pwa-reader__listen-button { flex:1; display:flex; align-items:center; justify-content:center; gap:8px; }
.pwa-reader__speed { flex-shrink:0; }
.pwa-reader__listen-status { margin:8px 0 0; color:var(--reader-muted); font-size:13px; line-height:1.6; }
.pwa-reader__verse[data-speaking=true] { background:var(--reader-tint); border-radius:4px; }
body[data-easy-read=true] .pwa-reader__header { grid-template-columns:56px 1fr 56px; }
body[data-easy-read=true] .pwa-reader :is(h1,h2) { font-size:23px; line-height:1.5; }
body[data-easy-read=true] .pwa-reader__page { padding-left:20px; padding-right:20px; }
body[data-easy-read=true] .pwa-reader__number { font-size:15px; }
body[data-easy-read=true] .pwa-reader :is(.pwa-reader__book,.pwa-reader__chunk,.pwa-reader__listen-status,.pwa-reader__nav output) { font-size:16px; }
body[data-easy-read=true] .pwa-reader__nav button { font-size:18px; }
body[data-easy-read=true] .pwa-reader__chapter { padding-bottom:12px; gap:10px; }
body[data-easy-read=true] .pwa-reader__chapter > div { display:flex; align-items:baseline; flex-wrap:wrap; gap:6px; }
body[data-easy-read=true] .pwa-reader__book { margin:0; }
.pwa-reader__notice { position:absolute; inset:0; padding:14px 32px; font-size:14px; line-height:24px; color:var(--reader-muted); }
.pwa-reader__retry { min-height:48px; padding:12px 20px; border-radius:12px; background:var(--reader-tint); color:var(--reader-ink); }
.pwa-reader__skeleton { height:12px; background:var(--reader-border); border-radius:4px; margin:24px 0; max-width:100%; }
@media (max-width:350px) { .pwa-reader__page { padding-left:22px; padding-right:22px; } .pwa-reader__footer { padding-left:16px; padding-right:16px; } .pwa-reader__nav { gap:8px; } .pwa-reader__nav button { font-size:13px; } }
@media (max-height:480px) { .pwa-reader__heading p,.pwa-reader__hint,.pwa-reader__book { display:none; } .pwa-reader__header { padding-bottom:0; } .pwa-reader__progress { padding-top:5px; padding-bottom:8px; min-height:16px; } .pwa-reader__page { padding-top:8px; padding-bottom:12px; } .pwa-reader__chapter { padding-bottom:10px; } .pwa-reader__verses { padding-top:12px; } .pwa-reader__footer { padding-top:8px; } }
`;

function measureBookPages(source: ReadingCard[], reader: HTMLElement, width: number, height: number) {
    const sizer = document.createElement('section');
    sizer.className = 'pwa-reader__page';
    sizer.setAttribute('aria-hidden', 'true'); sizer.inert = true;
    Object.assign(sizer.style, { position: 'absolute', left: '-10000px', top: '0', width: `${width}px`, height: 'auto', visibility: 'hidden', overflow: 'visible' });
    const heading = document.createElement('div'); heading.className = 'pwa-reader__chapter';
    const headingText = document.createElement('div');
    const book = document.createElement('p'); book.className = 'pwa-reader__book'; book.textContent = source[0].book;
    const title = document.createElement('h2'); title.textContent = `第 ${source[0].chapter} 章`;
    headingText.append(book, title);
    const count = document.createElement('span'); count.className = 'pwa-reader__chunk'; count.textContent = '1/99';
    heading.append(headingText, count); sizer.append(heading);
    const verses = document.createElement('div'); verses.className = 'pwa-reader__verses';
    const sourceVerses = source.flatMap(card => card.verses);
    const rows = sourceVerses.map(verse => {
        const row = document.createElement('p'); row.className = 'pwa-reader__verse';
        const number = document.createElement('span'); number.className = 'pwa-reader__number'; number.textContent = verse.verseNum;
        const text = document.createElement('span'); text.className = 'pwa-reader__text'; text.textContent = verse.text;
        row.append(number, text); verses.append(row); return row;
    });
    sizer.append(verses); reader.append(sizer);
    try {
        // Insert all ordinary verses once, then batch the reads instead of measuring each keystroke.
        const heights = new Map(sourceVerses.map((verse, index) => [`${verse.verseNum}\0${verse.text}`, rows[index].getBoundingClientRect().height]));
        const style = getComputedStyle(sizer);
        const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
        const gap = parseFloat(getComputedStyle(rows[0]).marginBottom) || 17;
        const lineHeight = parseFloat(getComputedStyle(rows[0].lastElementChild!).lineHeight);
        let maxHeading = heading.getBoundingClientRect().height;
        for (const card of source.filter(card => card.chunkIdx === 0)) {
            book.textContent = card.book; title.textContent = `第 ${card.chapter} 章`;
            maxHeading = Math.max(maxHeading, heading.getBoundingClientRect().height);
        }
        const room = Math.floor(height - padding - maxHeading - parseFloat(getComputedStyle(verses).paddingTop) - 3);
        const measure = (verse: Verse) => {
            const key = `${verse.verseNum}\0${verse.text}`;
            const saved = heights.get(key);
            if (saved !== undefined) return saved;
            rows[0].firstElementChild!.textContent = verse.verseNum;
            rows[0].lastElementChild!.textContent = verse.text;
            const measured = rows[0].getBoundingClientRect().height; heights.set(key, measured); return measured;
        };
        return { pages: paginateReadingCards(source, Math.max(room, lineHeight), gap, measure), overflowFallback: room < lineHeight };
    } finally { sizer.remove(); }
}

/** Memoized verse DOM stays mounted while the browser moves between pages. */
const ReadingPage = memo(function ReadingPage({ card, speakingVerse }: { card: ReadingCard; speakingVerse: string | null }) {
    return <>
        <div className="pwa-reader__chapter">
            <div><p className="pwa-reader__book">{card.book}</p><h2>第 {card.chapter} 章</h2></div>
            <span className="pwa-reader__chunk">{card.chunkIdx + 1}/{card.totalChunks}</span>
        </div>
        <div className="pwa-reader__verses">{card.verses.map((verse, index) => (
            <p className="pwa-reader__verse" key={`${verse.verseNum}-${index}`} data-speaking={speakingVerse === `${card.book}:${card.chapter}:${verse.verseNum}`}>
                <span className="pwa-reader__number">{verse.verseNum}</span><span className="pwa-reader__text">{verse.text}</span>
            </p>
        ))}</div>
    </>;
});

function readerColors(theme: ThemeColors): CSSProperties {
    return {
        backgroundColor: theme.BG, color: theme.TEXT,
        '--reader-accent': theme.ACC, '--reader-muted': theme.MUTED,
        '--reader-on-accent': theme.ON_ACC,
        '--reader-border': theme.BORDER, '--reader-tint': theme.ACCL, '--reader-ink': theme.TEXT,
    } as CSSProperties;
}

export default function PwaReadingSession({ day, isToday, onComplete, onBack }: PwaReadingSessionProps) {
    const theme = useTheme();
    const reducedMotion = useReducedMotion();
    const font = useReaderStore(s => s.font);
    const easyRead = useSettingsStore(s => s.easyRead);
    const speech = useListeningStore();
    const speaking = speech.session === `${useBibleStore.getState().startDate}:${day}` && speech.status === 'playing' ? speech.anchor : null;
    const startDate = useBibleStore(s => s.startDate);
    const [showSettings, setShowSettings] = useState(false);
    const savedAnchor = useRef(useReaderStore.getState().bookmarks[`${startDate}:${day}`]?.anchor);
    const locationRef = useRef<ReadingAnchor | undefined>(savedAnchor.current);
    const completedRef = useRef(false);
    const [cards, setCards] = useState<ReadingCard[]>([]);
    const [sourceCards, setSourceCards] = useState<ReadingCard[]>([]);
    const [overflowFallback, setOverflowFallback] = useState(false);
    const [index, setIndex] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [attempt, setAttempt] = useState(0);
    const [completing, setCompleting] = useState(false);
    const pagerRef = useRef<HTMLDivElement>(null);
    const readerRef = useRef<HTMLDivElement>(null);
    const cardsRef = useRef(cards); cardsRef.current = cards;
    const indexRef = useRef(0);
    const targetRef = useRef<number | null>(null);
    const pageWidthRef = useRef(0);
    const repaginatingRef = useRef(false);
    const speechVerses = useMemo(() => sourceCards.flatMap(card => card.verses.map(verse => ({ ...verse, book: card.book, chapter: card.chapter }))), [sourceCards]);

    useEffect(() => {
        let active = true;
        setLoading(true); setError(''); setIndex(0); indexRef.current = 0; targetRef.current = null;
        buildReadingCards(day).then(result => {
            if (!active) return;
            if (!result.length) { setError('今天的經文暫時無法載入，請重新嘗試。'); return; }
            setSourceCards(result);
            void prepareOfflineDay(day).then(ready => {
                useDeviceStatusStore.setState(state => ({ offlineDays: { ...state.offlineDays, [day]: ready } }));
            });
        }).catch(() => {
            if (active) setError('經文尚未準備好。請確認網路連線後再試一次。');
        }).finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [day, attempt]);

    useLayoutEffect(() => {
        const pager = pagerRef.current;
        const reader = readerRef.current;
        if (!pager || !reader || !sourceCards.length || loading) return;
        let previousSize = '';
        const paginate = (force = false) => {
            const { width, height } = pager.getBoundingClientRect();
            const size = `${width}:${height}`;
            if ((!force && previousSize === size) || width <= 0 || height <= 0) return;
            previousSize = size;
            repaginatingRef.current = true;
            pageWidthRef.current = width;
            // Keep the intended scripture anchor through successive settings/resizes.
            // A new page may begin earlier; that is not a new user reading position.
            const anchor = locationRef.current ?? anchorForPage(cardsRef.current, indexRef.current);
            const next = measureBookPages(sourceCards, reader, width, height);
            const nextIndex = pageForAnchor(next.pages, anchor);
            if (!locationRef.current) locationRef.current = anchorForPage(next.pages, nextIndex) ?? undefined;
            indexRef.current = nextIndex; targetRef.current = null; setIndex(nextIndex);
            setOverflowFallback(next.overflowFallback); setCards(next.pages);
        };
        paginate();
        const resize = new ResizeObserver(() => paginate()); resize.observe(pager);
        const onFonts = () => paginate(true);
        document.fonts?.addEventListener('loadingdone', onFonts);
        return () => { resize.disconnect(); document.fonts?.removeEventListener('loadingdone', onFonts); };
    }, [sourceCards, loading, font, easyRead]);

    useLayoutEffect(() => {
        const pager = pagerRef.current;
        if (pager && cards.length) pager.scrollTo({ left: indexRef.current * pager.getBoundingClientRect().width, behavior: 'instant' });
        repaginatingRef.current = false;
    }, [cards]);

    useEffect(() => {
        if (!cards.length || !speaking || !pagerRef.current) return;
        const page = pageForAnchor(cards, speaking);
        locationRef.current = speaking;
        if (page !== indexRef.current) {
            indexRef.current = page; targetRef.current = null; setIndex(page);
            pagerRef.current.scrollTo({ left: page * pagerRef.current.getBoundingClientRect().width, behavior: 'instant' });
        }
    }, [cards, speaking]);
    useEffect(() => {
        if (speech.session !== `${startDate}:${day}` || speech.status !== 'ended' || !cards.length) return;
        const page = cards.length - 1;
        indexRef.current = page; setIndex(page); locationRef.current = anchorForPage(cards, page) ?? undefined;
        pagerRef.current?.scrollTo({ left: page * pagerRef.current.getBoundingClientRect().width, behavior: 'instant' });
    }, [speech.status, speech.session, cards, startDate, day]);

    useEffect(() => {
        function save() {
            if (loading || error || completedRef.current) return;
            const anchor = locationRef.current ?? anchorForPage(cardsRef.current, indexRef.current);
            if (anchor) useReaderStore.getState().savePosition(startDate, day, anchor);
        }
        save();
        window.addEventListener('pagehide', save);
        const visibility = () => { if (document.visibilityState === 'hidden') save(); };
        document.addEventListener('visibilitychange', visibility);
        return () => { save(); window.removeEventListener('pagehide', save); document.removeEventListener('visibilitychange', visibility); };
    }, [index, cards, loading, error, startDate, day]);

    useEffect(() => {
        const pager = pagerRef.current;
        if (!pager || loading || error) return;
        const syncIndex = () => {
            const width = pageWidthRef.current;
            // Resize can dispatch a scroll event before the new page layout commits.
            if (!width || repaginatingRef.current || Math.abs(pager.getBoundingClientRect().width - width) > 0.5) return;
            const next = Math.max(0, Math.min(cards.length - 1, Math.round(pager.scrollLeft / width)));
            if (next === targetRef.current) targetRef.current = null;
            if (next !== indexRef.current) {
                locationRef.current = anchorForPage(cardsRef.current, next) ?? undefined;
                indexRef.current = next; setIndex(next);
            }
        };
        const releaseTarget = () => { targetRef.current = null; pauseListening(); };
        // Passive listeners observe position only. The browser owns touch, inertia and snapping.
        pager.addEventListener('scroll', syncIndex, { passive: true });
        pager.addEventListener('pointerdown', releaseTarget, { passive: true });
        pager.addEventListener('touchstart', releaseTarget, { passive: true });
        pager.addEventListener('wheel', releaseTarget, { passive: true });
        return () => {
            pager.removeEventListener('scroll', syncIndex);
            pager.removeEventListener('pointerdown', releaseTarget);
            pager.removeEventListener('touchstart', releaseTarget);
            pager.removeEventListener('wheel', releaseTarget);
        };
    }, [cards, loading, error]);

    const navigate = useCallback((direction: number) => {
        pauseListening();
        const pager = pagerRef.current;
        if (!pager) return;
        const next = Math.max(0, Math.min(cards.length - 1, (targetRef.current ?? indexRef.current) + direction));
        targetRef.current = next;
        pager.scrollTo({ left: next * pager.getBoundingClientRect().width, behavior: reducedMotion ? 'instant' : 'smooth' });
    }, [cards.length, reducedMotion]);

    function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        if (event.altKey || event.ctrlKey || event.metaKey || (event.target as HTMLElement).closest('button, input, textarea, select, a, [contenteditable=true]')) return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault(); navigate(event.key === 'ArrowRight' ? 1 : -1);
        }
    }

    async function complete() {
        if (completing) return;
        setCompleting(true);
        stopListening();
        try {
            await onComplete();
            completedRef.current = true;
            useReaderStore.getState().clearDay(startDate, day);
        }
        catch { setError('閱讀紀錄暫時無法儲存，請稍後再試。'); }
        finally { setCompleting(false); }
    }

    return (
        <div ref={readerRef} className="pwa-reader" style={{ ...readerColors(theme), '--reader-font': `${easyRead ? Math.max(24, READING_FONTS[font]) : READING_FONTS[font]}px` } as CSSProperties}>
            <style>{CSS}</style>
            <header className="pwa-reader__header">
                <button type="button" className="pwa-reader__back" onClick={() => { pauseListening(); onBack(); }} aria-label="返回閱讀日曆"><AppIcon name="chevron-left" color={theme.TEXT} size={23} /></button>
                <div className="pwa-reader__heading"><h1 aria-label={`${isToday ? '今日閱讀' : '補讀'}，第 ${day} 天`}>第 {day} 天</h1></div>
                <button type="button" className="pwa-reader__font-toggle" aria-label="調整經文字級" aria-expanded={showSettings} aria-controls="reader-font-settings" onClick={() => setShowSettings(value => !value)}>字級</button>
            </header>
            {showSettings && <div id="reader-font-settings" className="pwa-reader__settings"><ReadingFontControl /></div>}
            <div className="pwa-reader__progress" role="progressbar" aria-label="今日閱讀進度" aria-valuemin={1} aria-valuemax={cards.length || 1} aria-valuenow={index + 1}>
                {Array.from({ length: Math.min(cards.length, 24) }, (_, page) => <span key={page} className="pwa-reader__step" data-read={page < Math.ceil((index + 1) / cards.length * Math.min(cards.length, 24))} />)}
            </div>
            <ListeningControls startDate={startDate} day={day} verses={speechVerses} anchor={locationRef.current} />
            <div className="pwa-reader__body">
                {loading ? <div className="pwa-reader__notice" role="status"><p>正在準備今天的經文…</p>{[90, 100, 78, 96, 66].map((width, line) => <div key={line} className="pwa-reader__skeleton" style={{ width: `${width}%` }} />)}</div> : error ? <div className="pwa-reader__notice" role="alert"><p>{error}</p><button className="pwa-reader__retry" onClick={() => setAttempt(a => a + 1)}>重新載入經文</button></div> : null}
                <div ref={pagerRef} className="pwa-reader__pager" role="region" aria-label="經文閱讀" aria-roledescription="可左右滑動的經文" tabIndex={0} onKeyDown={onKeyDown} aria-busy={loading} style={{ visibility: loading || error ? 'hidden' : 'visible' }}>
                    {cards.map((card, page) => <section key={`${card.chapterIdx}-${card.chunkIdx}`} className="pwa-reader__page" role="group" aria-label={`第 ${page + 1} 頁，共 ${cards.length} 頁`} aria-hidden={page !== index} inert={page !== index} style={{ overflowY: overflowFallback ? 'auto' : 'hidden' }}>
                        <ReadingPage card={card} speakingVerse={speaking ? `${speaking.book}:${speaking.chapter}:${speaking.verseNum}` : null} />
                    </section>)}
                </div>
            </div>
                <footer className="pwa-reader__footer">
                    <div className="pwa-reader__nav">
                        <button type="button" onClick={() => navigate(-1)} disabled={index === 0 || loading || !!error} aria-label="上一頁"><AppIcon name="chevron-left" color={theme.TEXT} size={16} />上一頁</button>
                        <output aria-live="polite" aria-atomic="true">{loading || !cards.length ? '準備中' : `${index + 1} / ${cards.length} 頁`}</output>
                        {index === cards.length - 1 ? <button type="button" className="pwa-reader__finish" onClick={complete} disabled={completing || !!error} aria-label="完成這一天的閱讀">{completing ? '儲存中…' : '完成讀經'}</button> : <button type="button" onClick={() => navigate(1)} disabled={loading || !cards.length || !!error} aria-label="下一頁">下一頁<AppIcon name="chevron-right" color={theme.TEXT} size={16} /></button>}
                    </div>
                    <div className="pwa-reader__hint"><ReadingStatus compact day={day} /></div>
                </footer>
        </div>
    );
}
