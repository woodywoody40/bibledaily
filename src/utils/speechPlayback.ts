import type { ReadingAnchor } from './readingPosition';

export interface SpeechVerse { book: string; chapter: number; verseNum: string; text: string }
export interface SpeechPiece { text: string; anchor: ReadingAnchor; prefix?: string }
/** Short utterances avoid mobile engines stalling on a whole chapter. No scripture is dropped. */
export function speechPieces(verses: SpeechVerse[], anchor?: ReadingAnchor | null): SpeechPiece[] {
    const result: SpeechPiece[] = [];
    let spokenChapter = '';
    let reached = !anchor || !verses.some(v => v.book === anchor.book && v.chapter === anchor.chapter && v.verseNum === anchor.verseNum);
    for (const verse of verses) {
        if (!reached && verse.book === anchor!.book && verse.chapter === anchor!.chapter && verse.verseNum === anchor!.verseNum) reached = true;
        if (!reached) continue;
        const characters = Array.from(verse.text);
        let offset = anchor && verse.book === anchor.book && verse.chapter === anchor.chapter && verse.verseNum === anchor.verseNum ? Math.min(anchor.offset, characters.length) : 0;
        while (offset < characters.length) {
            const chapter = `${verse.book}:${verse.chapter}`;
            const prefix = spokenChapter !== chapter ? `${verse.book}，第 ${verse.chapter} 章。` : '';
            const budget = Math.max(20, 45 - Array.from(prefix).length);
            let end = Math.min(offset + budget, characters.length);
            if (end < characters.length) {
                const punctuation = characters.slice(offset, end).map((c, i) => /[，。；！？：、]/.test(c) ? offset + i + 1 : -1).filter(i => i >= offset + 12).pop();
                if (punctuation) end = punctuation;
            }
            result.push({ text: characters.slice(offset, end).join(''), prefix, anchor: { book: verse.book, chapter: verse.chapter, verseNum: verse.verseNum, offset } });
            spokenChapter = chapter;
            offset = end;
        }
    }
    return result;
}
export type SpeechState = 'idle' | 'playing' | 'paused' | 'ended' | 'error';
export interface SpeechUpdate { status: SpeechState; anchor?: ReadingAnchor; error?: string }
export interface UtteranceLike {
    text: string; lang: string; rate: number; voice: unknown;
    onstart: (() => void) | null;
    onend: (() => void) | null;
    onerror: ((event: { error: string }) => void) | null;
    onboundary: ((event: { charIndex: number }) => void) | null;
}
export interface SpeechEngine { speak: (utterance: UtteranceLike) => void; cancel: () => void }

/** Cancellation tokens protect a new session from late iOS/Android engine callbacks. */
export class SpeechPlayback {
    private pieces: SpeechPiece[] = [];
    private position = 0;
    private generation = 0;
    private boundary = 0;
    private started = false;
    private startTimer: ReturnType<typeof setTimeout> | undefined;
    private endTimer: ReturnType<typeof setTimeout> | undefined;
    private active: UtteranceLike | null = null;
    private rate = 1;
    private voice: unknown;
    private listener: (update: SpeechUpdate) => void = () => {};
    private engine: SpeechEngine;
    private utterance: (text: string) => UtteranceLike;
    constructor(engine: SpeechEngine, utterance: (text: string) => UtteranceLike) { this.engine = engine; this.utterance = utterance; }
    start(pieces: SpeechPiece[], rate: number, voice: unknown, listener: (update: SpeechUpdate) => void) {
        this.stop(); this.pieces = pieces; this.position = 0; this.boundary = 0;
        this.rate = rate; this.voice = voice; this.listener = listener;
        if (!pieces.length) { listener({ status: 'ended' }); return; }
        this.speak();
    }
    private clearTimers() { clearTimeout(this.startTimer); clearTimeout(this.endTimer); }
    private speak() {
        const piece = this.pieces[this.position];
        if (!piece) { this.listener({ status: 'ended' }); return; }
        const generation = ++this.generation;
        this.started = false;
        const startOffset = this.boundary;
        const text = Array.from(piece.text).slice(startOffset).join('');
        const prefix = startOffset === 0 ? piece.prefix ?? '' : '';
        const speech = this.utterance(prefix + text);
        this.active = speech; speech.lang = 'zh-TW'; speech.rate = this.rate; speech.voice = this.voice;
        const anchor = () => ({ ...piece.anchor, offset: piece.anchor.offset + this.boundary });
        const failure = (message: string) => {
            if (generation !== this.generation) return;
            ++this.generation; this.clearTimers(); this.engine.cancel(); this.active = null;
            this.listener({ status: 'error', anchor: anchor(), error: message });
        };
        speech.onstart = () => {
            if (generation !== this.generation) return;
            this.started = true; clearTimeout(this.startTimer);
            this.listener({ status: 'playing', anchor: anchor() });
        };
        speech.onboundary = event => {
            if (generation !== this.generation) return;
            this.boundary = startOffset + Array.from(text.slice(0, Math.max(0, event.charIndex - prefix.length))).length;
            this.listener({ status: 'playing', anchor: anchor() });
        };
        speech.onend = () => {
            if (generation !== this.generation) return;
            this.clearTimers(); this.active = null; this.position++; this.boundary = 0; this.speak();
        };
        speech.onerror = event => failure(event.error === 'language-unavailable' || event.error === 'voice-unavailable' ? '手機尚未準備好中文語音，請在系統設定下載中文語音後重試。' : '朗讀暫時中斷，點一下接續聽經即可重試。');
        this.listener({ status: 'playing', anchor: anchor() });
        this.startTimer = setTimeout(() => { if (!this.started) failure('中文語音沒有啟動，請確認手機音量與中文語音設定，再點一下重試。'); }, 8000);
        this.endTimer = setTimeout(() => failure('朗讀已暫停，點一下接續聽經即可繼續。'), Math.max(30_000, text.length * 1200 / this.rate));
        try { this.engine.speak(speech); } catch { failure('這台手機目前無法啟動朗讀，請稍後重試。'); }
    }
    pause() {
        ++this.generation; this.clearTimers(); this.engine.cancel(); this.active = null;
        const piece = this.pieces[this.position];
        if (piece) this.listener({ status: 'paused', anchor: { ...piece.anchor, offset: piece.anchor.offset + this.boundary } });
    }
    stop() { ++this.generation; this.clearTimers(); this.engine.cancel(); this.active = null; this.pieces = []; this.position = 0; this.boundary = 0; }
}
