import { useMemo } from 'react';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../store/useThemeStore';
import { useSettingsStore } from '../store/useSettingsStore';

// When tabs are visible, only the bar owns the bottom safe area.
export const TAB_CONTENT_EDGES = ['top', 'left', 'right'] as const;

/** Every route restores the same complete bar, rather than navigator defaults. */
export function useThemedTabBarStyle() {
    const theme = useTheme();
    const easyRead = useSettingsStore(s => s.easyRead);
    const insets = useSafeAreaInsets();
    const bottom = Platform.OS === 'ios' ? Math.max(24, insets.bottom) : insets.bottom;
    return useMemo(() => ({
        backgroundColor: theme.BG, borderTopWidth: 1, borderTopColor: theme.BORDER,
        height: (easyRead ? 80 : 64) + bottom, paddingBottom: bottom, paddingTop: 6,
        shadowColor: theme.SHD, shadowOffset: { width: 0, height: -6 }, shadowOpacity: 0, shadowRadius: 0, elevation: 0,
    }), [theme, bottom, easyRead]);
}
