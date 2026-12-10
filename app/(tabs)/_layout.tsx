import { Tabs } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';
import { useThemedTabBarStyle } from '../../src/utils/tabBar';
import { enableScreens } from 'react-native-screens';
import AppIcon, { type AppIconName } from '../../src/components/AppIcon';
import { useTheme, type ThemeColors } from '../../src/store/useThemeStore';
import { useSettingsStore } from '../../src/store/useSettingsStore';
import { READING_MAX_WIDTH } from '../../src/utils/responsiveLayout';

// SDK 57 web tabs need the web screen implementation to detach inactive routes.
if (Platform.OS === 'web') enableScreens(true);

function TabIcon({ name, focused, theme }: {
    name: AppIconName;
    focused: boolean;
    theme: ThemeColors;
}) {
    return (
        <View style={[
            styles.iconWrap,
        ]}>
            <AppIcon
                name={name}
                size={21}
                color={focused ? theme.ACC : theme.MUTED}
                strokeWidth={focused ? 2 : 1.6}
            />
        </View>
    );
}

export default function TabLayout() {
    const theme = useTheme();
    const easyRead = useSettingsStore(s => s.easyRead);
    const tabBarStyle = useThemedTabBarStyle();

    return (
        <Tabs
            screenOptions={({ route }) => ({
                sceneStyle: Platform.OS === 'web' && route.name !== 'index' ? styles.readingScene : undefined,
                headerShown: false,
                tabBarShowLabel: true,
                tabBarActiveTintColor: theme.ACC,
                tabBarInactiveTintColor: theme.MUTED,
                tabBarStyle,
                tabBarLabelStyle: {
                    fontSize: easyRead ? 18 : 11,
                    lineHeight: easyRead ? 26 : 15,
                    fontWeight: '500',
                    marginTop: -2,
                },
                tabBarItemStyle: { gap: 0 },
                tabBarPosition: 'bottom',
                tabBarLabelPosition: 'below-icon',
            })}
        >
            <Tabs.Screen
                name="index"
                options={{
                    title: '首頁',
                    tabBarAccessibilityLabel: '首頁',
                    tabBarIcon: ({ focused }) => <TabIcon name="home" focused={focused} theme={theme} />,
                }}
            />
            <Tabs.Screen
                name="read"
                options={{
                    title: '閱讀',
                    tabBarAccessibilityLabel: '每日閱讀',
                    tabBarIcon: ({ focused }) => <TabIcon name="book-open" focused={focused} theme={theme} />,
                }}
            />
            <Tabs.Screen
                name="team"
                options={{
                    title: '小隊',
                    tabBarAccessibilityLabel: '讀經小隊',
                    tabBarIcon: ({ focused }) => <TabIcon name="users" focused={focused} theme={theme} />,
                }}
            />
            <Tabs.Screen
                name="bible"
                options={{
                    title: '查經',
                    tabBarAccessibilityLabel: '查經',
                    tabBarIcon: ({ focused }) => <TabIcon name="search" focused={focused} theme={theme} />,
                }}
            />
            <Tabs.Screen
                name="profile"
                options={{
                    title: '設定',
                    tabBarAccessibilityLabel: '個人設定',
                    tabBarIcon: ({ focused }) => <TabIcon name="user" focused={focused} theme={theme} />,
                }}
            />
        </Tabs>
    );
}

const styles = StyleSheet.create({
    readingScene: { width: '100%', maxWidth: READING_MAX_WIDTH, alignSelf: 'center' },
    iconWrap: {
        width: 44,
        height: 31,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
