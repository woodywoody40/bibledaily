import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import { registerPushToken } from '../services/api';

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

        // Get the Expo push token
        const projectId =
            Constants.expoConfig?.extra?.eas?.projectId ??
            Constants.easConfig?.projectId;

        const tokenData = await Notifications.getExpoPushTokenAsync(
            projectId ? { projectId } : undefined
        );
        const expoPushToken = tokenData.data;

        return expoPushToken;
    } catch (e) {
        console.warn('[Notifications] Failed to get push token:', e);
        return null;
    }
}

/**
 * Register push token with the backend so teammates can nudge this user.
 * Should be called on login and on each app restart (token can rotate).
 */
export async function uploadPushToken(): Promise<void> {
    if (isExpoGo) return;
    try {
        const token = await registerForPushNotificationsAsync();
        if (!token) return;
        await registerPushToken(token, Platform.OS);
        console.log('[Notifications] Push token registered:', token);
    } catch (e) {
        console.warn('[Notifications] Failed to upload push token:', e);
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
