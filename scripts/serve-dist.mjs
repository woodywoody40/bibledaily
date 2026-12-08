import { createReadStream, existsSync, statSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';

const root = path.resolve(process.cwd(), 'dist');
const port = Number(process.argv[2] || process.env.PORT || 3000);
const types = {
    '.css': 'text/css; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
    '.ico': 'image/x-icon',
    '.jpg': 'image/jpeg',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.xml': 'application/xml; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.webmanifest': 'application/manifest+json; charset=utf-8',
    '.webp': 'image/webp',
    '.woff2': 'font/woff2',
};

const redirects = existsSync(path.join(root, '_redirects')) ? readFileSync(path.join(root, '_redirects'), 'utf8').split('\n').map(l => l.trim().split(/\s+/)).filter(v => v.length === 3 && !v[0].startsWith('#')) : [];
const headerBlocks = [];
if (existsSync(path.join(root, '_headers'))) {
    for (const line of readFileSync(path.join(root, '_headers'), 'utf8').split('\n')) {
        if (!line.trim() || line.startsWith('#')) continue;
        if (!/^\s/.test(line)) headerBlocks.push({ pattern: line.trim(), headers: {} });
        else if (headerBlocks.length) { const at = line.indexOf(':'); if (at > 0) headerBlocks.at(-1).headers[line.slice(0, at).trim()] = line.slice(at + 1).trim(); }
    }
}
const matches = (pattern, pathname) => pattern.endsWith('*') ? pathname.startsWith(pattern.slice(0, -1)) : pathname === pattern;
const isFile = file => existsSync(file) && statSync(file).isFile();
function resolveFile(pathname) {
    const file = path.resolve(root, '.' + pathname);
    if (file !== root && !file.startsWith(root + path.sep)) return null;
    if (isFile(file)) return file;
    if (existsSync(file) && statSync(file).isDirectory() && isFile(path.join(file, 'index.html'))) return path.join(file, 'index.html');
    if (isFile(file + '.html')) return file + '.html';
    return null;
}

createServer((req, res) => {
    let url;
    try { url = new URL(req.url || '/', 'http://localhost'); decodeURIComponent(url.pathname); }
    catch { res.writeHead(400); res.end('Bad request'); return; }
    const pathname = decodeURIComponent(url.pathname);
    const rule = redirects.find(v => v[0] === pathname);
    if (rule && Number(rule[2]) !== 200) { res.writeHead(Number(rule[2]), { Location: rule[1] + (rule[1].includes('?') ? '' : url.search) }); res.end(); return; }
    const target = rule ? rule[1] : pathname;
    let file = resolveFile(target);
    const status = file ? 200 : 404;
    if (!rule && file && file.endsWith(path.sep + 'index.html') && pathname !== '/' && !pathname.endsWith('/')) { res.writeHead(301, { Location: pathname + '/' + url.search }); res.end(); return; }
    if (!rule && file && pathname.endsWith('.html')) { res.writeHead(301, { Location: (pathname.endsWith('/index.html') ? pathname.slice(0, -10) : pathname.slice(0, -5)) + url.search }); res.end(); return; }
    if (!file) file = path.join(root, '404.html');
    const ext = path.extname(file).toLowerCase();
    const headers = {
        'Content-Type': types[ext] || 'application/octet-stream',
        'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
    };
    for (const block of headerBlocks) if (matches(block.pattern, pathname) || matches(block.pattern, target)) Object.assign(headers, block.headers);
    res.writeHead(status, headers);
    if (req.method === 'HEAD') res.end();
    else createReadStream(file).pipe(res);
}).listen(port, () => {
    console.log(`Serving dist/ at http://localhost:${port}`);
});
