import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { deviceStorage } from '../utils/deviceStorage';
import { isReadingAnchor, type ReadingAnchor } from '../utils/readingPosition';
import type { SpeechState } from '../utils/speechPlayback';

interface ListeningState {
    rate: number; positions: Record<string, ReadingAnchor>; finished: Record<string, boolean>; status: SpeechState;
    session: string | null; anchor: ReadingAnchor | null; error: string;
    setRate: (rate: number) => void;
    save: (session: string, anchor: ReadingAnchor) => void;
}
export const useListeningStore = create<ListeningState>()(persist(set => ({
    rate: 1, positions: {}, finished: {}, status: 'idle', session: null, anchor: null, error: '',
    setRate: rate => { if (rate === 1 || rate === .8) set({ rate }); },
    save: (session, anchor) => { if (isReadingAnchor(anchor)) set(s => ({ positions: Object.fromEntries([...Object.entries(s.positions).filter(([key]) => key !== session).slice(-364), [session, anchor]]) })); },
}), {
    name: 'listening-storage', storage: createJSONStorage(() => deviceStorage),
    partialize: ({ rate, positions, finished }) => ({ rate, positions, finished }),
    merge: (persisted, state) => {
        const p = persisted as Partial<ListeningState> | undefined;
        return { ...state, rate: p?.rate === .8 ? .8 : 1, finished: Object.fromEntries(Object.entries(p?.finished ?? {}).filter(([key, value]) => /^\d{4}-\d{2}-\d{2}:\d{1,3}$/.test(key) && value === true).slice(-365)), positions: Object.fromEntries(Object.entries(p?.positions ?? {}).filter(([key, value]) => /^\d{4}-\d{2}-\d{2}:\d{1,3}$/.test(key) && isReadingAnchor(value)).slice(-365)) };
    },
}));
