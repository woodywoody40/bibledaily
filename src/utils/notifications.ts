import Constants, { ExecutionEnvironment } from 'expo-constants';

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/**
 * Notification utility - stub for Expo Go compatibility.
 * Real push notifications require a development build (not Expo Go).
 * Local scheduled notifications will be enabled in production APK automatically.
 */
export async function registerForPushNotificationsAsync(): Promise<string | null> {
    if (isExpoGo) {
        console.log('[Notifications] Skipping registration in Expo Go (not supported in SDK 53+)');
        return null;
    }

    try {
        const Notifications = await import('expo-notifications');
        const Device = await import('expo-device');
        const { Platform } = await import('react-native');

        if (!Device.default.isDevice) return null;

        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;
        if (existingStatus !== 'granted') {
            const { status } = await Notifications.requestPermissionsAsync();
            finalStatus = status;
        }
        if (finalStatus !== 'granted') return null;

        if (Platform.OS === 'android') {
            await Notifications.setNotificationChannelAsync('default', {
                name: 'default',
                importance: Notifications.AndroidImportance.MAX,
                vibrationPattern: [0, 250, 250, 250],
                lightColor: '#FF231F7C',
            });
        }

        return null;
    } catch (e) {
        return null;
    }
}

export async function scheduleDailyReminder(hour: number, minute: number): Promise<void> {
    if (isExpoGo) return;

    try {
        const Notifications = await import('expo-notifications');
        await Notifications.cancelAllScheduledNotificationsAsync();
        await Notifications.scheduleNotificationAsync({
            content: {
                title: '📖 今日讀經提醒',
                body: '別忘了今天的讀經進度喔！點擊開始閱讀。',
                data: { url: '/(tabs)/read' },
            },
            trigger: {
                hour,
                minute,
                repeats: true,
            } as any,
        });
    } catch (e) {
        // Silently fail
    }
}
