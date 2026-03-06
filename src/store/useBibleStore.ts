import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchProgress, syncProgress } from '../services/api';
import { useAuthStore } from '../services/auth';

const MS_PER_DAY = 1000 * 60 * 60 * 24;
const MAX_FREEZE_TICKETS = 3;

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

function yesterdayISO(): string {
    const t = new Date();
    t.setDate(t.getDate() - 1);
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

    // ── 安息日券 (Sabbath Freeze) ─────────────────────────────────────────────
    freezeTickets: number;
    /** ISO date string of the last day a freeze was auto-consumed */
    lastFreezeUsedDate: string | null;
    /** Set to true on app-open when a freeze was auto-consumed — cleared after UI reads it */
    freezeJustUsed: boolean;
    /** Set to true on completeDay if a new ticket was just earned */
    ticketJustEarned: boolean;

    syncCurrentDay: () => void;
    completeDay: (day: number) => Promise<void>;
    resetProgress: () => void;
    pullData: () => Promise<void>;
    setStartDate: (date: string) => Promise<void>;

    /** Called on app open — checks if yesterday was missed and auto-uses a freeze ticket */
    checkAndApplyFreeze: () => void;
    /** Clears the just-used / just-earned flags after the UI has shown them */
    clearFreezeFlags: () => void;
}

export const useBibleStore = create<BibleState>()(
    persist(
        (set, get) => ({
            startDate: todayISO(),
            currentDay: 1,
            completedDays: [],
            currentStreak: 0,

            // Sabbath Freeze initial state
            freezeTickets: 0,
            lastFreezeUsedDate: null,
            freezeJustUsed: false,
            ticketJustEarned: false,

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
                const { completedDays, startDate, freezeTickets, lastFreezeUsedDate } = get();
                if (completedDays.includes(day)) return;

                const newCompleted = [...completedDays, day].sort((a, b) => a - b);
                const streak = calcStreak(newCompleted);

                // ── Earn a ticket every 7 completed days (max MAX_FREEZE_TICKETS) ──
                const prevCount = completedDays.length;
                const newCount = newCompleted.length;
                const ticketEarned =
                    Math.floor(newCount / 7) > Math.floor(prevCount / 7) &&
                    freezeTickets < MAX_FREEZE_TICKETS;

                const newTickets = ticketEarned
                    ? Math.min(freezeTickets + 1, MAX_FREEZE_TICKETS)
                    : freezeTickets;

                set({
                    completedDays: newCompleted,
                    currentStreak: streak,
                    freezeTickets: newTickets,
                    ticketJustEarned: ticketEarned,
                });

                // Sync to backend if logged in
                const authUser = useAuthStore.getState().user;
                if (authUser) {
                    try {
                        await syncProgress({
                            completedDays: newCompleted,
                            currentStreak: streak,
                            startDate,
                            freezeTickets: newTickets,
                            lastFreezeUsedDate,
                        });
                    } catch (e) {
                        console.error('Failed to sync progress:', e);
                    }
                }
            },

            resetProgress: () => {
                set({
                    startDate: todayISO(),
                    currentDay: 1,
                    completedDays: [],
                    currentStreak: 0,
                    freezeTickets: 0,
                    lastFreezeUsedDate: null,
                    freezeJustUsed: false,
                    ticketJustEarned: false,
                });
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
                        freezeTickets: data.freezeTickets ?? 0,
                        lastFreezeUsedDate: data.lastFreezeUsedDate ?? null,
                    });
                    get().syncCurrentDay();
                } catch (e) {
                    console.log('No remote progress found or failed to fetch, keeping local.');
                }
            },

            setStartDate: async (date: string) => {
                set({ startDate: date });
                get().syncCurrentDay();

                const authUser = useAuthStore.getState().user;
                if (authUser) {
                    try {
                        await syncProgress({
                            completedDays: get().completedDays,
                            currentStreak: get().currentStreak,
                            startDate: date,
                            freezeTickets: get().freezeTickets,
                            lastFreezeUsedDate: get().lastFreezeUsedDate,
                        });
                    } catch (e) {
                        console.error('Failed to sync progress:', e);
                    }
                }
            },

            // ── Sabbath Freeze logic ──────────────────────────────────────────
            checkAndApplyFreeze: () => {
                const {
                    completedDays,
                    currentDay,
                    freezeTickets,
                    lastFreezeUsedDate,
                    startDate,
                } = get();

                const today = todayISO();
                const yesterday = yesterdayISO();

                // Already used a freeze today? skip.
                if (lastFreezeUsedDate === today) return;

                // Was yesterday already completed? No need for freeze.
                const yesterdayPlanDay = dateToPlanDay(new Date(yesterday + 'T12:00:00'), startDate);
                if (yesterdayPlanDay === null) return;
                if (completedDays.includes(yesterdayPlanDay)) return;

                // Check streak would be broken without freeze
                const streak = calcStreak(completedDays);
                if (streak === 0) return; // no streak to protect

                // Do we have tickets?
                if (freezeTickets <= 0) return;

                // Auto-consume one ticket and "ghost-complete" yesterday to maintain streak
                const newCompleted = [...completedDays, yesterdayPlanDay].sort((a, b) => a - b);
                const newStreak = calcStreak(newCompleted);
                const newTickets = freezeTickets - 1;

                set({
                    completedDays: newCompleted,
                    currentStreak: newStreak,
                    freezeTickets: newTickets,
                    lastFreezeUsedDate: today,
                    freezeJustUsed: true,
                });

                // Sync freeze consumption to backend (async, best-effort)
                const authUser = useAuthStore.getState().user;
                if (authUser) {
                    syncProgress({
                        completedDays: newCompleted,
                        currentStreak: newStreak,
                        startDate,
                        freezeTickets: newTickets,
                        lastFreezeUsedDate: today,
                    }).catch(() => { });
                }
            },

            clearFreezeFlags: () => {
                set({ freezeJustUsed: false, ticketJustEarned: false });
            },
        }),
        {
            name: 'bible-storage',
            storage: createJSONStorage(() => AsyncStorage),
        }
    )
);
