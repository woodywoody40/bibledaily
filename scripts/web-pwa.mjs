import { readFile, writeFile, copyFile, mkdir, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { buildSeo } from './build-seo.mjs';

const root = process.cwd();
const dist = path.join(root, 'dist');
const web = path.join(root, 'web');
const distIcons = path.join(dist, 'icons');

if (!existsSync(path.join(dist, 'index.html'))) {
    console.error('dist/index.html not found. Run `npx expo export --platform web` first.');
    process.exit(1);
}

await mkdir(distIcons, { recursive: true });

const iconFiles = (await readdir(path.join(web, 'icons'))).filter((name) => name.endsWith('.png'));
const iconUrls = new Map();
for (const name of iconFiles) {
    const source = path.join(web, 'icons', name);
    await copyFile(source, path.join(distIcons, name));
    const digest = createHash('sha256').update(await readFile(source)).digest('hex').slice(0, 12);
    const versionedName = `${path.parse(name).name}-${digest}.png`;
    await copyFile(source, path.join(distIcons, versionedName));
    iconUrls.set(`/icons/${name}`, `/icons/${versionedName}`);
}
const touchSource = path.join(web, 'icons', 'apple-touch-icon.png');
const touchBytes = await readFile(touchSource);
if (touchBytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' || touchBytes.readUInt32BE(16) !== 180 || touchBytes.readUInt32BE(20) !== 180) {
    throw new Error('The iOS home-screen icon must be a real 180x180 PNG');
}
const touchVersion = createHash('sha256').update(touchBytes).digest('hex').slice(0, 12);
const appleIconPath = `/apple-touch-icon-${touchVersion}.png`;
const appleIconAliases = ['/apple-touch-icon.png', '/apple-touch-icon-precomposed.png', '/apple-touch-icon-180x180.png'];
for (const iconPath of [...appleIconAliases, appleIconPath]) await copyFile(touchSource, path.join(dist, iconPath.slice(1)));
const manifest = JSON.parse(await readFile(path.join(web, 'manifest.webmanifest'), 'utf8'));
const versionIcon = icon => ({ ...icon, src: iconUrls.get(icon.src) ?? icon.src });
manifest.icons = manifest.icons.map(versionIcon);
manifest.shortcuts = manifest.shortcuts.map(shortcut => ({ ...shortcut, icons: shortcut.icons.map(versionIcon) }));
const manifestBody = `${JSON.stringify(manifest, null, 2)}\n`;
const manifestVersion = createHash('sha256').update(manifestBody).digest('hex').slice(0, 12);
const manifestPath = `/manifest.webmanifest?v=${manifestVersion}`;
await writeFile(path.join(dist, 'manifest.webmanifest'), manifestBody);
await copyFile(path.join(web, 'og.png'), path.join(dist, 'og.png'));
const ogVersion = createHash('sha256').update(await readFile(path.join(web, 'og.png'))).digest('hex').slice(0, 12);
const ogImagePath = `/og-${ogVersion}.png`;
await copyFile(path.join(web, 'og.png'), path.join(dist, ogImagePath.slice(1)));
await mkdir(path.join(dist, 'screenshots'), { recursive: true });
for (const name of await readdir(path.join(web, 'screenshots'))) {
    await copyFile(path.join(web, 'screenshots', name), path.join(dist, 'screenshots', name));
}

let html = await readFile(path.join(dist, 'index.html'), 'utf8');

// Expo writes its own theme-color/description from app.json. Remove the
// generated copies so the PWA head only contains one canonical set.
html = html.replace(/\n?\s*<meta name="theme-color"[^>]*>/gi, '');
html = html.replace(/\n?\s*<meta name="description"[^>]*>/gi, '');
// Keep one explicit, content-versioned favicon instead of competing with Expo's ICO link.
html = html.replace(/\n?\s*<link\b[^>]*rel=["'](?:shortcut\s+)?icon["'][^>]*\/?>/gi, '');
html = html.replace(/httpEquiv=/g, 'http-equiv=');
html = html.replace(/<!-- pwa:head -->[\s\S]*?<!-- \/pwa:head -->\s*/g, '');
html = html.replace(/<!-- pwa:register -->[\s\S]*?<!-- \/pwa:register -->\s*/g, '');

const scriptMatch = html.match(/<script[^>]+src="([^"]+)"/);
const entryScript = scriptMatch && scriptMatch[1].startsWith('/') ? scriptMatch[1] : null;
const webBundlePath = path.join(dist, '_expo/static/js/web');
const bibleChunks = (await readdir(webBundlePath)).filter(name => name.startsWith('bibleSearch-') && name.endsWith('.js'));
const exportedAssets = await readdir(path.join(dist, 'assets'), { recursive: true });
const editorialFiles = exportedAssets.filter(name => /(?:^|[\\/])editorial[\\/].+\.jpg$/.test(name));
const installIconAssets = exportedAssets.filter(name => /(?:^|[\\/])apple-touch-icon[^\\/]*\.png$/.test(name));
const precache = [
    '/',
    '/index.html',
    '/manifest.webmanifest',
    manifestPath,
    '/favicon.ico',
    ...iconFiles.map((name) => `/icons/${name}`),
    ...iconUrls.values(),
    appleIconPath, ...appleIconAliases,
    ...installIconAssets.map(name => `/assets/${name.replaceAll('\\', '/')}`),
    ...(entryScript ? [entryScript] : []),
    // Retain the complete lookup index for offline days, without executing it on startup.
    ...bibleChunks.map(name => `/_expo/static/js/web/${name}`),
    // Theme photographs should remain available when changing appearance offline.
    ...editorialFiles.map(name => `/assets/${name.replaceAll('\\', '/')}`),
];

const version = `bibledaily-${Date.now()}`;
const swTemplate = await readFile(path.join(web, 'sw.template.js'), 'utf8');
const sw = swTemplate
    .replace('__VERSION__', version)
    .replace('__PRECACHE__', JSON.stringify(precache, null, 2));
await writeFile(path.join(dist, 'sw.js'), sw, 'utf8');

html = html.replace('<html lang="en">', '<html lang="zh-Hant">');
html = html.replace(
    /<meta name="viewport" content="[^"]*"\s*\/?>/i,
    '<meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover" />',
);

const headTags = [
    '<meta name="theme-color" content="#FAF7F2" />',
    '<meta name="color-scheme" content="light dark" />',
    '<meta name="mobile-web-app-capable" content="yes" />',
    '<meta name="apple-mobile-web-app-capable" content="yes" />',
    '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />',
    '<meta name="apple-mobile-web-app-title" content="每日讀經" />',
    '<meta name="format-detection" content="telephone=no" />',
    `<link rel="manifest" href="${manifestPath}" />`,
    `<link rel="apple-touch-icon" sizes="180x180" type="image/png" href="${appleIconPath}" />`,
    `<link rel="icon" type="image/png" sizes="64x64" href="${iconUrls.get('/icons/favicon-64.png')}" />`,
];

const shellStyles = `<style id="pwa-shell">
      html, body { background: #F0EBE2; }
      body {
        -webkit-tap-highlight-color: transparent;
        overscroll-behavior-y: none;
        text-rendering: optimizeLegibility;
        -webkit-font-smoothing: antialiased;
      }
      #root {
        width: 100%;
        max-width: 640px;
        margin: 0 auto;
      }
      @media (max-width: 640px) {
        #root { max-width: none; }
      }
      @media (min-width: 641px) {
        #root { box-shadow: 0 0 0 1px rgba(48,53,47,0.06); }
      }
      button, a, [role="button"], input, textarea, select { touch-action: manipulation; }
      input, textarea, select { font-size: 16px; }
    </style>`;

const extraHead = `${headTags.join('\n    ')}\n    ${shellStyles}`;

html = html.replace(
    '</head>',
    `  <!-- pwa:head -->\n    ${extraHead}\n  <!-- /pwa:head -->\n  </head>`,
);

const registerScript = `<script id="pwa-register">
      if ('serviceWorker' in navigator) {
        window.addEventListener('load', function () {
          navigator.serviceWorker.register('/sw.js').catch(function () {});
        });
      }
    </script>`;
html = html.replace(
    '</body>',
    `  <!-- pwa:register -->\n  ${registerScript}\n  <!-- /pwa:register -->\n</body>`,
);

await writeFile(path.join(dist, 'index.html'), html, 'utf8');
await writeFile(
    path.join(dist, '_headers'),
    [
        '/*',
        '  X-Content-Type-Options: nosniff',
        '  Referrer-Policy: strict-origin-when-cross-origin',
        '  Permissions-Policy: camera=(), microphone=(), geolocation=()',
        '  X-Frame-Options: SAMEORIGIN',
        '  Cross-Origin-Opener-Policy: same-origin-allow-popups',
        '/sw.js',
        '  Cache-Control: no-cache',
        '/manifest.webmanifest',
        '  Cache-Control: public, max-age=3600',
        ...appleIconAliases.flatMap(iconPath => [iconPath, '  Cache-Control: public, max-age=0, must-revalidate']),
        appleIconPath,
        '  Cache-Control: public, max-age=31536000, immutable',
        '/og.png',
        '  Cache-Control: public, max-age=86400',
        ogImagePath,
        '  Cache-Control: public, max-age=31536000, immutable',
        '/screenshots/*',
        '  Cache-Control: public, max-age=31536000, immutable',
        '/_expo/static/*',
        '  Cache-Control: public, max-age=31536000, immutable',
        '/assets/*',
        '  Cache-Control: public, max-age=31536000, immutable',
        '/reading-days/*',
        '  Cache-Control: public, max-age=31536000, immutable',
        '/icons/*',
        '  Cache-Control: public, max-age=31536000, immutable',
        '',
    ].join('\n'),
    'utf8',
);

await buildSeo({root,dist,baseHtml:html,ogImagePath,appleIconPath,manifestPath,faviconPath:iconUrls.get('/icons/favicon-64.png')});
console.log(`PWA build ready in dist/ (${version})`);
console.log(`Precached ${precache.length} shell files.`);
