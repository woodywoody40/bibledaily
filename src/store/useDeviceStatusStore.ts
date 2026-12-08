import { create } from 'zustand';

export const useDeviceStatusStore = create<{
    online: boolean; offlineDays: Record<number, boolean>; checkingOffline: boolean; storageErrors: Record<string, boolean>;
    setStorageError: (key: string, failed: boolean) => void;
}>((set) => ({
    online: typeof navigator === 'undefined' || navigator.onLine !== false,
    offlineDays: {}, checkingOffline: false, storageErrors: {},
    setStorageError: (key, failed) => set(state => ({ storageErrors: { ...state.storageErrors, [key]: failed } })),
}));
