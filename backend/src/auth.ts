import { Hono } from 'hono';
import type { Env, JWTPayload } from './types';

const auth = new Hono<{ Bindings: Env }>();

// ── Step 1: Redirect user to LINE Login ────────────────────────────────────
auth.get('/line', (c) => {
    const state = crypto.randomUUID();
    const callbackUrl = `${new URL(c.req.url).origin}/auth/line/callback`;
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
    const callbackUrl = `${new URL(c.req.url).origin}/auth/line/callback`;

    if (error || !code) {
        return c.redirect(`${c.env.APP_SCHEME}://auth?error=${error ?? 'cancelled'}`);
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

        // 5. Redirect back to app with token
        return c.redirect(`${c.env.APP_SCHEME}://auth?token=${token}`);
    } catch (err) {
        console.error('LINE callback error:', err);
        return c.redirect(`${c.env.APP_SCHEME}://auth?error=server_error`);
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
    const payload = JSON.parse(atob(body.replace(/-/g, '+').replace(/_/g, '/'))) as JWTPayload;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
}

function b64url(s: string): string {
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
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
