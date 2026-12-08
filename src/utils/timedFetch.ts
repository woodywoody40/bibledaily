/** AbortSignal.timeout is unavailable on some iOS versions that support PWA push. */
export async function timedJsonFetch(url: string, options: RequestInit = {}, timeoutMs = 12_000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const response = await fetch(url, { ...options, signal: controller.signal });
        const data = await response.json();
        return { response, data };
    } finally { clearTimeout(timer); }
}
