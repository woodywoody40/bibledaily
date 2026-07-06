import { Platform } from 'react-native';

// 在 Expo Go SDK 53 中，expo-notifications 的 remote push 會導致啟動時閃退（引入即報錯）。
// 如果要測試通知，請改用 Development Build (expo run:android / expo run:ios) 
// 並把以下方法換回 expo-notifications 原生實作。

export async function registerForPushNotificationsAsync() {
    console.log('[Dev] registerForPushNotificationsAsync called (Mocked for Expo Go)');
    return null;
}

export async function scheduleDailyReminder(hour: number, minute: number) {
    console.log(`[Dev] scheduleDailyReminder called mock: ${hour}:${minute}`);
}


export async function scheduleDailyReminder(hour: number, minute: number) {
    // Cancel all existing first
    await Notifications.cancelAllScheduledNotificationsAsync();

    await Notifications.scheduleNotificationAsync({
        content: {
            title: "📖 今日讀經提醒",
            body: "別忘了今天的讀經進度喔！點擊開始閱讀。",
            data: { url: '/(tabs)/read' },
        },
        trigger: {
            hour,
            minute,
            repeats: true,
        } as any,
    });
}
