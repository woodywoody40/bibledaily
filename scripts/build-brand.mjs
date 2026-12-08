import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { BRAND_INK, BRAND_PAPER, BRAND_PATHS } from '../src/constants/brand.ts';

const require = createRequire(import.meta.url);
let sharp;
for (const module of ['sharp', process.env.SHARP_MODULE_PATH, path.join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp')].filter(Boolean)) {
    try { sharp = require(module); break; } catch { /* Use an already installed renderer; never download one. */ }
}
if (!sharp) throw new Error('SVG export needs an installed sharp module; set SHARP_MODULE_PATH to its directory.');

const mark = color => BRAND_PATHS.map(d => `<path d="${d}" fill="${color}" fill-rule="evenodd"/>`).join('\n');
const svg = (background, color, viewBox = '0 0 64 64') => `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="${viewBox}">${background ? `<rect width="64" height="64" fill="${background}"/>` : ''}${mark(color)}</svg>\n`;
const icon = svg(BRAND_INK, BRAND_PAPER);
const symbol = svg(null, BRAND_INK, '8 7 48 48');
const favicon = svg(BRAND_INK, BRAND_PAPER, '8 7 48 48');
await mkdir('assets', { recursive: true }); await mkdir('web/icons', { recursive: true });
await writeFile('assets/brand-mark.svg', icon);
await writeFile('assets/brand-symbol.svg', symbol);
const outputs = [
    ['assets/logo.png', 1024, icon], ['assets/icon-neutral.png', 1024, icon], ['assets/favicon-neutral.png', 64, favicon],
    ['web/icons/apple-touch-icon.png', 180, icon], ['web/icons/icon-192.png', 192, icon],
    ['web/icons/icon-512.png', 512, icon], ['web/icons/maskable-512.png', 512, icon], ['web/icons/favicon-64.png', 64, favicon],
];
for (const [file, size, source] of outputs) await sharp(Buffer.from(source)).resize(size, size).flatten({ background: BRAND_INK }).png({ compressionLevel: 9 }).toFile(file);
await sharp(Buffer.from(symbol)).png({ compressionLevel: 9 }).toFile('assets/brand-symbol.png');

const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<rect width="1200" height="630" fill="${BRAND_PAPER}"/>
<rect x="88" y="172" width="256" height="256" rx="48" fill="${BRAND_INK}"/>
<g transform="translate(88 172) scale(4)">${mark(BRAND_PAPER)}</g>
<g fill="${BRAND_INK}" font-family="Microsoft JhengHei, Noto Sans CJK TC, sans-serif">
<text x="408" y="272" font-size="76" font-weight="700">每日讀經</text>
<text x="410" y="329" font-size="29" font-weight="500">BibleDaily</text>
<text x="410" y="407" font-size="29" fill="#5C5C5C">一天一點，讓話語走進生活。</text>
</g></svg>\n`;
await writeFile('assets/brand-open-graph.svg', og);
await sharp(Buffer.from(og)).png({ compressionLevel: 9 }).toFile('web/og.png');
console.log(`Exported ${outputs.length} opaque application icons, vector sources, transparent symbol and social preview.`);
