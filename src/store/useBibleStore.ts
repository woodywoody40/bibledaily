import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchProgress, syncProgress } from '../services/api';
import { useAuthStore } from '../services/auth';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function dateToPlanDay(date: Date, startDate: string): number | null {
    const start = new Date(startDate);
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const s = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const diff = Math.round((d.getTime() - s.getTime()) / MS_PER_DAY);
    const day = diff + 1;
    if (day < 1 || day > 365) return null;
    return day;
}

export function planDayToDate(planDay: number, startDate: string): Date {
    const start = new Date(startDate);
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    d.setDate(d.getDate() + planDay - 1);
    return d;
}

function todayISO(): string {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}

function calcStreak(completedDays: number[]): number {
    if (!completedDays.length) return 0;
    let streak = 0;
    const sorted = [...completedDays].sort((a, b) => a - b);
    const lastDay = sorted[sorted.length - 1];
    for (let i = lastDay; i >= 1; i--) {
        if (sorted.includes(i)) streak++;
        else break;
    }
    return streak;
}

interface BibleState {
    startDate: string;
    currentDay: number;
    completedDays: number[];
    currentStreak: number;
    syncCurrentDay: () => void;
    completeDay: (day: number) => Promise<void>;
    resetProgress: () => void;
    pullData: () => Promise<void>; // Fetch from server
    setStartDate: (date: string) => Promise<void>;
}

export const useBibleStore = create<BibleState>()(
    persist(
        (set, get) => ({
            startDate: todayISO(),
            currentDay: 1,
            completedDays: [],
            currentStreak: 0,

            syncCurrentDay: () => {
                const { startDate } = get();
                const today = new Date();
                const start = new Date(startDate);
                const s = new Date(start.getFullYear(), start.getMonth(), start.getDate());
                const t = new Date(today.getFullYear(), today.getMonth(), today.getDate());
                const elapsed = Math.round((t.getTime() - s.getTime()) / MS_PER_DAY);
                const newDay = Math.max(1, Math.min(elapsed + 1, 365));
                set({ currentDay: newDay });
            },

            completeDay: async (day: number) => {
                const { completedDays, startDate } = get();
                if (completedDays.includes(day)) return;

                const newCompleted = [...completedDays, day].sort((a, b) => a - b);
                const streak = calcStreak(newCompleted);

                set({ completedDays: newCompleted, currentStreak: streak });

                // Sync to backend if logged in
                const authUser = useAuthStore.getState().user;
                if (authUser) {
                    try {
                        await syncProgress({
                            completedDays: newCompleted,
                            currentStreak: streak,
                            startDate,
                        });
                    } catch (e) {
                        console.error('Failed to sync progress:', e);
                    }
                }
            },

            resetProgress: () => {
                // Only clear local state. Do NOT sync to backend here,
                // so cloud progress is preserved for the next login.
                // (User can explicitly reset from profile if needed)
                set({ startDate: todayISO(), currentDay: 1, completedDays: [], currentStreak: 0 });
            },

            pullData: async () => {
                const authUser = useAuthStore.getState().user;
                if (!authUser) return;
                try {
                    const data = await fetchProgress();
                    set({
                        startDate: data.startDate,
                        completedDays: data.completedDays,
                        currentStreak: data.currentStreak,
                    });
                    get().syncCurrentDay();
                } catch (e) {
                    console.log('No remote progress found or failed to fetch, keeping local.');
                }
            },

            setStartDate: async (date: string) => {
                set({ startDate: date });
                get().syncCurrentDay();

                // Sync to backend if logged in
                const authUser = useAuthStore.getState().user;
                if (authUser) {
                    try {
                        await syncProgress({
                            completedDays: get().completedDays,
                            currentStreak: get().currentStreak,
                            startDate: date,
                        });
                    } catch (e) {
                        console.error('Failed to sync progress:', e);
                    }
                }
            }
        }),
        {
            name: 'bible-storage',
            storage: createJSONStorage(() => AsyncStorage),
        }
    )
);
