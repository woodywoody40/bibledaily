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
                    const loginUrl = getLineLoginUrl();
                    const redirectUrl = Linking.createURL('auth'); // bibledaily://auth

                    const result = await WebBrowser.openAuthSessionAsync(loginUrl, redirectUrl);

                    if (result.type === 'success') {
                        const url = new URL(result.url);
                        const token = url.searchParams.get('token');
                        const error = url.searchParams.get('error');

                        if (token) {
                            await setToken(token);
                            const me = await fetchMe();
                            set({ user: me, loading: false });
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
            },

            /** Called on app start to restore session if JWT still valid */
            restoreSession: async () => {
                try {
                    const me = await fetchMe();
                    set({ user: me });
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
