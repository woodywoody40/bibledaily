import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { deviceStorage } from '../utils/deviceStorage';
import { validBookmarks, isReadingAnchor, isReadingFont, type ReadingFont, type ReadingAnchor, type ReadingBookmark } from '../utils/readingPosition';

interface ReaderState {
    font: ReadingFont;
    bookmarks: Record<string, ReadingBookmark>;
    setFont: (font: ReadingFont) => void;
    savePosition: (startDate: string, day: number, anchor: ReadingAnchor) => void;
    clearDay: (startDate: string, day: number) => void;
    clearPositions: () => void;
}

export const useReaderStore = create<ReaderState>()(persist((set) => ({
    font: 'standard', bookmarks: {},
    setFont: font => { if (isReadingFont(font)) set({ font }); },
    savePosition: (startDate, day, anchor) => {
        if (!isReadingAnchor(anchor) || !Number.isInteger(day) || day < 1 || day > 365) return;
        set(state => ({ bookmarks: validBookmarks({ ...state.bookmarks, [`${startDate}:${day}`]: { startDate, day, anchor, updatedAt: Date.now() } }) }));
    },
    clearDay: (startDate, day) => set(state => {
        const bookmarks = { ...state.bookmarks }; delete bookmarks[`${startDate}:${day}`]; return { bookmarks };
    }),
    clearPositions: () => set({ bookmarks: {} }),
}), {
    name: 'reader-storage', storage: createJSONStorage(() => deviceStorage),
    partialize: ({ font, bookmarks }) => ({ font, bookmarks }),
    merge: (persisted, current) => {
        const saved = persisted as Partial<ReaderState> | undefined;
        return { ...current, font: isReadingFont(saved?.font) ? saved.font : 'standard', bookmarks: validBookmarks(saved?.bookmarks) };
    },
}));
