/**
 * API client for BibleDaily backend (Cloudflare Workers)
 * Base URL is set via EXPO_PUBLIC_API_URL environment variable.
 */
import * as SecureStore from 'expo-secure-store';

export const API_BASE = process.env.EXPO_PUBLIC_API_URL ?? 'https://bibledaily-api.woody40814.workers.dev';
const TOKEN_KEY = 'bibledaily_jwt';

// ── Token management ──────────────────────────────────────────────────────
export async function getToken(): Promise<string | null> {
    return SecureStore.getItemAsync(TOKEN_KEY);
}
export async function setToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
}
export async function clearToken(): Promise<void> {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
}

// ── Base fetch ────────────────────────────────────────────────────────────
async function apiFetch<T>(path: string, opts: RequestInit = {}): Promise<T> {
    const token = await getToken();
    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(opts.headers as Record<string, string> ?? {}),
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${API_BASE}${path}`, { ...opts, headers });
    if (!res.ok) {
        const err = (await res.json().catch(() => ({ error: 'unknown' }))) as { error: string };
        throw new Error(err.error ?? `HTTP ${res.status}`);
    }
    return (await res.json()) as T;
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
    freezeTickets: number;
    lastFreezeUsedDate: string | null;
}
export async function fetchProgress(): Promise<RemoteProgress> {
    return apiFetch('/api/reading');
}
export async function syncProgress(data: Partial<RemoteProgress>): Promise<RemoteProgress> {
    return apiFetch('/api/reading', { method: 'PATCH', body: JSON.stringify(data) });
}

// ── Teams ─────────────────────────────────────────────────────────────────
export interface RemoteMember {
    id: string; name: string; avatar: string; isMe: boolean;
    currentDay: number; completedCount: number; streak: number;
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
    return apiFetch(`/api/teams/${inviteCode}`);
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
