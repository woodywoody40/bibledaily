import { useEffect } from 'react';
import { useBibleStore } from '../store/useBibleStore';
import { useDeviceStatusStore } from '../store/useDeviceStatusStore';
import { prepareOfflineDay } from '../utils/offlineReading.web';

export default function PwaLifecycle() {
    const day = useBibleStore(s => s.currentDay);
    useEffect(() => {
        let active = true;
        let generation = 0;
        async function prepare() {
            const run = ++generation;
            useDeviceStatusStore.setState({ online: navigator.onLine !== false, checkingOffline: true });
            const ready = await prepareOfflineDay(day);
            if (!active || run !== generation) return;
            useDeviceStatusStore.setState(state => ({ offlineDays: { ...state.offlineDays, [day]: ready }, checkingOffline: false }));
            if (ready && navigator.onLine && day < 365) void prepareOfflineDay(day + 1);
        }
        function resume() {
            useBibleStore.getState().syncCurrentDay();
            void useBibleStore.getState().pullData();
            void prepare();
        }
        const visibility = () => { if (document.visibilityState === 'visible') resume(); };
        const retry = setInterval(() => {
            const s = useBibleStore.getState();
            if (document.visibilityState === 'visible' && navigator.onLine && (s.pendingSync || s.pendingReset || s.syncError)) void s.pullData();
        }, 30_000);
        void prepare();
        window.addEventListener('online', resume);
        window.addEventListener('offline', prepare);
        window.addEventListener('pageshow', resume);
        document.addEventListener('visibilitychange', visibility);
        return () => {
            active = false; clearInterval(retry);
            window.removeEventListener('online', resume); window.removeEventListener('offline', prepare);
            window.removeEventListener('pageshow', resume); document.removeEventListener('visibilitychange', visibility);
        };
    }, [day]);
    return null;
}
