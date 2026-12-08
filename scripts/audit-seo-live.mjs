import {writeFile,mkdir,readFile} from 'node:fs/promises';
import path from 'node:path';
const base=new URL(process.argv[2]||'https://bibledaily.pages.dev');
const baseline=process.argv.includes('--baseline');
const reportFile=process.argv.find(v=>v.startsWith('--out='))?.slice(6)||'artifacts/seo/2026-10-31/live-audit.json';
const routes=baseline?['/','/read','/bible','/team','/install','/robots.txt','/sitemap.xml','/this-page-does-not-exist-seo-audit']:
 ['/', '/about/','/guides/','/guides/install/','/guides/teams/','/reading-plan/','/scripture/','/scripture/gen/','/scripture/gen/1/','/scripture/psa/23/','/scripture/joh/3/','/scripture/rev/22/','/read','/read?day=4','/bible','/team','/profile','/auth','/install','/robots.txt','/sitemap.xml','/googlef2df60fb1691b8ee.html','/this-page-does-not-exist-seo-audit','/scripture/gen/51/','/missing-image-seo-audit.png'];
const items=[];
for(let i=0;i<routes.length;i+=5){
 const batch=await Promise.all(routes.slice(i,i+5).map(async route=>{
  const r=await fetch(new URL(route,base),{redirect:'manual',signal:AbortSignal.timeout(30000)});
  const body=await r.text();
  return {route,status:r.status,location:r.headers.get('location'),type:r.headers.get('content-type'),robotsHeader:r.headers.get('x-robots-tag'),title:body.match(/<title>(.*?)<\/title>/s)?.[1],canonical:body.match(/<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"/)?.[1],robotsMeta:body.match(/<meta\b[^>]*name="robots"[^>]*content="([^"]+)"/)?.[1],h1:(body.match(/<h1\b/g)||[]).length,bodyBytes:Buffer.byteLength(body),bodyText:body.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().slice(-320),...(route.endsWith('1691b8ee.html')?{verification:body.trim()}:{}),...(route==='/sitemap.xml'?{sitemapEntries:(body.match(/<loc>/g)||[]).length}:{}),...(route==='/robots.txt'?{robotsBody:body.trim()}:{}),...(route.includes('/scripture/')?{hasVerse:body.includes('class="verse"')}: {})};
 }));items.push(...batch);
}
const failures=[];
const aliases=[];
if(!baseline){
 for(const [route,target] of [['/index.html?utm_source=seo-check','/?utm_source=seo-check'],['/about?utm_source=seo-check','/about/?utm_source=seo-check'],['/scripture/psa/23?utm_source=seo-check','/scripture/psa/23/?utm_source=seo-check'],['/read/?day=4','/read?day=4']]){
  const response=await fetch(new URL(route,base),{redirect:'manual',signal:AbortSignal.timeout(30000)});
  const location=response.headers.get('location');
  const actual=location?new URL(location,base):null;
  const ok=[301,308].includes(response.status)&&actual?.pathname+actual?.search===target;
  aliases.push({route,target,status:response.status,location,ok});
  if(!ok)failures.push(`${route}: expected permanent redirect to ${target}, got ${response.status} ${location}`);
 }
}
if(!baseline){for(const r of items){
 const missing=r.route.includes('does-not-exist')||r.route.includes('missing-image')||r.route==='/scripture/gen/51/';
 if(missing){if(r.status!==404)failures.push(`${r.route}: expected real 404, got ${r.status}`);continue;}
 if(r.status!==200)failures.push(`${r.route}: expected 200, got ${r.status}`);
 if(r.route.endsWith('1691b8ee.html')&&r.verification!=='google-site-verification: googlef2df60fb1691b8ee.html')failures.push('Google verification content mismatch');
 if(r.route==='/sitemap.xml'&&r.sitemapEntries<1200)failures.push('Sitemap is incomplete');
 if(r.route==='/robots.txt'&&!r.robotsBody.includes('Sitemap: https://bibledaily.pages.dev/sitemap.xml'))failures.push('robots sitemap directive missing');
 if(['/read','/read?day=4','/bible','/team','/profile','/auth'].includes(r.route)&&!`${r.robotsHeader} ${r.robotsMeta}`.includes('noindex'))failures.push(`${r.route}: missing noindex`);
 if(r.route.startsWith('/scripture/')&&r.route.split('/').length===5&&!r.hasVerse)failures.push(`${r.route}: no server-rendered scripture`);
 if(['/', '/about/','/guides/','/guides/install/','/guides/teams/','/reading-plan/','/scripture/','/scripture/gen/','/scripture/gen/1/','/scripture/psa/23/','/scripture/joh/3/','/scripture/rev/22/'].includes(r.route)){
  if(r.canonical!==`https://bibledaily.pages.dev${r.route}`)failures.push(`${r.route}: canonical mismatch`);
  if(r.robotsMeta?.includes('noindex'))failures.push(`${r.route}: public page has noindex meta`);
  if(base.hostname==='bibledaily.pages.dev'&&r.robotsHeader?.includes('noindex'))failures.push(`${r.route}: production public page has noindex header`);
 }
 }}
await mkdir(path.dirname(reportFile),{recursive:true});
await writeFile(reportFile,JSON.stringify({base:base.origin,checkedAt:new Date().toISOString(),baseline,items,aliases,failures},null,2));
for(const r of items)console.log(`${r.status} ${r.route}${r.location?' → '+r.location:''}${r.title?' | '+r.title:''}`);
console.log(`${items.length} routes + ${aliases.length} canonical redirects; ${failures.length} failures. ${reportFile}`);
if(failures.length){console.error(failures.join('\n'));process.exitCode=1;}
