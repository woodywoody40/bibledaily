import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { deviceStorage } from '../utils/deviceStorage';
import { THEMES, normalizeTheme, type ThemeType } from '../constants/themes';
export { THEMES, THEME_OPTIONS, type ThemeType, type ThemeColors } from '../constants/themes';

interface ThemeState { themeType: ThemeType; setTheme: (type: ThemeType) => void }
export const useThemeStore = create<ThemeState>()(persist((set) => ({
    themeType: 'gray', setTheme: type => set({ themeType: normalizeTheme(type) }),
}), {
    name: 'bible-theme-storage', version: 1,
    storage: createJSONStorage(() => deviceStorage),
    partialize: ({ themeType }) => ({ themeType }),
    migrate: persisted => ({ themeType: normalizeTheme((persisted as Partial<ThemeState> | undefined)?.themeType) }),
    merge: (persisted, current) => ({ ...current, themeType: normalizeTheme((persisted as Partial<ThemeState> | undefined)?.themeType) }),
}));
export function useTheme() { return THEMES[useThemeStore(s => s.themeType)]; }
