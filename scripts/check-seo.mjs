import {readFile,stat,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';

const root=process.cwd(),dist=path.join(root,'dist');
const manifest=JSON.parse(await readFile(path.join(dist,'seo-manifest.json'),'utf8'));
const errors=[];
let links=0,structuredData=0;
const titles=new Set(),incoming=new Map(manifest.pages.map(p=>[p.path,0]));
const fileCache=new Map();
const read=async file=>{if(!fileCache.has(file))fileCache.set(file,await readFile(file,'utf8'));return fileCache.get(file);};
const attrs=text=>Object.fromEntries([...text.matchAll(/([\w:-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));
const tags=(html,name)=>[...html.matchAll(new RegExp(`<${name}\\b([^>]*?)>`,'g'))].map(m=>attrs(m[1]));
const decode=s=>s.replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
const fail=(route,message)=>errors.push(`${route}: ${message}`);
async function resolveTarget(pathname){
 const decoded=decodeURIComponent(pathname);
 let file=path.resolve(dist,'.'+decoded);
 if(file!==dist&&!file.startsWith(dist+path.sep))return null;
 try {const s=await stat(file);if(s.isDirectory())file=path.join(file,'index.html');else if(s.isFile())return file;await stat(file);return file;}catch{}
 try{await stat(file+'.html');return file+'.html';}catch{return null;}
}

for(const page of manifest.pages){
 const html=await read(path.join(dist,page.file));
 const meta=tags(html,'meta'),canonical=tags(html,'link').filter(a=>a.rel==='canonical');
 const titleMatches=[...html.matchAll(/<title>(.*?)<\/title>/gs)];
 if(titleMatches.length!==1||decode(titleMatches[0][1])!==page.title)fail(page.path,'missing, duplicate or incorrect title');
 if(titles.has(page.title))fail(page.path,'duplicate title');titles.add(page.title);
 const descriptions=meta.filter(a=>a.name==='description');
 if(descriptions.length!==1||decode(descriptions[0].content||'')!==page.description)fail(page.path,'missing, duplicate or incorrect description');
 if([...page.description].length>180)fail(page.path,'description exceeds 180 characters');
 if(canonical.length!==1||canonical[0].href!==page.url)fail(page.path,'canonical is not the exact public URL');
 if(!meta.some(a=>a.name==='robots'&&!a.content.includes('noindex')&&a.content.includes('index')))fail(page.path,'public page must be indexable');
 if((html.match(/<h1\b/g)||[]).length!==1)fail(page.path,'must contain exactly one H1 in initial HTML');
 if(!html.includes('<html lang="zh-Hant">'))fail(page.path,'incorrect document language');
 if(!meta.some(a=>a.name==='viewport'&&a.content.includes('width=device-width')))fail(page.path,'viewport missing');
 for(const [attribute,key,value] of [['property','og:url',page.url],['property','og:title',page.title],['property','og:description',page.description],['name','twitter:title',page.title],['name','twitter:description',page.description]]){
  const values=meta.filter(a=>a[attribute]===key);if(values.length!==1||decode(values[0].content)!==value)fail(page.path,`incorrect ${key}`);
 }
 for(const key of ['og:image','og:image:alt','og:image:width','og:image:height'])if(!meta.some(a=>a.property===key&&a.content))fail(page.path,`${key} missing`);
 if(!meta.some(a=>a.name==='twitter:card'&&a.content==='summary_large_image'))fail(page.path,'Twitter card missing');
 const schemas=[...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
 if(schemas.length!==1)fail(page.path,'one coherent JSON-LD graph required');
 for(const match of schemas){
  try{
   const schema=JSON.parse(match[1]);structuredData++;
   if(schema['@context']!=='https://schema.org')fail(page.path,'invalid JSON-LD context');
   if(!schema['@graph'].some(n=>n['@type']==='WebPage'&&n.url===page.url))fail(page.path,'WebPage schema URL mismatch');
   if(/"aggregateRating"|"review"/.test(match[1]))fail(page.path,'unexpected rating or review claims');
   for(const n of schema['@graph'].filter(n=>n['@type']==='BreadcrumbList')){
    n.itemListElement.forEach((v,i)=>{if(v.position!==i+1||!v.name||!v.item.startsWith(manifest.origin+'/'))fail(page.path,'invalid breadcrumb');});
   }
  }catch(error){fail(page.path,`invalid structured data: ${error.message}`);}
 }
 // Public reading HTML stays usable without JS; only standalone detection and SW setup are optional.
 if(page.kind!=='app'&&tags(html,'script').some(a=>a.type!=='application/ld+json'&&(a.src||!['pwa-display-mode','pwa-register'].includes(a.id))))fail(page.path,'public reading pages must not load a runtime bundle');
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 if(new Set(ids).size!==ids.length)fail(page.path,'duplicate element ID');
 for(const m of html.matchAll(/<(a|img|link|script)\b([^>]*?)>/g)){
  const a=attrs(m[2]),href=a.href||a.src;
  if(m[1]==='img'&&(!('alt'in a)||!a.width||!a.height))fail(page.path,'image must have alt and intrinsic dimensions');
  if(!href||/^(mailto:|tel:|data:)/.test(href))continue;
  const url=new URL(decode(href),page.url);
  if(url.origin!==manifest.origin)continue;
  links++;
  const target=await resolveTarget(url.pathname);
  if(!target){fail(page.path,`broken local resource ${href}`);continue;}
  if(m[1]==='a'&&incoming.has(url.pathname)&&url.pathname!==page.path)incoming.set(url.pathname,incoming.get(url.pathname)+1);
  if(url.hash&&target.endsWith('.html')){
   const targetHtml=target===path.join(dist,page.file)?html:await read(target);
   if(!targetHtml.includes(`id="${decodeURIComponent(url.hash.slice(1))}"`))fail(page.path,`missing anchor ${href}`);
  }
 }
 if(page.path.startsWith('/scripture/')&&page.path.split('/').length===5){
  const expected=manifest.catalog.find(c=>c.path===page.path);
  if(!expected||(html.match(/class="verse"/g)||[]).length!==expected.verses)fail(page.path,'chapter has missing or truncated verses');
  if(!html.includes('aria-label="章節導覽"'))fail(page.path,'chapter navigation missing');
 }
}
for(const [route,count] of incoming)if(count===0)fail(route,'orphan page: no incoming public link');
for(const route of manifest.privateRoutes){
 const html=await read(path.join(dist,route.slice(1)+'.html'));
 if(!tags(html,'meta').some(a=>a.name==='robots'&&a.content==='noindex,follow'))fail(route,'private route noindex missing');
 if(tags(html,'link').find(a=>a.rel==='canonical')?.href!==manifest.origin+route)fail(route,'private route canonical points to another page');
}
const sitemap=await read(path.join(dist,'sitemap.xml'));
const urls=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>decode(m[1]));
if(!sitemap.startsWith('<?xml')||!sitemap.includes('http://www.sitemaps.org/schemas/sitemap/0.9'))fail('/sitemap.xml','invalid XML declaration/namespace');
if(urls.length!==manifest.pages.length||new Set(urls).size!==urls.length)fail('/sitemap.xml','missing or duplicate pages');
for(const p of manifest.pages)if(!urls.includes(p.url))fail('/sitemap.xml',`missing ${p.path}`);
if(urls.some(u=>manifest.privateRoutes.includes(new URL(u).pathname)))fail('/sitemap.xml','contains private app route');
const robots=await read(path.join(dist,'robots.txt'));
if(!robots.includes(`Sitemap: ${manifest.origin}/sitemap.xml`)||/^Disallow:\s*\/$/m.test(robots))fail('/robots.txt','sitemap missing or whole site blocked');
if(/Disallow:\s*\/(?:_expo|assets|seo-assets)/.test(robots))fail('/robots.txt','rendering assets blocked');
const verification=await readFile(path.join(dist,manifest.verification.path));
const original=await readFile(path.join(root,'web',manifest.verification.path));
const rewritten=await readFile(path.join(dist,manifest.verification.target));
if(!verification.equals(original)||!rewritten.equals(original))fail(manifest.verification.path,'verification bytes differ from user file');
const redirects=await read(path.join(dist,'_redirects'));
if(!redirects.includes(`${manifest.verification.path} ${manifest.verification.target} 200`))fail(manifest.verification.path,'direct 200 verification rewrite missing');
if(/^\/\*\s/m.test(redirects))fail('/_redirects','global SPA rewrite would hide real 404s');
const notFound=await read(path.join(dist,'404.html'));
if(!notFound.includes('noindex,follow')||notFound.includes('/_expo/static/js'))fail('/404.html','404 must be noindex and independent of app JS');
const rootHtml=await read(path.join(dist,'index.html'));
const og=tags(rootHtml,'meta').find(m=>m.property==='og:image').content;
const ogBytes=await readFile(path.join(dist,new URL(og).pathname));
if(ogBytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||ogBytes.readUInt32BE(16)!==1200||ogBytes.readUInt32BE(20)!==630)fail('/','OG must be a real 1200x630 PNG');
for(const m of tags(rootHtml,'link').filter(a=>a.rel==='icon'||a.rel==='apple-touch-icon')){
 const bytes=await readFile(path.join(dist,m.href));
 if(!m.href.includes(createHash('sha256').update(bytes).digest('hex').slice(0,12)))fail('/','icon filename must match content version');
}
if(manifest.books!==66||manifest.chapters!==1189||manifest.verses!==31103)fail('/scripture/','incomplete scripture corpus');
const report={checkedAt:new Date().toISOString(),pages:manifest.pages.length,privateRoutes:manifest.privateRoutes.length,chapters:manifest.chapters,verses:manifest.verses,internalReferences:links,structuredData,failures:errors};
await mkdir(path.join(root,'artifacts/seo/2026-10-31'),{recursive:true});
await writeFile(path.join(root,'artifacts/seo/2026-10-31/build-audit.json'),JSON.stringify(report,null,2));
console.log(`${report.pages} public pages, ${report.privateRoutes} private app routes, ${links} local references, ${structuredData} JSON-LD graphs checked.`);
console.log(`${manifest.chapters} chapters / ${manifest.verses} verses; sitemap, icons, verification and 404 coverage checked.`);
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}else console.log('All build SEO checks passed.');
