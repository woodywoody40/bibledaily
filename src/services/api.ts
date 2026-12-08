/**
 * API client for BibleDaily backend (Cloudflare Workers)
 * Base URL is set via EXPO_PUBLIC_API_URL environment variable.
 */
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

export const API_BASE = process.env.EXPO_PUBLIC_API_URL ?? 'https://bibledaily-api.woody40814.workers.dev';
const TOKEN_KEY = 'bibledaily_jwt';

// SecureStore is native-only. Expo Go's web runtime (and some stale native
// shells during an SDK upgrade) may expose the module without its methods, so
// keep authentication storage from taking down the whole app on startup.
async function readTokenFallback(): Promise<string | null> {
    return AsyncStorage.getItem(TOKEN_KEY);
}

// ── Token management ──────────────────────────────────────────────────────
export async function getToken(): Promise<string | null> {
    if (Platform.OS === 'web') return readTokenFallback();
    try {
        return await SecureStore.getItemAsync(TOKEN_KEY);
    } catch (_) {
        return readTokenFallback();
    }
}
export async function setToken(token: string): Promise<void> {
    if (Platform.OS === 'web') {
        await AsyncStorage.setItem(TOKEN_KEY, token);
        return;
    }
    try {
        await SecureStore.setItemAsync(TOKEN_KEY, token);
    } catch (_) {
        await AsyncStorage.setItem(TOKEN_KEY, token);
    }
}
export async function clearToken(): Promise<void> {
    if (Platform.OS === 'web') {
        await AsyncStorage.removeItem(TOKEN_KEY);
        return;
    }
    try {
        await SecureStore.deleteItemAsync(TOKEN_KEY);
    } catch (_) {
        await AsyncStorage.removeItem(TOKEN_KEY);
    }
}

export class ApiError extends Error {
    readonly status: number;

    constructor(message: string, status: number) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
    }
}

// ── Base fetch ────────────────────────────────────────────────────────────
async function apiFetch<T>(path: string, opts: RequestInit = {}): Promise<T> {
    const token = await getToken();
    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(opts.headers as Record<string, string> ?? {}),
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12_000);
    const forwardAbort = () => controller.abort();
    opts.signal?.addEventListener('abort', forwardAbort);

    try {
        const res = await fetch(`${API_BASE}${path}`, { ...opts, headers, signal: controller.signal });
        if (!res.ok) {
            const err = (await res.json().catch(() => ({ error: 'unknown' }))) as { error: string };
            throw new ApiError(err.error ?? `HTTP ${res.status}`, res.status);
        }
        return (await res.json()) as T;
    } catch (error) {
        if ((error as { name?: string })?.name === 'AbortError') {
            throw new ApiError('request_timeout', 0);
        }
        throw error;
    } finally {
        clearTimeout(timer);
        opts.signal?.removeEventListener('abort', forwardAbort);
    }
}

// ── Auth ──────────────────────────────────────────────────────────────────
export function getLineLoginUrl(): string {
    return `${API_BASE}/auth/line`;
}

export async function fetchMe(): Promise<{ id: string; name: string; avatar: string }> {
    return apiFetch('/api/me');
}

// ── Reading progress ──────────────────────────────────────────────────────
export interface RemoteProgress {
    startDate: string;
    completedDays: number[];
    currentStreak: number;
}
export async function fetchProgress(): Promise<RemoteProgress> {
    return apiFetch('/api/reading');
}
export async function syncProgress(data: Partial<RemoteProgress>): Promise<RemoteProgress> {
    return apiFetch('/api/reading', { method: 'PATCH', body: JSON.stringify(data) });
}
export async function resetRemoteProgress(startDate: string): Promise<RemoteProgress> {
    return apiFetch('/api/reading/reset', {
        method: 'POST',
        body: JSON.stringify({ startDate }),
    });
}

// ── Quarter milestones ────────────────────────────────────────────────────
export interface QuarterInfo {
    id: string | null;
    quarter: number;
    label: string;
    start_day: number;
    end_day: number;
    completed_at: number | null;
    is_custom: boolean;
    fully_completed: boolean;
    status: 'done' | 'settled' | 'pending';
    is_past: boolean;
    totalDays: number;
    completedCount: number;
    pct: number;
}

export interface QuarterRecord {
    id: string;
    quarter: number;
    label: string;
    start_day: number;
    end_day: number;
    completed_at: number;
    is_custom: number;
    fully_completed: number | null;
}

export function fetchQuarters(): Promise<{ quarters: QuarterInfo[]; currentDay: number }> {
    return apiFetch('/api/quarters');
}

export function checkQuarters(): Promise<{
    newlyCompleted: { id: string; label: string; quarter: number; type: 'full' | 'settled' | 'upgraded' }[];
    message: string;
}> {
    return apiFetch('/api/quarters/check', { method: 'POST' });
}

export function fetchQuarterRecords(): Promise<{ records: QuarterRecord[] }> {
    return apiFetch('/api/quarters/records');
}

// ── Teams ─────────────────────────────────────────────────────────────────
export interface RemoteMember {
    id: string; name: string; avatar: string; isMe: boolean;
    currentDay: number; doneToday: boolean; completedCount: number; streak: number;
}
export interface RemoteTeam {
    inviteCode: string; name: string; members: RemoteMember[];
    activities: { user: string; day: number; time: number }[];
}

export async function createTeam(name: string): Promise<{ inviteCode: string; name: string }> {
    return apiFetch('/api/teams', { method: 'POST', body: JSON.stringify({ name }) });
}
export async function joinTeam(code: string): Promise<{ inviteCode: string; name: string }> {
    return apiFetch('/api/teams/join', { method: 'POST', body: JSON.stringify({ code }) });
}
export async function fetchTeam(inviteCode: string): Promise<RemoteTeam> {
    const tzOffset = new Date().getTimezoneOffset();
    return apiFetch(`/api/teams/${inviteCode}?tzOffset=${tzOffset}`);
}
export async function leaveTeam(inviteCode: string): Promise<void> {
    await apiFetch(`/api/teams/${inviteCode}/leave`, { method: 'DELETE' });
}

// ── Nudge ─────────────────────────────────────────────────────────────────
export async function nudgeTeammate(inviteCode: string, targetUserId: string, type?: string): Promise<void> {
    await apiFetch(`/api/teams/${inviteCode}/nudge`, { method: 'POST', body: JSON.stringify({ targetUserId, type }) });
}

// ── Push token registration ────────────────────────────────────────────────
export async function registerPushToken(token: string, platform: string): Promise<void> {
    await apiFetch('/api/push-token', { method: 'PUT', body: JSON.stringify({ token, platform }) });
}
