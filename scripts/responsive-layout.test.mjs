import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { getHomeLayout, READING_MAX_WIDTH, WEB_SHELL_MAX_WIDTH } from '../src/utils/responsiveLayout.ts';

test('phone stays linear; iPad portrait uses available width; iPad landscape splits the homepage', () => {
    const phone = getHomeLayout(390, 844, false);
    assert.equal(phone.width, 390);
    assert.equal(phone.padding, 24);
    assert.equal(phone.twoColumns, false);
    const ipad = getHomeLayout(820, 1180, false);
    assert.equal(ipad.width, 820);
    assert.equal(ipad.isTablet, true);
    assert.equal(ipad.twoColumns, false);
    const landscape = getHomeLayout(1180, 820, false);
    assert.equal(landscape.width, WEB_SHELL_MAX_WIDTH);
    assert.equal(landscape.twoColumns, true);
    assert.ok(landscape.progressWidth > 400);
    assert.equal(getHomeLayout(568, 900, false).twoColumns, false);
    assert.equal(getHomeLayout(1024, 1366, false).twoColumns, false);
    assert.equal(getHomeLayout(1920, 1200, false).twoColumns, true);
    assert.equal(getHomeLayout(1180, 820, false, 48).width, WEB_SHELL_MAX_WIDTH - 48);
});

test('enlarged type keeps a single column and the 25-cell row fits its actual column', () => {
    assert.equal(READING_MAX_WIDTH, 640);
    assert.equal(getHomeLayout(1180, 820, true).twoColumns, false);
    for (const width of [320, 390, 768, 820, 960, 1120, 1180, 1440]) {
        for (const easyRead of [false, true]) {
            const layout = getHomeLayout(width, 820, easyRead);
            assert.ok(layout.yearCell * 25 + 24 * 4 <= layout.progressWidth);
        }
    }
});

test('installed web app does not request a portrait-only orientation', () => {
    const manifest = JSON.parse(readFileSync(new URL('../web/manifest.webmanifest', import.meta.url)));
    assert.equal(manifest.orientation, 'any');
    assert.equal(manifest.display, 'standalone');
});

test('generated PWA shell leaves the root at full viewport width', () => {
    const template = readFileSync(new URL('./web-pwa.mjs', import.meta.url), 'utf8');
    const style = template.match(/#root\s*\{([^}]+)\}/)?.[1] ?? '';
    assert.match(style, /width:\s*100%/);
    assert.match(style, /position:\s*fixed/);
    assert.match(style, /inset:\s*0/);
    assert.doesNotMatch(style, /max-width/);
});

test('public guides and chapter pages share the installed app navigation and manifest', () => {
    for (const file of ['about/index.html', 'guides/index.html', 'scripture/index.html', 'reading-plan/index.html']) {
        const html = readFileSync(new URL('../dist/' + file, import.meta.url), 'utf8');
        assert.match(html, /viewport-fit=cover/);
        assert.match(html, /apple-mobile-web-app-capable/);
        assert.match(html, /\/manifest\.webmanifest\?v=/);
        assert.match(html, /serviceWorker\.register\('\/sw\.js'\)/);
        const nav = html.match(/<nav class="pwa-bottom-nav"[\s\S]*?<\/nav>/)?.[0] ?? '';
        for (const route of ['/', '/read', '/team', '/bible', '/profile']) {
            assert.ok(nav.includes('href="' + route + '"'), file + ': ' + route);
        }
        assert.doesNotMatch(nav, /target="_blank"/);
    }
});
