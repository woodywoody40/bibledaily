import { Hono } from 'hono';
import type { Env, JWTPayload } from './types';

const auth = new Hono<{ Bindings: Env }>();

const DEFAULT_WEB_ORIGIN = 'https://bibledaily.pages.dev';
const PRIVATE_ORIGIN_RE = /^https?:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/;

/** Only the configured web app, local dev, Expo Go, and the native scheme may receive a token. */
function isAllowedRedirect(raw: string, env: Env): boolean {
    let url: URL;
    try {
        url = new URL(raw);
    } catch {
        return false;
    }

    if (url.protocol === 'exp:' || url.protocol === 'exps:') {
        return url.pathname === '/--/auth';
    }

    const nativeScheme = `${env.APP_SCHEME}:`;
    if (url.protocol === nativeScheme) {
        return `${url.protocol}//${url.host}` === `${nativeScheme}//auth`;
    }

    if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
    if (url.pathname !== '/auth') return false;
    if (PRIVATE_ORIGIN_RE.test(url.origin)) return true;

    const configured = (env.FRONTEND_URL ?? '').replace(/\/$/, '');
    const configuredOrigin = configured ? new URL(configured).origin : '';
    return url.origin === DEFAULT_WEB_ORIGIN || (!!configuredOrigin && url.origin === configuredOrigin);
}

function safeFallback(env: Env): string {
    return `${env.APP_SCHEME}://auth`;
}

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function scriptString(value: string): string {
    return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
}

// ── Step 1: Redirect user to LINE Login ─────────────────────────────────────
auth.get('/line', async (c) => {
    const requested = c.req.query('redirect_to');
    const redirectTo = requested && isAllowedRedirect(requested, c.env)
        ? requested
        : safeFallback(c.env);
    const callbackUrl = `${new URL(c.req.url).origin}/auth/line/callback`;

    // Sign the redirect target for a short time so the callback can trust it.
    const state = await signJWT({
        r: redirectTo,
        s: crypto.randomUUID(),
        exp: Math.floor(Date.now() / 1000) + 600,
    }, c.env.JWT_SECRET);

    const lineAuthUrl = new URL('https://access.line.me/oauth2/v2.1/authorize');
    lineAuthUrl.searchParams.set('response_type', 'code');
    lineAuthUrl.searchParams.set('client_id', c.env.LINE_CHANNEL_ID);
    lineAuthUrl.searchParams.set('redirect_uri', callbackUrl);
    lineAuthUrl.searchParams.set('state', state);
    lineAuthUrl.searchParams.set('scope', 'profile openid');
    return c.redirect(lineAuthUrl.toString());
});

