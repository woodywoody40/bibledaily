/**
 * 通知工具函式 (Expo Go 相容版本)
 *
 * expo-notifications 在 Expo Go SDK 53+ 中已移除遠端推播支援。
 * 此檔案為空實作（stub），確保 APP 在 Expo Go 中能正常運行。
 * 若需要真正的通知功能，請使用 development build 並取消此 stub。
 */

export async function requestNotificationPermission(): Promise<boolean> {
    // Expo Go 不支援，回傳 false
    return false;
}

export async function scheduleTomorrowNotification(nextDay: number): Promise<void> {
    // Expo Go 不支援，靜默忽略
    console.log(`[Notifications] Would schedule notification for Day ${nextDay} (not available in Expo Go)`);
}
