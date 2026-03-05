import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, ActivityIndicator } from 'react-native';
import { useBibleStore } from '../src/store/useBibleStore';
import { useAuthStore } from '../src/services/auth';
import { useThemeStore, THEMES } from '../src/store/useThemeStore';
import { hasSeenOnboarding } from './onboarding';

export default function RootLayout() {
    const [isReady, setIsReady] = useState(false);
    const [showOnboarding, setShowOnboarding] = useState(false);
    const syncCurrentDay = useBibleStore(s => s.syncCurrentDay);
    const pullData = useBibleStore(s => s.pullData);
    const restoreSession = useAuthStore(s => s.restoreSession);
    const themeType = useThemeStore(s => s.themeType);
    const bgColor = THEMES[themeType]?.BG ?? '#FDF6F8';

    useEffect(() => {
        (async () => {
            // 1. 還原 session (with timeout so bad network doesn't stall app)
            await Promise.race([
                restoreSession(),
                new Promise(resolve => setTimeout(resolve, 5000)), // 5s timeout
            ]);

            // 2. 拉進度
            await pullData();

            // 3. 同步日期
            syncCurrentDay();

            // 4. 檢查是否需要顯示 Onboarding
            const seen = await hasSeenOnboarding();
            setShowOnboarding(!seen);

            setIsReady(true);

            // 5. 背景註冊通知（延遲 1 秒避免影響啟動速度）
            setTimeout(async () => {
                try {
                    const { registerForPushNotificationsAsync } = await import('../src/utils/notifications');
                    await registerForPushNotificationsAsync();

                    // Schedule reminder if enabled
                    const { useSettingsStore } = await import('../src/store/useSettingsStore');
                    const settings = useSettingsStore.getState();
                    if (settings.remindersEnabled) {
                        const { scheduleDailyReminder } = await import('../src/utils/notifications');
                        await scheduleDailyReminder(settings.remindHour, settings.remindMinute);
                    }
                } catch (_) { }
            }, 1000);
        })();
    }, []);

    // 啟動時顯示 loading，背景色跟隨主題
    if (!isReady) {
        return (
            <View style={[styles.loading, { backgroundColor: bgColor }]}>
                <ActivityIndicator size="large" color={THEMES[themeType]?.ACC ?? '#C21E3C'} />
            </View>
        );
    }

    return (
        <View style={styles.root}>
            <StatusBar style="auto" />
            <Stack screenOptions={{ headerShown: false }}>
                {showOnboarding ? (
                    <Stack.Screen name="onboarding" options={{ headerShown: false, animation: 'fade' }} />
                ) : (
                    <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                )}
                <Stack.Screen name="onboarding" options={{ headerShown: false, animation: 'fade' }} />
            </Stack>
        </View>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1 },
    loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
