import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { persist, createJSONStorage } from 'zustand/middleware';

export type ThemeType = 'red' | 'blue' | 'earth' | 'morandi' | 'dark';

export interface ThemeColors {
    GRAD: [string, string, string, string];
    GRAD_LOC: [number, number, number, number];
    GRAD_START: { x: number; y: number };
    GRAD_END: { x: number; y: number };
    ACC: string;
    ACCM: string;
    ACCL: string;
    CARD: string;
    TEXT: string;
    SUB: string;
    MUTED: string;
    SHD: string;
    BG: string; // Add a general background color too for some components
}

export const THEMES: Record<ThemeType, ThemeColors> = {
    red: { // existing
        GRAD: ['#DC2449', '#F5908A', '#F0CC84', '#82CFC9'],
        GRAD_LOC: [0, 0.33, 0.66, 1],
        GRAD_START: { x: 0.9, y: 0.0 },
        GRAD_END: { x: 0.1, y: 1.0 },
        ACC: '#C21E3C', ACCM: '#E85C78', ACCL: '#FFE8EC',
        CARD: '#FFFFFF', TEXT: '#1A0A14', SUB: '#6A4860', MUTED: '#9A7A90', SHD: '#A05870', BG: '#FDF6F8'
    },
    blue: {
        GRAD: ['#2464DC', '#8AB5F5', '#84F0E6', '#82CFC9'],
        GRAD_LOC: [0, 0.33, 0.66, 1],
        GRAD_START: { x: 0.9, y: 0.0 },
        GRAD_END: { x: 0.1, y: 1.0 },
        ACC: '#1E52C2', ACCM: '#5C9CE8', ACCL: '#E8F1FF',
        CARD: '#FFFFFF', TEXT: '#0A101A', SUB: '#48556A', MUTED: '#7A869A', SHD: '#5873A0', BG: '#F2F7FF'
    },
    earth: {
        GRAD: ['#8C6239', '#Cea072', '#EED4B6', '#F5E6D3'],
        GRAD_LOC: [0, 0.33, 0.66, 1],
        GRAD_START: { x: 0.9, y: 0.0 },
        GRAD_END: { x: 0.1, y: 1.0 },
        ACC: '#7A5430', ACCM: '#B5875E', ACCL: '#F5EBE1',
        CARD: '#FFFFFF', TEXT: '#2E2218', SUB: '#5C4A3D', MUTED: '#8A7A6B', SHD: '#8C7662', BG: '#FDFBF9'
    },
    morandi: {
        GRAD: ['#B8A29A', '#D4C9C3', '#E3DBD6', '#F0ECE9'],
        GRAD_LOC: [0, 0.33, 0.66, 1],
        GRAD_START: { x: 0.9, y: 0.0 },
        GRAD_END: { x: 0.1, y: 1.0 },
        ACC: '#9C7A6D', ACCM: '#C4A89C', ACCL: '#F2E8E4',
        CARD: '#FFFFFF', TEXT: '#4A403C', SUB: '#786963', MUTED: '#A3958F', SHD: '#94837C', BG: '#FAF7F5'
    },
    dark: { // pure dark theme
        GRAD: ['#121212', '#1E1E1E', '#2A2A2A', '#333333'],
        GRAD_LOC: [0, 0.33, 0.66, 1],
        GRAD_START: { x: 0.9, y: 0.0 },
        GRAD_END: { x: 0.1, y: 1.0 },
        ACC: '#FF7A94',
        ACCM: '#FF8A9F', ACCL: '#3A1E24',
        CARD: '#1C1C1E', TEXT: '#F0F0F0', SUB: '#A0A0A0', MUTED: '#737373', SHD: '#0A0A0A', BG: '#000000'
    }
};

interface ThemeState {
    themeType: ThemeType;
    setTheme: (type: ThemeType) => void;
}

export const useThemeStore = create<ThemeState>()(
    persist(
        (set) => ({
            themeType: 'red',
            setTheme: (type: ThemeType) => set({ themeType: type }),
        }),
        {
            name: 'bible-theme-storage',
            storage: createJSONStorage(() => AsyncStorage),
        }
    )
);

export function useTheme() {
    return THEMES[useThemeStore(s => s.themeType)];
}
