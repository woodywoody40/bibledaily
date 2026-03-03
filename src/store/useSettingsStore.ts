import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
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
                    scheduleDailyReminder(get().remindHour, get().remindMinute);
                } else {
                    // Utility to cancel could be added, but scheduleDailyReminder cancels all first
                    // We can just not schedule if disabled
                }
            },

            setRemindTime: (hour, minute) => {
                set({ remindHour: hour, remindMinute: minute });
                if (get().remindersEnabled) {
                    scheduleDailyReminder(hour, minute);
                }
            },
        }),
        {
            name: 'settings-storage',
            storage: createJSONStorage(() => AsyncStorage),
        }
    )
);
