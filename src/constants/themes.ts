export type ThemeType = 'gray' | 'mono' | 'dark';
export interface ThemeColors {
    GRAD: [string, string, string]; GRAD_LOC: [number, number, number];
    GRAD_START: { x: number; y: number }; GRAD_END: { x: number; y: number };
    ACC: string; ACCM: string; ACCL: string; ON_ACC: string;
    CARD: string; BG: string; CANVAS: string; TEXT: string; SUB: string; MUTED: string;
    BORDER: string; SHD: string; DANGER: string; DANGER_BG: string; SCHEME: 'light' | 'dark';
}
function palette(colors: Omit<ThemeColors, 'GRAD' | 'GRAD_LOC' | 'GRAD_START' | 'GRAD_END'>): ThemeColors {
    return { ...colors, GRAD: [colors.BG, colors.BG, colors.BG], GRAD_LOC: [0, .5, 1], GRAD_START: { x: 0, y: 0 }, GRAD_END: { x: 0, y: 1 } };
}
export const THEMES: Record<ThemeType, ThemeColors> = {
    gray: palette({
        BG: '#FAF7F2', CARD: '#FFFFFF', CANVAS: '#F0EBE2', SCHEME: 'light',
        ACC: '#526B5B', ACCM: '#7B8A75', ACCL: '#EDF1E9', ON_ACC: '#FFFFFF',
        TEXT: '#3D3A34', SUB: '#625F56', MUTED: '#6D6B60', BORDER: '#E3DDD2', SHD: '#333C32', DANGER: '#A34435', DANGER_BG: '#FFF0E9',
    }),
    mono: palette({
        BG: '#FFFFFF', CARD: '#F8F8F8', CANVAS: '#F1F1F1', SCHEME: 'light',
        ACC: '#171717', ACCM: '#777777', ACCL: '#F0F0F0', ON_ACC: '#FFFFFF',
        TEXT: '#121212', SUB: '#4A4A4A', MUTED: '#666666', BORDER: '#E0E0E0', SHD: '#000000', DANGER: '#A62626', DANGER_BG: '#FFF0F0',
    }),
    dark: palette({
        BG: '#202420', CARD: '#292E29', CANVAS: '#171B17', SCHEME: 'dark',
        ACC: '#CED8CC', ACCM: '#99A492', ACCL: '#333B34', ON_ACC: '#202720',
        TEXT: '#F3F2EA', SUB: '#CCD0C6', MUTED: '#ADB5A9', BORDER: '#414940', SHD: '#111710', DANGER: '#F2AAA0', DANGER_BG: '#3C2924',
    }),
};
export const THEME_OPTIONS: { id: ThemeType; label: string }[] = [
    { id: 'gray', label: '暖白' }, { id: 'mono', label: '黑白' }, { id: 'dark', label: '深色' },
];
/** Preserve existing stored choices; the gray key now carries the soft warm default. */
export function normalizeTheme(value: unknown): ThemeType {
    return value === 'dark' || value === 'mono' || value === 'gray' ? value : 'gray';
}
