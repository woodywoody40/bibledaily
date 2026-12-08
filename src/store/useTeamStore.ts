import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as API from '../services/api';

export interface TeamMember {
    id: string;
    name: string;
    avatar: string;
    isMe: boolean;
    currentDay: number;
    doneToday: boolean;
    completedCount: number;
    streak: number;
}

export interface TeamActivity {
    user: string;
    day: number;
    time: number;
}

interface TeamState {
    teamId: string | null;
    teamName: string;
    members: TeamMember[];
    activities: TeamActivity[];
    loading: boolean;
    error: string | null;

    createTeam: (name: string) => Promise<boolean>;
    joinTeam: (code: string) => Promise<boolean>;
    leaveTeam: () => Promise<void>;
    refreshTeam: () => Promise<void>;
}

export const useTeamStore = create<TeamState>()(
    persist(
        (set, get) => ({
            teamId: null,
            teamName: '',
            members: [],
            activities: [],
            loading: false,
            error: null,

            createTeam: async (name: string) => {
                set({ loading: true, error: null });
                try {
                    const res = await API.createTeam(name);
                    set({ teamId: res.inviteCode, teamName: res.name });
                    await get().refreshTeam();
                    return true;
                } catch (err: any) {
                    set({ error: err.message ?? '建立團隊失敗' });
                    return false;
                } finally {
                    set({ loading: false });
                }
            },

            joinTeam: async (code: string) => {
                set({ loading: true, error: null });
                try {
                    const res = await API.joinTeam(code);
                    set({ teamId: res.inviteCode, teamName: res.name });
                    await get().refreshTeam();
                    return true;
                } catch (err: any) {
                    set({ error: err.message ?? '加入團隊失敗' });
                    return false;
                } finally {
                    set({ loading: false });
                }
            },

            leaveTeam: async () => {
                const id = get().teamId;
                if (!id) return;
                set({ loading: true });
                try {
                    await API.leaveTeam(id);
                } catch (e) { } // Ignore errors when leaving
                set({ teamId: null, teamName: '', members: [], activities: [], loading: false, error: null });
            },

            refreshTeam: async () => {
                const id = get().teamId;
                if (!id) return;
                set({ loading: true, error: null });
                try {
                    const res = await API.fetchTeam(id);
                    set({ teamName: res.name, members: res.members, activities: res.activities });
                } catch (err: any) {
                    if (err.message === 'not_found' || err.message === 'not_member') {
                        set({ teamId: null, teamName: '', members: [], activities: [] }); // Kicked out / deleted
                        return;
                    }
                    set({ error: err.message ?? '同步失敗' });
                } finally {
                    set({ loading: false });
                }
            }
        }),
        {
            name: 'team-storage', // keep state across resets for now, only persist ID
            storage: createJSONStorage(() => AsyncStorage),
            partialize: (s) => ({ teamId: s.teamId, teamName: s.teamName }),
        }
    )
);
