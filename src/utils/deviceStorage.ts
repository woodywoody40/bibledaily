import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import type { StateStorage } from 'zustand/middleware';
import { useDeviceStatusStore } from '../store/useDeviceStatusStore';

/** Web writes are synchronous so leaving the PWA immediately cannot lose a page turn. */
export const deviceStorage: StateStorage = {
    getItem: async (key) => {
        if (Platform.OS === 'web' && typeof window === 'undefined') return null;
        try {
            return Platform.OS === 'web' ? window.localStorage.getItem(key) : await AsyncStorage.getItem(key);
        } catch { useDeviceStatusStore.getState().setStorageError(key, true); return null; }
    },
    setItem: (key, value) => {
        if (Platform.OS === 'web') {
            try { window.localStorage.setItem(key, value); useDeviceStatusStore.getState().setStorageError(key, false); }
            catch { useDeviceStatusStore.getState().setStorageError(key, true); }
            return;
        }
        return AsyncStorage.setItem(key, value).then(() => useDeviceStatusStore.getState().setStorageError(key, false))
            .catch(() => useDeviceStatusStore.getState().setStorageError(key, true));
    },
    removeItem: async (key) => {
        try {
            if (Platform.OS === 'web') window.localStorage.removeItem(key);
            else await AsyncStorage.removeItem(key);
            useDeviceStatusStore.getState().setStorageError(key, false);
        } catch { useDeviceStatusStore.getState().setStorageError(key, true); }
    },
};
