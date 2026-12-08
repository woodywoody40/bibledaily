import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { isIosDevice, isEmbeddedBrowser, showInstallBanner } from '../src/utils/installGuide.ts';

test('iOS install help covers Safari, Chrome, LINE and iPad desktop user agents', () => {
    for (const userAgent of ['Mozilla/5.0 (iPhone) Version/26.0 Mobile Safari/605.1', 'Mozilla/5.0 (iPhone) CriOS/140.0 Safari/604.1', 'Mozilla/5.0 (iPhone) Line/15.0', 'Mozilla/5.0 (iPad) Mobile Safari/605.1']) assert.equal(isIosDevice({ userAgent }), true);
    assert.equal(isIosDevice({ userAgent: 'Mozilla/5.0 (Macintosh) Safari', platform: 'MacIntel', maxTouchPoints: 5 }), true);
    assert.equal(isIosDevice({ userAgent: 'Mozilla/5.0 (Macintosh) Safari', platform: 'MacIntel', maxTouchPoints: 0 }), false);
    assert.equal(isIosDevice({ userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/140' }), false);
});
test('embedded browsers receive a Safari hand-off instruction rather than being excluded', () => {
    for (const ua of ['iPhone Line/15.0', 'iPhone Instagram 300', 'iPhone FBAN/FBIOS']) assert.equal(isEmbeddedBrowser(ua), true);
    assert.equal(isEmbeddedBrowser('iPhone Mobile Safari/605.1'), false);
});
test('installation banners never cover the reader, tutorial, authentication or onboarding', () => {
    assert.equal(showInstallBanner('/'), true); assert.equal(showInstallBanner('/profile'), true);
    for (const route of ['/read', '/read?day=1', '/bible', '/install', '/onboarding', '/auth', '/team']) assert.equal(showInstallBanner(route), false);
});

const html = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8');
const declaration = html.match(/<link\b[^>]*rel="apple-touch-icon"[^>]*>/)?.[0];
const iconPath = declaration?.match(/href="([^"]+)"/)?.[1];
const aliases = ['/apple-touch-icon.png', '/apple-touch-icon-precomposed.png', '/apple-touch-icon-180x180.png'];
const source = await readFile(new URL('../web/icons/apple-touch-icon.png', import.meta.url));
test('iOS metadata explicitly declares a content-versioned 180px PNG', () => {
    assert.match(declaration, /sizes="180x180"/); assert.match(declaration, /type="image\/png"/);
    const digest = createHash('sha256').update(source).digest('hex').slice(0, 12);
    assert.equal(iconPath, `/apple-touch-icon-${digest}.png`);
    assert.match(html, /name="apple-mobile-web-app-title" content="每日讀經"/);
});
test('declared icon and Safari fallback paths are real identical PNG files, not SPA HTML', async () => {
    for (const path of [iconPath, ...aliases]) {
        const bytes = await readFile(new URL(`../dist${path}`, import.meta.url));
        assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
        assert.equal(bytes.readUInt32BE(16), 180); assert.equal(bytes.readUInt32BE(20), 180);
        assert.equal(bytes.equals(source), true);
    }
});
test('iOS icons are precached and aliases can revalidate while versioned URLs are immutable', async () => {
    const worker = await readFile(new URL('../dist/sw.js', import.meta.url), 'utf8');
    const cacheList = JSON.parse(worker.match(/const PRECACHE = ([\s\S]*?);/)[1]);
    for (const path of [iconPath, ...aliases]) assert.ok(cacheList.includes(path));
    const headers = await readFile(new URL('../dist/_headers', import.meta.url), 'utf8');
    assert.ok(headers.includes('/apple-touch-icon.png\n  Cache-Control: public, max-age=0, must-revalidate'));
    assert.ok(headers.includes(`${iconPath}\n  Cache-Control: public, max-age=31536000, immutable`));
});
test('Android manifest identity and icon files remain valid', async () => {
    const manifest = JSON.parse(await readFile(new URL('../dist/manifest.webmanifest', import.meta.url), 'utf8'));
    assert.equal(manifest.id, '/'); assert.equal(manifest.start_url, '/'); assert.equal(manifest.display, 'standalone');
    for (const icon of manifest.icons) {
        const bytes = await readFile(new URL(`../dist${icon.src}`, import.meta.url));
        assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
        assert.equal(`${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`, icon.sizes);
    }
});

test('manifest and Android icon URLs change with the logo content while app identity remains stable', async () => {
    const manifestBody = await readFile(new URL('../dist/manifest.webmanifest', import.meta.url), 'utf8');
    const manifest = JSON.parse(manifestBody);
    const digest = createHash('sha256').update(manifestBody).digest('hex').slice(0, 12);
    assert.ok(html.includes(`href="/manifest.webmanifest?v=${digest}"`));
    for (const icon of [...manifest.icons, ...manifest.shortcuts.flatMap(s => s.icons)]) {
        const bytes = await readFile(new URL(`../dist${icon.src}`, import.meta.url));
        const version = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
        assert.ok(icon.src.endsWith(`-${version}.png`));
    }
    assert.equal(manifest.id, '/'); assert.equal(manifest.scope, '/');
});
test('favicon and social preview use fresh URLs for the actual exported artwork', async () => {
    const favicon = html.match(/<link[^>]*rel="icon"[^>]*>/)[0].match(/href="([^"]+)"/)[1];
    const og = html.match(/property="og:image" content="([^"]+)"/)[1];
    for (const [url, size] of [[favicon, [64, 64]], [new URL(og).pathname, [1200, 630]]]) {
        const bytes = await readFile(new URL(`../dist${url}`, import.meta.url));
        const version = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
        assert.ok(url.endsWith(`-${version}.png`));
        assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], size);
    }
});
