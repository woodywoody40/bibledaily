import { API_BASE } from './api';
import { useSettingsStore } from '../store/useSettingsStore';
import { useBibleStore } from '../store/useBibleStore';
import { usePushStore } from '../store/usePushStore';
import { isIosDevice } from '../utils/installGuide';
import { timedJsonFetch } from '../utils/timedFetch';

const TOKEN_KEY = 'bibledaily-push-device';
const STATE_CACHE = 'bibledaily-reminder-state';
let prepared: { registration: ServiceWorkerRegistration; key: Uint8Array<ArrayBuffer>; token: string } | null = null;
let preparation: Promise<void> | null = null;
let syncing: Promise<void> | null = null;
let dirty = false;
function fail(message: string, status: 'error' | 'pending' | 'blocked' = 'error') { usePushStore.setState({ status, message }); }
function base64(bytes: Uint8Array) { return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''); }
function decode(value: string) { return Uint8Array.from(atob(value.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0)); }
function dateToday() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
export function completedToday() { const s = useBibleStore.getState(); return s.completedDays.includes(s.currentDay) ? dateToday() : null; }
function preference() {
    const s = useSettingsStore.getState();
    return { hour: s.remindHour, minute: s.remindMinute, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Taipei', completedDate: completedToday() };
}
export async function cacheReminderState() {
    try {
        const cache = await caches.open(STATE_CACHE);
        await cache.put('/__reminder-state', new Response(JSON.stringify({ enabled: useSettingsStore.getState().remindersEnabled, completedDate: completedToday() }), { headers: { 'Content-Type': 'application/json' } }));
    } catch { /* Remote schedule still works when private browsing limits caches. */ }
}
async function request(path: string, method: string, body?: object) {
    if (!prepared) throw new Error('not_prepared');
    const { response, data } = await timedJsonFetch(`${API_BASE}/push${path}`, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${prepared.token}` }, ...(body ? { body: JSON.stringify(body) } : {}), cache: 'no-store' });
    if (!response.ok) throw new Error(data.error || 'request_failed');
    return data;
}
export async function preparePush() {
    if (prepared) return;
    if (preparation) return preparation;
    if (isIosDevice({ userAgent: navigator.userAgent, platform: navigator.platform, maxTouchPoints: navigator.maxTouchPoints }) && !matchMedia('(display-mode: standalone)').matches && !(navigator as Navigator & { standalone?: boolean }).standalone) {
        usePushStore.setState({ status: 'install', ready: false }); return;
    }
    if (!window.isSecureContext || !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
        usePushStore.setState({ status: 'unsupported', ready: false }); return;
    }
    preparation = (async () => {
        try {
            // Prepare before the tap: subscribe() must stay in the user's click handler on iOS.
            const { response, data: config } = await timedJsonFetch(`${API_BASE}/push/config`, { cache: 'no-store' });
            if (!response.ok) throw new Error('configuration_unavailable');
            const registration = await Promise.race([navigator.serviceWorker.ready, new Promise<never>((_, reject) => setTimeout(() => reject(new Error('worker_unavailable')), 12_000))]);
            let token = localStorage.getItem(TOKEN_KEY);
            if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) {
                token = base64(crypto.getRandomValues(new Uint8Array(32))); localStorage.setItem(TOKEN_KEY, token);
            }
            prepared = { registration, key: decode(config.publicKey), token };
            usePushStore.setState({ ready: true, status: Notification.permission === 'denied' ? 'blocked' : 'off', message: '' });
        } catch { fail(navigator.onLine ? '提醒服務暫時無法連線，請稍後重試。' : '目前離線，連線後就能設定提醒。', 'pending'); }
        finally { preparation = null; }
    })();
    return preparation;
}
/** Called directly from the user's tap, without awaiting a network request first. */
export async function enablePush() {
    if (!prepared) { await preparePush(); return; }
    if (Notification.permission === 'denied') { fail('通知權限已關閉，請在手機設定中允許每日讀經通知。', 'blocked'); return; }
    usePushStore.setState({ status: 'saving', message: '' });
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
        await Promise.race([
            prepared.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: prepared.key }),
            new Promise<never>((_, reject) => { timeout = setTimeout(() => reject(new Error('permission_timeout')), 25_000); }),
        ]);
        useSettingsStore.getState().setRemindersEnabled(true);
        await syncPush();
    } catch (error) {
        const name = (error as Error).name;
        fail((error as Error).message === 'permission_timeout' ? '尚未完成手機通知授權，請先允許通知，再點一次開啟。' : name === 'NotAllowedError' ? '尚未允許通知。你可以稍後從這裡重新開啟。' : '通知訂閱未完成，請確認連線後再試。', name === 'NotAllowedError' ? 'blocked' : 'error');
    } finally { clearTimeout(timeout); }
}
export async function syncPush() {
    dirty = true;
    await cacheReminderState();
    if (syncing) return syncing;
    syncing = (async () => {
        while (dirty) {
            dirty = false;
            if (!prepared) { await preparePush(); if (!prepared) return; }
            const enabled = useSettingsStore.getState().remindersEnabled;
            if (!navigator.onLine) { fail(enabled ? '提醒設定等待連線儲存；原有排程暫時保留。' : '正在等待連線關閉提醒。', 'pending'); return; }
            try {
                if (!enabled) {
                    const sub = await prepared.registration.pushManager.getSubscription();
                    if (sub || localStorage.getItem('bibledaily-push-linked') === 'true') await request('/subscription', 'DELETE');
                    if (sub) await sub.unsubscribe();
                    localStorage.removeItem('bibledaily-push-linked');
                    usePushStore.setState({ status: 'off', message: '', nextAt: null });
                } else {
                    if (Notification.permission !== 'granted') { fail('請點「開啟每日提醒」，重新確認手機通知權限。', 'blocked'); return; }
                    const sub = await prepared.registration.pushManager.getSubscription();
                    if (!sub) { fail('通知訂閱已失效，請重新開啟每日提醒。'); return; }
                    const settings = preference();
                    usePushStore.setState({ status: 'saving' });
                    const result = await request('/subscription', 'PUT', { ...settings, subscription: sub.toJSON() });
                    localStorage.setItem('bibledaily-push-linked', 'true');
                    usePushStore.setState({ status: 'on', nextAt: result.nextAt, message: '' });
                }
            } catch { fail(enabled ? '提醒設定尚未儲存，請連線後重試。' : '尚未確認關閉，請連線後重試。', 'pending'); return; }
        }
    })().finally(() => { syncing = null; });
    return syncing;
}
export async function disablePush() { useSettingsStore.getState().setRemindersEnabled(false); await syncPush(); }
export async function testPush() {
    try { await request('/test', 'POST'); return '測試提醒已交給推播服務，請查看手機通知中心。'; }
    catch (error) {
        return (error as Error).message === 'test_wait_one_minute' ? '請等一分鐘後再送測試提醒。' : '測試提醒未送出，請確認通知權限與網路後重試。';
    }
}
