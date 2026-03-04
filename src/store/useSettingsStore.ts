import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
// Lazy import scheduleDailyReminder to avoid Expo Go crash
import { scheduleDailyReminder } from '../utils/notifications';

interface SettingsState {
    remindersEnabled: boolean;
    remindHour: number;
    remindMinute: number;
    setRemindersEnabled: (enabled: boolean) => void;
    setRemindTime: (hour: number, minute: number) => void;
}

export const useSettingsStore = create<SettingsState>()(
    persist(
        (set, get) => ({
            remindersEnabled: true,
            remindHour: 8,
            remindMinute: 0,

            setRemindersEnabled: (enabled) => {
                set({ remindersEnabled: enabled });
                if (enabled) {
                    scheduleDailyReminder(get().remindHour, get().remindMinute).catch(() => { });
                }
            },

            setRemindTime: (hour, minute) => {
                set({ remindHour: hour, remindMinute: minute });
                if (get().remindersEnabled) {
                    scheduleDailyReminder(hour, minute).catch(() => { });
                }
            },
        }),
        {
            name: 'settings-storage',
            storage: createJSONStorage(() => AsyncStorage),
        }
    )
);
