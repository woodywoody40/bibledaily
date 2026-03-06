/**
 * LINE Login auth service for Expo
 * Opens LINE login in expo-web-browser and catches the deep-link callback.
 */
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { getLineLoginUrl, setToken, clearToken, fetchMe } from './api';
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
                    const redirectUrl = Linking.createURL('auth');
                    const loginUrl = `${getLineLoginUrl()}?redirect_to=${encodeURIComponent(redirectUrl)}`;

                    const result = await WebBrowser.openAuthSessionAsync(loginUrl, redirectUrl);

                    if (result.type === 'success') {
                        const parsedUrl = Linking.parse(result.url);
                        const token = parsedUrl.queryParams?.token as string | undefined;
                        const error = parsedUrl.queryParams?.error as string | undefined;

                        if (token) {
                            await setToken(token);
                            const me = await fetchMe();
                            // 先設定 user，讓後續 API call 有 token 可用
                            set({ user: me, loading: false });

                            // 登入後立即從雲端拉取進度，覆蓋掉登出時清除的本地進度
                            const { useBibleStore } = await import('../store/useBibleStore');
                            await useBibleStore.getState().pullData();
                            useBibleStore.getState().syncCurrentDay();

                            // 上傳 push token 以支援 Nudge 功能（背景執行）
                            uploadPushToken().catch(() => { });
                        } else {
                            console.warn('LINE login error:', error);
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
                // Clear local reading progress so next user gets a clean slate
                try {
                    const { useBibleStore } = await import('../store/useBibleStore');
                    useBibleStore.getState().resetProgress();
                } catch (_) { }
            },

            /** Called on app start to restore session if JWT still valid */
            restoreSession: async () => {
                try {
                    const me = await fetchMe();
                    set({ user: me });
                    // session valid → pullData is called by _layout.tsx after this
                    // 重新上傳 push token（token 可能因重裝 APP 而改變）
                    uploadPushToken().catch(() => { });
                } catch {
                    // Token expired or missing — stay logged out
                    await clearToken();
                    set({ user: null });
                    // Also reset local progress to avoid stale data on next login
                    try {
                        const { useBibleStore } = await import('../store/useBibleStore');
                        useBibleStore.getState().resetProgress();
                    } catch (_) { }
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
