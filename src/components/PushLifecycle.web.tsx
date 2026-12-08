import { useEffect } from 'react';
import { useSettingsStore } from '../store/useSettingsStore';
import { useBibleStore } from '../store/useBibleStore';
import { preparePush, syncPush, cacheReminderState } from '../services/pushClient.web';
export default function PushLifecycle() {
    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>;
        const update = () => {
            void cacheReminderState(); clearTimeout(timer);
            timer = setTimeout(() => { void syncPush(); }, 400);
        };
        const resume = () => { if (document.visibilityState === 'visible') { useBibleStore.getState().syncCurrentDay(); update(); } };
        void preparePush().then(() => syncPush());
        const settings = useSettingsStore.subscribe((state, previous) => { if (state.remindersEnabled !== previous.remindersEnabled || state.remindHour !== previous.remindHour || state.remindMinute !== previous.remindMinute) update(); });
        const reading = useBibleStore.subscribe((state, previous) => { if (state.completedDays !== previous.completedDays || state.currentDay !== previous.currentDay || state.startDate !== previous.startDate) update(); });
        const interval = setInterval(resume, 5 * 60_000);
        window.addEventListener('online', resume); document.addEventListener('visibilitychange', resume);
        return () => { clearTimeout(timer); clearInterval(interval); settings(); reading(); window.removeEventListener('online', resume); document.removeEventListener('visibilitychange', resume); };
    }, []);
    return null;
}
