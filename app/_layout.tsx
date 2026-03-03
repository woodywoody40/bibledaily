import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { useBibleStore } from '../src/store/useBibleStore';
import { useAuthStore } from '../src/services/auth';

export default function RootLayout() {
    const syncCurrentDay = useBibleStore(s => s.syncCurrentDay);
    const pullData = useBibleStore(s => s.pullData);
    const restoreSession = useAuthStore(s => s.restoreSession);

    useEffect(() => {
        (async () => {
            await restoreSession();
            await pullData();
            syncCurrentDay();

            setTimeout(async () => {
                try {
                    const { requestNotificationPermission } = await import('../src/utils/notifications');
                    await requestNotificationPermission();
                } catch (_) { }
            }, 1000);
        })();
    }, []);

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
});
