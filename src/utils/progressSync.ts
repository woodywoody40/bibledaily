export type ProgressSnapshot = {
    startDate: string; completedDays: number[]; currentStreak: number;
    pendingSync: boolean; pendingReset: boolean; revision: number;
};
type Remote = { startDate: string; completedDays: number[]; currentStreak: number };
export const mergeCompletedDays = (...lists: number[][]) => [...new Set(lists.flat().filter(day => Number.isInteger(day) && day >= 1 && day <= 365))].sort((a, b) => a - b);

/** Never acknowledge a newer local edit using an older network response. */
export async function reconcileProgress(deps: {
    read: () => ProgressSnapshot; identity: () => string | null; online: () => boolean;
    apply: (patch: Partial<ProgressSnapshot>) => void;
    fetch: () => Promise<Remote>; push: (data: Remote) => Promise<Remote>; reset: (date: string) => Promise<Remote>;
}): Promise<boolean> {
    const owner = deps.identity();
    const active = () => !!owner && deps.identity() === owner && deps.online();
    for (let attempt = 0; attempt < 5 && active(); attempt++) {
        let local = deps.read();
        if (local.pendingReset) {
            await deps.reset(local.startDate);
            if (!active()) return false;
            if (local.revision !== deps.read().revision) continue;
            deps.apply({ pendingReset: false });
        }
        local = deps.read();
        const remote = await deps.fetch();
        if (!active()) return false;
        if (local.revision !== deps.read().revision) continue;
        const merged = mergeCompletedDays(remote.completedDays, local.completedDays);
        const startDate = local.pendingSync ? local.startDate : remote.startDate;
        if (!local.pendingSync && merged.length === mergeCompletedDays(remote.completedDays).length) {
            deps.apply({ startDate, completedDays: merged });
            return true;
        }
        const result = await deps.push({ startDate, completedDays: merged, currentStreak: local.currentStreak });
        if (!active()) return false;
        if (local.revision !== deps.read().revision) continue;
        deps.apply({ startDate, completedDays: mergeCompletedDays(result.completedDays, merged), pendingSync: false });
        return true;
    }
    return false;
}
