// Native Expo token compatibility. PWA reminders are managed by pushClient.web.ts
// and the Worker's durable scheduler; no in-page reminder timer is used.
export async function registerForPushNotificationsAsync(): Promise<string | null> { return null; }
export async function uploadPushToken(): Promise<void> {}
