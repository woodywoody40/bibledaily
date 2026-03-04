import { Tabs } from 'expo-router';
import { View, StyleSheet, Platform } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { useTheme, type ThemeColors } from '../../src/store/useThemeStore';

// ── Icons ─────────────────────────────────────────────────────────────────────

function HomeIcon({ color, filled }: { color: string; filled?: boolean }) {
    return (
        <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
            <Path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9.5z"
                fill={filled ? color : 'none'} stroke={color}
                strokeWidth={filled ? 0 : 1.7} strokeLinejoin="round" />
            <Path d="M9 21V13h6v8"
                stroke={filled ? '#fff' : color} strokeWidth={1.7}
                strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}

function BookIcon({ color, filled }: { color: string; filled?: boolean }) {
    return (
        <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
            <Path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"
                stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
            <Path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"
                fill={filled ? color : 'none'}
                stroke={filled ? 'none' : color} strokeWidth={1.7} strokeLinejoin="round" />
            <Path d="M12 7v6M9 10h6"
                stroke={filled ? '#fff' : color} strokeWidth={1.7} strokeLinecap="round" />
        </Svg>
    );
}

function UsersIcon({ color, filled }: { color: string; filled?: boolean }) {
    return (
        <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
            <Path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"
                stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx="9" cy="7" r="4"
                fill={filled ? color : 'none'}
                stroke={filled ? 'none' : color} strokeWidth={1.7} />
            <Path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"
                stroke={color} strokeWidth={1.7} strokeLinecap="round" />
        </Svg>
    );
}

function SearchIcon({ color, filled }: { color: string; filled?: boolean }) {
    return (
        <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
            {filled ? (
                <>
                    <Circle cx="11" cy="11" r="7.5" fill={color} />
                    <Path d="M11 8v6M8 11h6" stroke="#fff" strokeWidth={1.9} strokeLinecap="round" />
                    <Path d="M17 17l3.5 3.5" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
                </>
            ) : (
                <>
                    <Circle cx="11" cy="11" r="7.5" stroke={color} strokeWidth={1.7} />
                    <Path d="M11 8v6M8 11h6" stroke={color} strokeWidth={1.7} strokeLinecap="round" />
                    <Path d="M17 17l3.5 3.5" stroke={color} strokeWidth={2} strokeLinecap="round" />
                </>
            )}
        </Svg>
    );
}

function UserIcon({ color, filled }: { color: string; filled?: boolean }) {
    return (
        <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
            <Path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"
                stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx="12" cy="7" r="4"
                fill={filled ? color : 'none'}
                stroke={filled ? 'none' : color} strokeWidth={1.7} />
        </Svg>
    );
}

// ── Tab Icon Wrapper ──────────────────────────────────────────────────────────

function TabIcon({
    Icon,
    focused,
    theme,
    styles,
}: {
    Icon: React.ComponentType<{ color: string; filled?: boolean }>;
    focused: boolean;
    theme: ThemeColors;
    styles: any;
}) {
    const active = theme.ACC;
    const inactive = theme.MUTED;
    return (
        <View style={[styles.iconWrap, focused && styles.iconFocused]}>
            <Icon color={focused ? active : inactive} filled={focused} />
        </View>
    );
}

// ── Layout ────────────────────────────────────────────────────────────────────

export default function TabLayout() {
    const theme = useTheme();
    const styles = createStyles(theme);

    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarShowLabel: false,
                tabBarStyle: styles.tabBar,
            }}
        >
            <Tabs.Screen
                name="index"
                options={{ tabBarIcon: ({ focused }) => <TabIcon Icon={HomeIcon} focused={focused} theme={theme} styles={styles} /> }}
            />
            <Tabs.Screen
                name="read"
                options={{ tabBarIcon: ({ focused }) => <TabIcon Icon={BookIcon} focused={focused} theme={theme} styles={styles} /> }}
            />
            <Tabs.Screen
                name="team"
                options={{ tabBarIcon: ({ focused }) => <TabIcon Icon={UsersIcon} focused={focused} theme={theme} styles={styles} /> }}
            />
            <Tabs.Screen
                name="bible"
                options={{ tabBarIcon: ({ focused }) => <TabIcon Icon={SearchIcon} focused={focused} theme={theme} styles={styles} /> }}
            />
            <Tabs.Screen
                name="profile"
                options={{ tabBarIcon: ({ focused }) => <TabIcon Icon={UserIcon} focused={focused} theme={theme} styles={styles} /> }}
            />
        </Tabs>
    );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const createStyles = (t: ThemeColors) => StyleSheet.create({
    tabBar: {
        backgroundColor: t.CARD,
        borderTopWidth: 0,
        height: Platform.OS === 'ios' ? 84 : 68,
        paddingBottom: Platform.OS === 'ios' ? 28 : 12,
        paddingTop: 10,
        shadowColor: t.SHD,
        shadowOffset: { width: 0, height: -3 },
        shadowOpacity: 0.10,
        shadowRadius: 12,
        elevation: 20,
    },
    iconWrap: {
        width: 50, height: 44, borderRadius: 14,
        alignItems: 'center', justifyContent: 'center',
    },
    iconFocused: { backgroundColor: t.ACCL },
});
