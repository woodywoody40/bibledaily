import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { deviceStorage } from '../utils/deviceStorage';

interface SettingsState {
    easyRead: boolean;
    setEasyRead: (enabled: boolean) => void;
    remindersEnabled: boolean;
    remindHour: number;
    remindMinute: number;
    setRemindersEnabled: (enabled: boolean) => void;
    setRemindTime: (hour: number, minute: number) => void;
}

export const useSettingsStore = create<SettingsState>()(
    persist(
        (set, get) => ({
            easyRead: false,
            setEasyRead: easyRead => set({ easyRead }),
            remindersEnabled: false,
            remindHour: 8,
            remindMinute: 0,

            setRemindersEnabled: (enabled) => {
                set({ remindersEnabled: enabled });
            },

            setRemindTime: (hour, minute) => {
                if (Number.isInteger(hour) && hour >= 0 && hour <= 23 && Number.isInteger(minute) && minute >= 0 && minute <= 59) set({ remindHour: hour, remindMinute: minute });
            },
        }),
        {
            name: 'settings-storage',
            version: 1,
            storage: createJSONStorage(() => deviceStorage),
            // The old default true was an in-page timer, not push consent.
            migrate: saved => ({ ...(saved as object), easyRead: false, remindersEnabled: false }),
            partialize: ({ easyRead, remindersEnabled, remindHour, remindMinute }) => ({ easyRead, remindersEnabled, remindHour, remindMinute }),
        }
    )
);