// ── Step 2: LINE OAuth callback ───────────────────────────────────────────
auth.get('/line/callback', async (c) => {
    const code = c.req.query('code');
    const error = c.req.query('error');
    const state = c.req.query('state');
    const callbackUrl = `${new URL(c.req.url).origin}/auth/line/callback`;

    // Verify the signed state before trusting the redirect target.
    let returnUrl = safeFallback(c.env);
    if (state) {
        const decoded = await verifyJWT(state, c.env.JWT_SECRET) as (JWTPayload & { r?: string }) | null;
        if (decoded?.r && isAllowedRedirect(decoded.r, c.env)) {
            returnUrl = decoded.r;
        }
    }

    if (error || !code) {
        const separator = returnUrl.includes('?') ? '&' : '?';
        return c.redirect(`${returnUrl}${separator}error=${encodeURIComponent(error ?? 'cancelled')}`);
    }

    try {
        // 1. Exchange code for access token
        const tokenRes = await fetch('https://api.line.me/oauth2/v2.1/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                grant_type: 'authorization_code',
                code,
                redirect_uri: callbackUrl,
                client_id: c.env.LINE_CHANNEL_ID,
                client_secret: c.env.LINE_CHANNEL_SECRET,
            }),
        });
        if (!tokenRes.ok) throw new Error('token_exchange_failed');
        const { access_token } = (await tokenRes.json()) as { access_token: string };

        // 2. Get LINE user profile
        const profileRes = await fetch('https://api.line.me/v2/profile', {
            headers: { Authorization: `Bearer ${access_token}` },
        });
        if (!profileRes.ok) throw new Error('profile_fetch_failed');
        const profile = (await profileRes.json()) as {
            userId: string; displayName: string; pictureUrl?: string;
        };

        // 3. Upsert user in D1
        const existing = await c.env.DB.prepare(
            'SELECT id FROM users WHERE line_id = ?'
        ).bind(profile.userId).first<{ id: string }>();

        let userId: string;
        if (existing) {
            userId = existing.id;
            await c.env.DB.prepare(
                'UPDATE users SET display_name=?, picture_url=?, updated_at=unixepoch() WHERE id=?'
            ).bind(profile.displayName, profile.pictureUrl ?? '', userId).run();
        } else {
            userId = crypto.randomUUID();
            await c.env.DB.prepare(
                'INSERT INTO users (id, line_id, display_name, picture_url) VALUES (?,?,?,?)'
            ).bind(userId, profile.userId, profile.displayName, profile.pictureUrl ?? '').run();

            // Create default reading progress (start_date = today)
            const today = new Date().toISOString().slice(0, 10);
            await c.env.DB.prepare(
                'INSERT INTO reading_progress (user_id, start_date) VALUES (?,?)'
            ).bind(userId, today).run();
        }

        // 4. Sign JWT (30 days)
        const payload: JWTPayload = {
            sub: userId,
            lineId: profile.userId,
            name: profile.displayName,
            pic: profile.pictureUrl ?? '',
            iat: Math.floor(Date.now() / 1000),
            exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30,
        };
        const token = await signJWT(payload, c.env.JWT_SECRET);

        let finalRedirect: string;
        const finalUrl = new URL(returnUrl);
        if (finalUrl.protocol === 'http:' || finalUrl.protocol === 'https:') {
            // Keep the token out of server logs, Referer headers, and the query string.
            finalUrl.hash = `token=${encodeURIComponent(token)}`;
        } else {
            finalUrl.searchParams.set('token', token);
        }
        finalRedirect = finalUrl.toString();

        const safeRedirect = escapeHtml(finalRedirect);
        const scriptRedirect = scriptString(finalRedirect);

        // Chrome on Android blocks HTTP 302 to custom schemes, so keep the JS redirect.
        return c.html(`
            <!DOCTYPE html>
            <html>
                <head>
                    <meta charset="utf-8" />
                    <meta name="referrer" content="no-referrer" />
                    <title>Authentication Successful</title>
                </head>
                <body style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100vh; font-family:sans-serif;">
                    <h2>登入成功</h2>
                    <p>正在返回應用程式...</p>
                    <a href="${safeRedirect}" style="margin-top:20px; padding:10px 20px; background:#06C755; color:white; text-decoration:none; border-radius:8px;">如果沒有自動返回，請點這裡</a>
                    <script>window.location.href = ${scriptRedirect};</script>
                </body>
            </html>
        `);
    } catch (err) {
        const errMsg = err instanceof Error ? err.message : String(err);
        console.error('LINE callback error:', errMsg);
        const separator = returnUrl.includes('?') ? '&' : '?';
        const finalRedirect = `${returnUrl}${separator}error=${encodeURIComponent(errMsg)}`;
        const safeRedirect = escapeHtml(finalRedirect);
        const safeError = escapeHtml(errMsg);
        return c.html(`
            <!DOCTYPE html>
            <html>
                <head>
                    <meta charset="utf-8" />
                    <meta name="referrer" content="no-referrer" />
                    <title>Authentication Failed</title>
                </head>
                <body style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100vh; font-family:sans-serif;">
                    <h2>登入失敗</h2>
                    <p>${safeError}</p>
                    <a href="${safeRedirect}" style="margin-top:20px; padding:10px 20px; background:#DC2626; color:white; text-decoration:none; border-radius:8px;">回到應用程式</a>
                    <script>window.location.href = ${scriptString(finalRedirect)};</script>
                </body>
            </html>
        `);
    }
});

// ── JWT helpers ────────────────────────────────────────────────────────────
export async function signJWT(payload: object, secret: string): Promise<string> {
    const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const body = b64url(JSON.stringify(payload));
    const sig = await hmacSHA256(`${header}.${body}`, secret);
    return `${header}.${body}.${sig}`;
}

export async function verifyJWT(token: string, secret: string): Promise<JWTPayload | null> {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const expected = await hmacSHA256(`${header}.${body}`, secret);
    if (!timingSafeEqual(sig, expected)) return null;
    // Decode UTF-8 bytes from base64url (handles Chinese names etc.)
    const base64 = body.replace(/-/g, '+').replace(/_/g, '/');
    const binStr = atob(base64);
    const bytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
    const payload = JSON.parse(new TextDecoder().decode(bytes)) as JWTPayload;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
}

function b64url(s: string): string {
    // Must handle Unicode (e.g. Chinese display names from LINE)
    const bytes = new TextEncoder().encode(s);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

async function hmacSHA256(data: string, secret: string): Promise<string> {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
        'raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
    );
    const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
    return b64url(String.fromCharCode(...new Uint8Array(sig)));
}

function timingSafeEqual(a: string, b: string): boolean {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
}

export default auth;
