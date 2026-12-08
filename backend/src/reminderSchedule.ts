const formatters = new Map<string, Intl.DateTimeFormat>();
export function localClock(time: number, zone: string) {
    let formatter = formatters.get(zone);
    if (!formatter) {
        formatter = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
        formatters.set(zone, formatter);
    }
    const p = Object.fromEntries(formatter.formatToParts(new Date(time)).map(part => [part.type, part.value]));
    return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
}
/** Find the next local clock time, including a skipped spring-forward hour. */
export function nextReminderAt(now: number, hour: number, minute: number, zone: string): number {
    const today = localClock(now, zone);
    const target = hour * 60 + minute;
    const allowToday = today.minutes < target;
    for (let at = Math.floor(now / 60_000) * 60_000 + 60_000, end = now + 50 * 3600_000; at <= end; at += 60_000) {
        const clock = localClock(at, zone);
        if ((clock.date > today.date || allowToday) && clock.minutes >= target) return at;
    }
    throw new Error('invalid_schedule');
}
export function isPushEndpoint(raw: string) {
    try {
        const url = new URL(raw);
        return raw.length <= 4096 && url.protocol === 'https:' && !url.username && !url.password && !url.hash && (!url.port || url.port === '443') &&
            (url.hostname === 'fcm.googleapis.com' || url.hostname === 'web.push.apple.com' || /^[a-z0-9-]+\.push\.services\.mozilla\.com$/.test(url.hostname) || /^[a-z0-9-]+\.notify\.windows\.com$/.test(url.hostname));
    } catch { return false; }
}
export function validPreference(value: unknown): value is { hour: number; minute: number; timeZone: string; completedDate: string | null } {
    const v = value as Record<string, unknown> | null;
    if (!v || !Number.isInteger(v.hour) || Number(v.hour) < 0 || Number(v.hour) > 23 || !Number.isInteger(v.minute) || Number(v.minute) < 0 || Number(v.minute) > 59 || typeof v.timeZone !== 'string' || v.timeZone.length > 80) return false;
    if (v.completedDate !== null && (typeof v.completedDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v.completedDate))) return false;
    try { localClock(Date.now(), v.timeZone); return true; } catch { return false; }
}
