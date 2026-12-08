import { SpeechPlayback, speechPieces, type SpeechVerse, type UtteranceLike } from '../utils/speechPlayback';
import { useListeningStore } from '../store/useListeningStore';
import { useReaderStore } from '../store/useReaderStore';
import type { ReadingAnchor } from '../utils/readingPosition';
let playback: SpeechPlayback | null = null;
export const speechAvailable = () => typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
export function pauseListening() { playback?.pause(); }
export function stopListening() { playback?.stop(); useListeningStore.setState({ status: 'idle', error: '' }); }
export function startListening(startDate: string, day: number, verses: SpeechVerse[], from?: ReadingAnchor | null) {
    const session = `${startDate}:${day}`;
    playback?.stop();
    if (!speechAvailable()) { useListeningStore.setState({ session, status: 'error', error: '此瀏覽器尚不支援朗讀，請用 Safari 或 Chrome 開啟。' }); return; }
    const state = useListeningStore.getState();
    const voices = speechSynthesis.getVoices();
    const voice = voices.find(v => /^zh[-_]TW$/i.test(v.lang) && v.localService) ?? voices.find(v => /^zh[-_](CN|SG)$/i.test(v.lang) && v.localService) ?? voices.find(v => /^zh[-_]TW$/i.test(v.lang)) ?? voices.find(v => /^zh([-_]|$)/i.test(v.lang));
    if (voices.length && !voice) { useListeningStore.setState({ session, status: 'error', error: '手機沒有中文語音，請在系統的語音設定加入中文後再試。' }); return; }
    if (!playback) playback = new SpeechPlayback({ speak: utterance => speechSynthesis.speak(utterance as unknown as SpeechSynthesisUtterance), cancel: () => speechSynthesis.cancel() }, text => new SpeechSynthesisUtterance(text) as unknown as UtteranceLike);
    const first = verses[0] ? { book: verses[0].book, chapter: verses[0].chapter, verseNum: verses[0].verseNum, offset: 0 } : undefined;
    const anchor = from ?? (state.finished[session] ? first : state.positions[session] ?? useReaderStore.getState().bookmarks[session]?.anchor);
    useListeningStore.setState({ session, error: '', finished: { ...state.finished, [session]: false } });
    playback.start(speechPieces(verses, anchor), state.rate, voice ?? null, update => {
        useListeningStore.setState({ session, status: update.status, anchor: update.anchor ?? null, error: update.error ?? '' });
        if (update.status === 'ended') useListeningStore.setState(s => ({ finished: { ...s.finished, [session]: true } }));
        if (update.anchor) {
            useListeningStore.getState().save(session, update.anchor);
            useReaderStore.getState().savePosition(startDate, day, update.anchor);
        }
    });
}
