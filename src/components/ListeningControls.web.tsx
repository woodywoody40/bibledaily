import { useEffect } from 'react';
import { useListeningStore } from '../store/useListeningStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { startListening, pauseListening } from '../services/listening.web';
import type { SpeechVerse } from '../utils/speechPlayback';
import type { ReadingAnchor } from '../utils/readingPosition';
import AppIcon from './AppIcon';

export default function ListeningControls({ startDate, day, verses, anchor }: { startDate: string; day: number; verses: SpeechVerse[]; anchor?: ReadingAnchor }) {
    const state = useListeningStore();
    const easy = useSettingsStore(s => s.easyRead);
    const active = state.session === `${startDate}:${day}`;
    const playing = active && state.status === 'playing';
    const ended = active && state.status === 'ended';
    const saved = state.positions[`${startDate}:${day}`];
    useEffect(() => {
        const hide = () => { if (document.visibilityState === 'hidden') pauseListening(); };
        document.addEventListener('visibilitychange', hide);
        window.addEventListener('pagehide', pauseListening);
        return () => { if (useListeningStore.getState().session === `${startDate}:${day}`) pauseListening(); document.removeEventListener('visibilitychange', hide); window.removeEventListener('pagehide', pauseListening); };
    }, [startDate, day]);
    return <div className="pwa-reader__listening" style={{ fontSize: easy ? 18 : 15 }}>
        <div className="pwa-reader__listen-row">
            <button type="button" className="pwa-reader__listen-button" disabled={!verses.length} onClick={() => playing ? pauseListening() : startListening(startDate, day, verses, ended ? { ...verses[0], offset: 0 } : active && state.anchor ? state.anchor : anchor)}>
                <AppIcon name={playing ? 'pause' : 'volume'} size={21} color="currentColor" />{playing ? '暫停聽經' : ended ? '再聽一次' : (active && state.status !== 'idle') || (saved && !state.finished[`${startDate}:${day}`]) ? '接續聽經' : '開始聽經'}
            </button>
            <button type="button" className="pwa-reader__speed" aria-label={state.rate === 1 ? '改為慢速朗讀' : '改為標準速度朗讀'} onClick={() => { pauseListening(); state.setRate(state.rate === 1 ? .8 : 1); }}>{state.rate === 1 ? '標準速度' : '慢速 0.8×'}</button>
        </div>
        <p className="pwa-reader__listen-status" role="status">{active && state.error ? state.error : ended ? '今天的經文聽完了，可按下方「完成讀經」。' : active && state.anchor ? `${state.anchor.book} ${state.anchor.chapter} 章 ${state.anchor.verseNum.split(':').pop()} 節${playing ? ' · 正在朗讀' : ' · 已保存聆聽位置'}` : saved && !state.finished[`${startDate}:${day}`] ? `${saved.book} ${saved.chapter} 章 ${saved.verseNum.split(':').pop()} 節 · 已保存聆聽位置` : '使用手機中文語音；切到背景會暫停並保存位置。'}</p>
    </div>;
}
