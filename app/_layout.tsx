import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, ActivityIndicator } from 'react-native';
import { useBibleStore } from '../src/store/useBibleStore';
import { useAuthStore } from '../src/services/auth';

export default function RootLayout() {
    const [isReady, setIsReady] = useState(false);
    const syncCurrentDay = useBibleStore(s => s.syncCurrentDay);
    const pullData = useBibleStore(s => s.pullData);
    const restoreSession = useAuthStore(s => s.restoreSession);

    useEffect(() => {
        (async () => {
            // 1. 還原 session
            await restoreSession();

            // 2. 拉進度
            await pullData();

            // 3. 同步日期
            syncCurrentDay();

            setIsReady(true);

            // 4. 背景註冊通知
            setTimeout(async () => {
                try {
                    const { registerForPushNotificationsAsync } = await import('../src/utils/notifications');
                    await registerForPushNotificationsAsync();
                } catch (_) { }
            }, 1000);
        })();
    }, []);

    // 啟動時顯示 loading，避免閃爍
    if (!isReady) {
        return (
            <View style={styles.loading}>
                <ActivityIndicator size="large" color="#C21E3C" />
            </View>
        );
    }

    return (
        <View style={styles.root}>
            <StatusBar style="auto" />
            <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            </Stack>
        </View>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1 },
    loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FDF6F8' },
});
