import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { deviceStorage } from '../utils/deviceStorage';
import { useReaderStore } from './useReaderStore';
import { reconcileProgress } from '../utils/progressSync';
import { fetchProgress, resetRemoteProgress, syncProgress } from '../services/api';
import { useAuthStore } from '../services/auth';

const MS_PER_DAY = 1000 * 60 * 60 * 24;
let syncTask: Promise<void> | null = null;
const isOnline = () => typeof navigator === 'undefined' || navigator.onLine !== false;

/** Parse a date-only ISO string as a local date (not UTC). */
export function parseISODateLocal(value: string): Date {
    const [year, month, day] = value.split('-').map(Number);
    if (!year || !month || !day) return new Date();
    return new Date(year, month - 1, day);
}

export function dateToPlanDay(date: Date, startDate: string): number | null {
    const start = parseISODateLocal(startDate);
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const s = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const diff = Math.round((d.getTime() - s.getTime()) / MS_PER_DAY);
    const day = diff + 1;
    if (day < 1 || day > 365) return null;
    return day;
}

export function planDayToDate(planDay: number, startDate: string): Date {
    const start = parseISODateLocal(startDate);
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    d.setDate(d.getDate() + planDay - 1);
    return d;
}

function todayISO(): string {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
}

function mergeDays(...lists: number[][]): number[] {
    return [...new Set(lists.flat().filter(day => Number.isInteger(day) && day >= 1 && day <= 365))]
        .sort((a, b) => a - b);
}

/**
 * A streak can include today when completed, otherwise it ends yesterday.
 * Missing a day breaks the streak instead of silently filling progress.
 */
function calcCurrentStreak(completedDays: number[], currentDay: number): number {
    const completed = new Set(completedDays);
    let day = completed.has(currentDay) ? currentDay : currentDay - 1;
    let streak = 0;

    while (day >= 1 && completed.has(day)) {
        streak += 1;
        day -= 1;
    }
    return streak;
}

interface BibleState {
    startDate: string;
    currentDay: number;
    completedDays: number[];
    currentStreak: number;
    pendingSync: boolean;
    pendingReset: boolean;
    revision: number;
    syncing: boolean;
    syncError: boolean;
    lastSyncedAt: number | null;
    syncCurrentDay: () => void;
    completeDay: (day: number) => Promise<void>;
    resetProgress: () => void;
    clearLocalProgress: () => void;
    pullData: () => Promise<void>;
    setStartDate: (date: string) => Promise<void>;
}

export const useBibleStore = create<BibleState>()(
    persist(
        (set, get) => ({
            startDate: todayISO(),
            currentDay: 1,
            completedDays: [],
            currentStreak: 0,
            pendingSync: false,
            pendingReset: false,
            revision: 0, syncing: false, syncError: false, lastSyncedAt: null,

            syncCurrentDay: () => {
                const { startDate, completedDays } = get();
                const today = new Date();
                const start = parseISODateLocal(startDate);
                const startAtMidnight = new Date(start.getFullYear(), start.getMonth(), start.getDate());
                const todayAtMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
                const elapsed = Math.round((todayAtMidnight.getTime() - startAtMidnight.getTime()) / MS_PER_DAY);
                const currentDay = Math.max(1, Math.min(elapsed + 1, 365));
                set({
                    currentDay,
                    currentStreak: calcCurrentStreak(completedDays, currentDay),
                });
            },

            completeDay: async (day: number) => {
                if (!Number.isInteger(day) || day < 1 || day > 365) return;
                const { completedDays, currentDay } = get();
                if (completedDays.includes(day)) return;

                const newCompleted = mergeDays(completedDays, [day]);
                const currentStreak = calcCurrentStreak(newCompleted, currentDay);
                set({ completedDays: newCompleted, currentStreak, pendingSync: true, revision: get().revision + 1 });
                // Local completion is immediate; cloud sync never blocks the completion UI.
                void get().pullData();
            },

            resetProgress: () => {
                const startDate = todayISO();
                set({
                    startDate,
                    currentDay: 1,
                    completedDays: [],
                    currentStreak: 0,
                    pendingReset: true,
                    pendingSync: false,
                    revision: get().revision + 1, lastSyncedAt: null, syncError: false,
                });
                useReaderStore.getState().clearPositions();
                void get().pullData();
            },

            /** Logout should clear this device without deleting the account's data. */
            clearLocalProgress: () => {
                set({
                    startDate: todayISO(),
                    currentDay: 1,
                    completedDays: [],
                    currentStreak: 0,
                    pendingReset: false,
                    pendingSync: false,
                    revision: get().revision + 1, lastSyncedAt: null, syncError: false,
                });
                useReaderStore.getState().clearPositions();
            },

            pullData: async () => {
                if (!useAuthStore.getState().user || !isOnline()) return;
                if (syncTask) return syncTask;
                set({ syncing: true, syncError: false });
                syncTask = (async () => {
                    try {
                        const success = await reconcileProgress({
                            read: get, identity: () => useAuthStore.getState().user?.id ?? null, online: isOnline,
                            apply: patch => { set(patch); get().syncCurrentDay(); },
                            fetch: fetchProgress, push: syncProgress, reset: resetRemoteProgress,
                        });
                        if (success) set({ lastSyncedAt: Date.now(), syncError: false });
                    } catch { set({ syncError: true }); }
                    finally { set({ syncing: false }); syncTask = null; }
                })();
                return syncTask;
            },

            setStartDate: async (date: string) => {
                if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
                set({ startDate: date, pendingSync: true, revision: get().revision + 1 });
                get().syncCurrentDay();
                void get().pullData();
            },
        }),
        {
            name: 'bible-storage',
            storage: createJSONStorage(() => deviceStorage),
            partialize: ({ startDate, currentDay, completedDays, currentStreak, pendingSync, pendingReset }) => ({
                startDate,
                currentDay,
                completedDays,
                currentStreak,
                pendingSync,
                pendingReset,
            }),
        }
    )
);
