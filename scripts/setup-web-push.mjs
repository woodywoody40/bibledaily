// Create the VAPID key once; never write its private half into the checkout or logs.
import { spawn } from 'node:child_process';
const cli = process.platform === 'win32' ? 'npx.cmd' : 'npx';
function wrangler(args, input) {
    return new Promise((resolve, reject) => {
        const process = spawn(cli, ['--no-install', 'wrangler', ...args, '--config', 'backend/wrangler.toml'], { shell: true, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
        let output = ''; process.stdout.on('data', data => output += data); process.stderr.on('data', data => output += data);
        process.on('error', reject); process.on('close', code => code === 0 ? resolve(output) : reject(new Error('Wrangler failed; check account permissions.')));
        process.stdin.end(input);
    });
}
const existing = JSON.parse(await wrangler(['secret', 'list']));
if (existing.some(item => item.name === 'WEB_PUSH_KEYS')) {
    console.log('Existing VAPID key preserved.');
} else {
    const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const privateJwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
    const publicKey = Buffer.from(await crypto.subtle.exportKey('raw', pair.publicKey)).toString('base64url');
    await wrangler(['secret', 'put', 'WEB_PUSH_KEYS'], JSON.stringify({ subject: 'https://bibledaily.pages.dev', publicKey, privateKey: privateJwk.d }));
    console.log('VAPID key stored in the Worker secret; no private key file created.');
}
