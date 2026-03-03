/**
 * LINE Login auth service for Expo
 * Opens LINE login in expo-web-browser and catches the deep-link callback.
 */
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { getLineLoginUrl, setToken, clearToken, fetchMe } from './api';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

WebBrowser.maybeCompleteAuthSession();

export interface AuthUser {
    id: string;
    name: string;
    avatar: string;
}

interface AuthState {
    user: AuthUser | null;
    loading: boolean;
    login: () => Promise<void>;
    logout: () => Promise<void>;
    restoreSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
            user: null,
            loading: false,

            /** Open LINE Login in browser, wait for deep-link callback */
            login: async () => {
                set({ loading: true });
                try {
                    const redirectUrl = Linking.createURL('auth'); // App callback, e.g. exp://.../--/auth
                    const loginUrl = `${getLineLoginUrl()}?redirect_to=${encodeURIComponent(redirectUrl)}`;

                    const result = await WebBrowser.openAuthSessionAsync(loginUrl, redirectUrl);

                    if (result.type === 'success') {
                        const parsedUrl = Linking.parse(result.url);
                        const token = parsedUrl.queryParams?.token as string | undefined;
                        const error = parsedUrl.queryParams?.error as string | undefined;

                        if (token) {
                            await setToken(token);
                            const me = await fetchMe();
                            set({ user: me, loading: false });
                            // 登入後立即從資料庫拉進度
                            try {
                                const { useBibleStore } = await import('../store/useBibleStore');
                                await useBibleStore.getState().pullData();
                                useBibleStore.getState().syncCurrentDay();
                            } catch (_) { }
                        } else {
                            console.warn('LINE login error:', error, '| full url:', result.url);
                            set({ loading: false });
                        }
                    } else {
                        set({ loading: false }); // cancelled
                    }
                } catch (e) {
                    console.error('login error:', e);
                    set({ loading: false });
                }
            },

            logout: async () => {
                await clearToken();
                set({ user: null });
            },

            /** Called on app start to restore session if JWT still valid */
            restoreSession: async () => {
                try {
                    const me = await fetchMe();
                    set({ user: me });
                    // session 有效 → pullData 由 _layout.tsx 統一在 restoreSession 之後呼叫
                } catch {
                    // Token expired or missing — stay logged out
                    await clearToken();
                    set({ user: null });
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
