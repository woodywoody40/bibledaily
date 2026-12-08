import { create } from 'zustand';
export type PushStatus = 'preparing' | 'off' | 'saving' | 'on' | 'pending' | 'blocked' | 'unsupported' | 'install' | 'error';
export const usePushStore = create<{ status: PushStatus; message: string; nextAt: number | null; ready: boolean }>(() => ({ status: 'preparing', message: '', nextAt: null, ready: false }));
