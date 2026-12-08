import test from 'node:test';
import assert from 'node:assert/strict';
import { THEMES, THEME_OPTIONS, normalizeTheme } from '../src/constants/themes.ts';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import ts from 'typescript';

function luminance(hex) {
    const rgb = hex.match(/[0-9a-f]{2}/gi).map(v => parseInt(v, 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
}
const contrast = (a, b) => { const pair = [luminance(a), luminance(b)].sort((x, y) => y - x); return (pair[0] + .05) / (pair[1] + .05); };
test('exactly three themes are available; retired choices migrate safely without touching reader data', () => {
    assert.deepEqual(Object.keys(THEMES).sort(), ['dark', 'gray', 'mono']);
    assert.equal(THEME_OPTIONS.length, 3);
    for (const value of ['red', 'earth', 'blue', 'morandi', '__proto__', null, undefined, {}, 0]) assert.equal(normalizeTheme(value), 'gray');
    for (const value of ['dark', 'gray', 'mono']) assert.equal(normalizeTheme(value), value);
});
for (const [name, theme] of Object.entries(THEMES)) {
    test(`${name}: text, metadata, primary buttons and destructive actions remain readable`, () => {
        for (const fg of ['TEXT', 'SUB', 'MUTED', 'ACC']) for (const bg of ['BG', 'CARD', 'ACCL'])
            assert.ok(contrast(theme[fg], theme[bg]) >= 4.5, `${fg}/${bg}: ${contrast(theme[fg], theme[bg])}`);
        assert.ok(contrast(theme.ON_ACC, theme.ACC) >= 4.5);
        assert.ok(contrast(theme.DANGER, theme.DANGER_BG) >= 4.5);
        assert.deepEqual(theme.GRAD, [theme.BG, theme.BG, theme.BG]);
    });
}

const require = createRequire(import.meta.url);
const storeCode = ts.transpileModule(await readFile(new URL('../src/store/useThemeStore.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
test('real persisted-store migration preserves dark mode and never clears reading records or bookmarks', async () => {
    for (const previous of ['red', 'blue', 'earth', 'morandi', 'dark']) {
        const saved = new Map([
            ['bible-theme-storage', JSON.stringify({ state: { themeType: previous }, version: 0 })],
            ['reader-storage', '{"bookmarks":{"day":18}}'], ['bible-storage', '{"completedDays":[1,2]}'],
        ]);
        const exports = {};
        vm.runInNewContext(storeCode, { exports, require: id => {
            if (id === '../constants/themes') return { THEMES, normalizeTheme, THEME_OPTIONS };
            if (id === '../utils/deviceStorage') return { deviceStorage: { getItem: async key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value), removeItem: key => saved.delete(key) } };
            return require(id);
        } });
        await exports.useThemeStore.persist.rehydrate();
        assert.equal(exports.useThemeStore.getState().themeType, previous === 'dark' ? 'dark' : 'gray');
        assert.equal(saved.get('reader-storage'), '{"bookmarks":{"day":18}}');
        assert.equal(saved.get('bible-storage'), '{"completedDays":[1,2]}');
        exports.useThemeStore.getState().setTheme('mono');
        assert.equal(JSON.parse(saved.get('bible-theme-storage')).state.themeType, 'mono');
    }
});
