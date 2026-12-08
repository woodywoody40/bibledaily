/**
 * LINE Login auth service for Expo.
 * Opens LINE Login in Expo Web Browser and handles the deep-link callback.
 */
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { Platform } from 'react-native';
import { ApiError, getLineLoginUrl, getToken, setToken, clearToken, fetchMe } from './api';
import { uploadPushToken } from '../utils/notifications';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

WebBrowser.maybeCompleteAuthSession();

export interface AuthUser {
    id: string;
    name: string;
    avatar: string;
}

function isInvalidAuthError(error: unknown): boolean {
    return error instanceof ApiError && (error.status === 401 || error.status === 404);
}

interface AuthState {
    user: AuthUser | null;
    loading: boolean;
    login: () => Promise<void>;
    completeLogin: (token: string) => Promise<boolean>;
    logout: () => Promise<void>;
    restoreSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set, get) => ({
            user: null,
            loading: false,

            /** Complete the callback on whichever side receives the deep link. */
            completeLogin: async (token: string) => {
                set({ loading: true });
                try {
                    await setToken(token);
                    const me = await fetchMe();
                    set({ user: me, loading: false });

                    const { useBibleStore } = await import('../store/useBibleStore');
                    await useBibleStore.getState().pullData();
                    useBibleStore.getState().syncCurrentDay();
                    uploadPushToken().catch(() => { });
                    return true;
                } catch (e) {
                    console.error('complete login error:', e);
                    if (isInvalidAuthError(e)) {
                        await clearToken().catch(() => { });
                    }
                    set({ user: null, loading: false });
                    return false;
                }
            },

            login: async () => {
                set({ loading: true });
                try {
                    // On the web build a full-page redirect is the most reliable
                    // LINE Login flow. The backend returns to /auth#token=...,
                    // where app/auth.tsx completes the session.
                    if (Platform.OS === 'web' && typeof window !== 'undefined') {
                        const redirectUrl = `${window.location.origin}/auth`;
                        const loginUrl = `${getLineLoginUrl()}?redirect_to=${encodeURIComponent(redirectUrl)}`;
                        window.location.assign(loginUrl);
                        return;
                    }

                    const redirectUrl = Linking.createURL('auth');
                    const loginUrl = `${getLineLoginUrl()}?redirect_to=${encodeURIComponent(redirectUrl)}`;
                    const result = await WebBrowser.openAuthSessionAsync(loginUrl, redirectUrl);

                    if (result.type === 'success') {
                        const parsedUrl = Linking.parse(result.url);
                        const token = parsedUrl.queryParams?.token as string | undefined;
                        const error = parsedUrl.queryParams?.error as string | undefined;

                        if (token) {
                            await get().completeLogin(token);
                        } else {
                            console.warn('LINE login error:', error);
                            set({ loading: false });
                        }
                    } else {
                        set({ loading: false });
                    }
                } catch (e) {
                    console.error('login error:', e);
                    set({ loading: false });
                }
            },

            logout: async () => {
                await clearToken();
                set({ user: null });
                try {
                    const { useBibleStore } = await import('../store/useBibleStore');
                    useBibleStore.getState().clearLocalProgress();
                } catch (_) { }
            },

            restoreSession: async () => {
                try {
                    const token = await getToken();
                    if (!token) {
                        set({ user: null });
                        return;
                    }

                    const me = await fetchMe();
                    set({ user: me });
                    uploadPushToken().catch(() => { });
                } catch (e) {
                    if (isInvalidAuthError(e)) {
                        await clearToken().catch(() => { });
                        set({ user: null });
                        try {
                            const { useBibleStore } = await import('../store/useBibleStore');
                            useBibleStore.getState().clearLocalProgress();
                        } catch (_) { }
                        return;
                    }
                    console.warn('Session check failed; keeping local progress:', e);
                }
            },
        }),
        {
            name: 'auth-store',
            storage: createJSONStorage(() => AsyncStorage),
            partialize: (s) => ({ user: s.user }),
        }
    )
);
