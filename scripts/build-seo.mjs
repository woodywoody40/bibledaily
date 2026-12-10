import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {OT_BOOKS,NT_BOOKS} from '../src/constants/bibleBooks.ts';
import {guides} from '../web/seo/guides.mjs';

export const escapeHtml=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clip=(s,n)=>[...s].slice(0,n).join('');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex').slice(0,12);
const jsonLd=value=>JSON.stringify(value).replaceAll('<','\\u003c');
const require=createRequire(import.meta.url);

export async function buildSeo({root=process.cwd(),dist=path.join(root,'dist'),baseHtml,registerScript,ogImagePath,appleIconPath,manifestPath,faviconPath}){
 const site=JSON.parse(await readFile(path.join(root,'src/constants/seo.json'),'utf8'));
 const origin=site.origin;
 const absolute=route=>new URL(route,origin).href;
 const pages=[];
 const books=[...OT_BOOKS,...NT_BOOKS].map((b,i)=>({...b,slug:b.abbr.toLowerCase(),testament:i<OT_BOOKS.length?'舊約':'新約'}));
 if(books.length!==66||books.reduce((n,b)=>n+b.chapters,0)!==1189)throw Error('Bible catalog must have 66 books and 1189 chapters');
 const assetsDir=path.join(dist,'seo-assets');await mkdir(assetsDir,{recursive:true});
 async function asset(source,stem,ext){const bytes=await readFile(path.join(root,source));const url=`/seo-assets/${stem}-${digest(bytes)}.${ext}`;await writeFile(path.join(dist,url),bytes);return url;}
 const css=await asset('web/seo/site.css','site','css');
 const mark=await asset('assets/brand-symbol.svg','brand','svg');
 const photo=await asset('assets/editorial/quiet-morning.jpg','morning','jpg');
 const iconHead=`<link rel="icon" type="image/png" sizes="64x64" href="${faviconPath}"><link rel="apple-touch-icon" type="image/png" sizes="180x180" href="${appleIconPath}"><link rel="manifest" href="${manifestPath}">`;
 const standaloneHead='<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="每日讀經"><script id="pwa-display-mode">if (navigator.standalone === true) document.documentElement.classList.add("pwa-standalone");</script>';
 const pwaNav='<nav class="pwa-bottom-nav" aria-label="App 底部導覽"><div><a href="/">首頁</a><a href="/read">閱讀</a><a href="/team">小隊</a><a href="/bible">查經</a><a href="/profile">設定</a></div></nav>';
 const appSchema={"@type":"WebApplication","@id":`${origin}/#app`,name:site.name,url:`${origin}/`,description:site.description,inLanguage:site.language,applicationCategory:'ReferenceApplication',operatingSystem:'iOS, Android, Windows, macOS',featureList:['365 天讀經計畫','經文字級調整與好讀模式','裝置中文語音朗讀','讀經小隊','閱讀位置保存','已下載經文離線閱讀','自願訂閱每日提醒']};
 const website={"@type":"WebSite","@id":`${origin}/#website`,name:site.name,url:`${origin}/`,inLanguage:site.language};
 const graph=(route,title,description,breadcrumbs=[],extra=[])=>({"@context":"https://schema.org","@graph":[website,...extra,{"@type":"WebPage","@id":`${absolute(route)}#webpage`,url:absolute(route),name:title,description,inLanguage:site.language,isPartOf:{"@id":website['@id']}},...(breadcrumbs.length?[{"@type":"BreadcrumbList",itemListElement:breadcrumbs.map((c,i)=>({"@type":"ListItem",position:i+1,name:c[0],item:absolute(c[1])}))}]:[])]});
 const head=({route,title,description,index=true,schema})=>`<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<meta name="robots" content="${index?'index,follow,max-image-preview:large':'noindex,follow'}">
<link rel="canonical" href="${absolute(route)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="${site.name}"><meta property="og:locale" content="${site.locale}"><meta property="og:url" content="${absolute(route)}"><meta property="og:title" content="${escapeHtml(title)}"><meta property="og:description" content="${escapeHtml(description)}"><meta property="og:image" content="${absolute(ogImagePath)}"><meta property="og:image:secure_url" content="${absolute(ogImagePath)}"><meta property="og:image:type" content="image/png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="每日讀經 BibleDaily，晨光聖經標誌與每日閱讀計畫。">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escapeHtml(title)}"><meta name="twitter:description" content="${escapeHtml(description)}"><meta name="twitter:image" content="${absolute(ogImagePath)}"><meta name="twitter:image:alt" content="每日讀經 BibleDaily，晨光聖經標誌與每日閱讀計畫。">
<script id="seo-structured-data" type="application/ld+json">${jsonLd(schema||graph(route,title,description))}</script>`;
 const header=`<a class="skip" href="#content">跳到主要內容</a><header class="site-header"><a class="brand" href="/about/"><img src="${mark}" width="32" height="32" alt=""><span>每日讀經</span></a><nav class="site-nav" aria-label="主要導覽"><a href="/scripture/">和合本聖經</a><a href="/reading-plan/">讀經計畫</a><a href="/guides/">使用指南</a><a class="open-app" href="/">開啟每日讀經</a></nav></header>`;
 const footer=`<footer class="site-footer"><nav class="footer-links" aria-label="頁尾導覽"><a href="/about/">關於每日讀經</a><a href="/scripture/">聖經目錄</a><a href="/reading-plan/">365 天讀經計畫</a><a href="/guides/install/">加入手機主畫面</a><a href="/guides/">使用指南</a></nav><p>每日讀經 BibleDaily · 把今天，留一點給神。<br>經文譯本：和合本；文字沿用應用的經文資料。</p></footer>`;
 const crumbs=items=>`<nav aria-label="麵包屑"><ol class="breadcrumbs">${items.map(([name,url],i)=>`<li>${i===items.length-1?`<span aria-current="page">${escapeHtml(name)}</span>`:`<a href="${url}">${escapeHtml(name)}</a>`}</li>`).join('')}</ol></nav>`;
 const action=(label='開始今日閱讀',href='/read')=>`<div class="actions"><a class="button" href="${href}">${label}</a><a class="text-action" href="/guides/install/">加入手機主畫面</a></div>`;
 async function page(route,title,description,body,{breadcrumbs=[['每日讀經','/about/'],[title,route]],wide=false,extra=[],index=true}={}){
  const file=path.join(dist,route==='/'?'index.html':`${route.replace(/^\//,'')}index.html`);
  const schema=graph(route,title,description,breadcrumbs,extra);
  const html=`<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">${head({route,title,description,index,schema})}<meta name="theme-color" content="#FAF7F2" media="(prefers-color-scheme:light)"><meta name="theme-color" content="#202420" media="(prefers-color-scheme:dark)">${iconHead}${standaloneHead}<link rel="stylesheet" href="${css}"></head><body>${header}<main class="layout${wide?' wide':''}" id="content">${crumbs(breadcrumbs)}${body}</main>${footer}${pwaNav}${registerScript}</body></html>`;
  await mkdir(path.dirname(file),{recursive:true});await writeFile(file,html);
  if(index)pages.push({path:route,url:absolute(route),title,description,file:path.relative(dist,file).replaceAll('\\','/'),kind:route.startsWith('/scripture/')?'scripture':'guide'});
 }
 const navLinks=[['和合本聖經','/scripture/'],['365 天讀經計畫','/reading-plan/'],['使用指南','/guides/'],['關於每日讀經','/about/']];
 const startHtml=`<main id="seo-startup" style="padding:32px 24px;color:#3D3A34;background:#FAF7F2;font:18px/1.85 -apple-system,BlinkMacSystemFont,'Microsoft JhengHei',sans-serif;min-height:100vh"><p>每日讀經 BibleDaily</p><h1 style="font-size:28px;line-height:1.5">把今天，留一點給神。</h1><p>繁體中文和合本聖經、365 天讀經計畫、字級調整、一鍵聽經與讀經小隊，陪你慢慢讀、日日累積。</p><p><a href="/read" style="color:#526B5B">開始今日閱讀</a></p><nav aria-label="公開閱讀資源">${navLinks.map(([label,url])=>`<p><a style="color:#526B5B" href="${url}">${label}</a></p>`).join('')}</nav><noscript><p>完整讀經應用需要 JavaScript。你也可以直接開啟上方聖經目錄，閱讀不需 JavaScript 的公開經文頁面。</p></noscript></main>`;
 // Keep the same useful initial HTML for every visitor. React replaces it with
 // the actual app when ready; no crawler-specific rendering or hidden keywords.
 let clean=baseHtml.replace(/<title>[\s\S]*?<\/title>/gi,'').replace(/<meta\b[^>]*(?:name|property)=["'](?:description|robots|og:[^"']+|twitter:[^"']+)["'][^>]*>/gi,'').replace(/<link\b(?=[^>]*rel=["']canonical["'])[^>]*>/gi,'').replace(/<script\b[^>]*id="seo-structured-data"[^>]*>[\s\S]*?<\/script>/gi,'');
 for(const meta of site.appRoutes){
  let html=clean.replace('</head>',`${head({route:meta.path,...meta,schema:graph(meta.path,meta.title,meta.description,[],meta.index?[appSchema]:[])})}</head>`);
  html=html.replace(/<div id="root">[\s\S]*?<\/div>/,`<div id="root">${meta.path==='/'?startHtml:`<noscript><main style="padding:32px;font-family:system-ui;line-height:1.8"><h1>${escapeHtml(meta.title)}</h1><p>${escapeHtml(meta.description)}本頁應用功能需要 JavaScript。</p><a href="/guides/">查看使用指南</a></main></noscript>`}</div>`);
  const file=meta.path==='/'?path.join(dist,'index.html'):path.join(dist,`${meta.path.slice(1)}.html`);
  await writeFile(file,html);
  if(meta.index)pages.push({path:meta.path,url:absolute(meta.path),title:meta.title,description:meta.description,file:path.basename(file),kind:'app'});
 }
 await page('/about/','關於每日讀經 BibleDaily｜讓讀經放進每天的生活',site.description,`<div class="reading-copy"><h1>每天，從一段經文開始。</h1><p class="lead">每日讀經 BibleDaily 以繁體中文和合本聖經，陪你按照自己的步調，慢慢讀、日日累積。</p>${action()}<img class="intro-photo" src="${photo}" width="1280" height="854" alt="窗邊晨光灑在展開的聖經與橄欖枝上" fetchpriority="high"><h2>讓每天打開讀經更容易</h2><ul class="features"><li><h2>365 天的閱讀安排</h2><p>首頁告訴你今天讀什麼，日曆留下每一次完成的紀錄。</p></li><li><h2>看得舒服，也能用聽的</h2><p>調整經文字級或開啟好讀模式；想休息眼睛時，可以使用手機的中文朗讀。</p></li><li><h2>讀到哪裡，下次接著讀</h2><p>這台裝置會保存閱讀位置；準備完成的經文可離線讀。登入 LINE 可同步完成紀錄。</p></li><li><h2>和朋友組成小隊</h2><p>登入後建立團隊或透過邀請碼加入，與朋友分享讀經進度。</p></li><li><h2>留在手機主畫面</h2><p>iPhone 與 Android 都可透過支援的瀏覽器加入主畫面，並自願設定每日提醒。</p></li></ul><h2>先讀一段，或先認識怎麼使用</h2><p><a href="/scripture/psa/23/">閱讀詩篇第 23 篇</a>，也可以查看<a href="/reading-plan/">完整 365 天讀經計畫</a>。</p><p><a href="/guides/">使用指南</a>整理安裝、聽經、離線、小隊與提醒的實際操作。</p></div>`,{extra:[appSchema]});
 await page('/guides/','每日讀經使用指南｜安裝、聽經、離線與小隊','認識 BibleDaily 的實際使用方式：加入手機主畫面、字級與聽經、保存位置、LINE 同步、讀經小隊與每日提醒。',`<h1>每日讀經使用指南</h1><p class="lead">從今天的一段經文開始，其他設定在需要時慢慢認識。</p><ul class="guide-list">${guides.map(g=>`<li><a href="/guides/${g.slug}/">${escapeHtml(g.title)}</a><p>${escapeHtml(g.description)}</p></li>`).join('')}</ul>`);
 for(const g of guides){
  const related=g.related.map(slug=>guides.find(p=>p.slug===slug)).filter(Boolean);
  await page(`/guides/${g.slug}/`,`${g.title}｜每日讀經使用指南`,g.description,`<article class="reading-copy"><h1>${escapeHtml(g.title)}</h1><p class="lead">${escapeHtml(g.intro)}</p>${g.sections.map(s=>`<section><h2>${escapeHtml(s.title)}</h2>${s.steps?`<ol>${s.steps.map(step=>`<li>${escapeHtml(step)}</li>`).join('')}</ol>`:''}${(s.paragraphs||[]).map(p=>`<p>${escapeHtml(p)}</p>`).join('')}</section>`).join('')}${action()}<aside class="related"><h2>接著了解</h2>${related.map(p=>`<a href="/guides/${p.slug}/">${escapeHtml(p.title)}</a>`).join('')}</aside></article>`,{breadcrumbs:[['每日讀經','/about/'],['使用指南','/guides/'],[g.title,`/guides/${g.slug}/`]]});
 }
 const bookLinks=list=>`<ul class="book-list">${list.map(b=>`<li><a href="/scripture/${b.slug}/"><span>${escapeHtml(b.name)}</span><small>${b.chapters} ${b.name==='詩篇'?'篇':'章'}</small></a></li>`).join('')}</ul>`;
 await page('/scripture/','和合本聖經線上閱讀｜舊約、新約書卷目錄','線上閱讀繁體中文和合本聖經，依舊約、新約 66 卷書與 1189 章查閱全文，支援手機閱讀與章節前後切換。',`<h1>和合本聖經線上閱讀</h1><p class="lead">選一卷書，從想讀的章節開始。這裡的公開經文不需登入，也不需 JavaScript。</p><nav class="contents" aria-label="書卷分類"><a href="#old-testament">舊約</a><a href="#new-testament">新約</a><a href="/reading-plan/">按 365 天計畫讀</a></nav><section id="old-testament"><h2>舊約聖經</h2>${bookLinks(books.filter(b=>b.testament==='舊約'))}</section><section id="new-testament"><h2>新約聖經</h2>${bookLinks(books.filter(b=>b.testament==='新約'))}</section>`,{wide:true});
 const search=require('chinese-bible-search');
 const aliases={'哀歌':'耶利米哀歌','腓立比書':'腓利比書','約翰一書':'約翰壹書','約翰二書':'約翰貳書','約翰三書':'約翰參書'};
 let chapterCount=0,verseCount=0;
 const catalog=[];
 for(const [bi,book] of books.entries()){
  const route=`/scripture/${book.slug}/`;
  await page(route,`${book.name}｜和合本聖經章節目錄`,`${book.testament}《${book.name}》和合本全文，共 ${book.chapters} ${book.name==='詩篇'?'篇':'章'}。選擇章節即可閱讀，並可前往每日讀經安排自己的閱讀。`,`<h1>${escapeHtml(book.name)}</h1><p class="lead">${book.testament}聖經 · 和合本 · 共 ${book.chapters} ${book.name==='詩篇'?'篇':'章'}</p><ol class="chapter-list" aria-label="${escapeHtml(book.name)}章節">${Array.from({length:book.chapters},(_,i)=>`<li><a href="${route}${i+1}/" aria-label="${escapeHtml(book.name)}第 ${i+1} ${book.name==='詩篇'?'篇':'章'}">${i+1}</a></li>`).join('')}</ol><div class="chapter-navigation">${bi?`<a href="/scripture/${books[bi-1].slug}/">上一卷：${escapeHtml(books[bi-1].name)}</a>`:'<span></span>'}<a class="book-link" href="/scripture/">全部書卷</a>${bi+1<books.length?`<a href="/scripture/${books[bi+1].slug}/">下一卷：${escapeHtml(books[bi+1].name)}</a>`:'<span></span>'}</div>`,{breadcrumbs:[['每日讀經','/about/'],['和合本聖經','/scripture/'],[book.name,route]]});
  for(let chapter=1;chapter<=book.chapters;chapter++){
   const verses=[];
   search.setOptions({onError:(error,ref)=>{throw Error(`${ref}: ${error}`);},onTitle:()=>{},onTextLine:(prefix,text)=>verses.push({label:prefix.trim(),text:text.trim()})});
   search.indexSearch(`${aliases[book.name]||book.name}${chapter}`);
   if(!verses.length)throw Error(`Missing chapter: ${book.name} ${chapter}`);
   const name=`${book.name}第 ${chapter} ${book.name==='詩篇'?'篇':'章'}`;
   const chapterRoute=`${route}${chapter}/`;
   const description=`${name}和合本全文。${clip(verses.map(v=>v.text).join(''),115)}`;
   const prev=chapter>1?`${route}${chapter-1}/`:bi?`/scripture/${books[bi-1].slug}/${books[bi-1].chapters}/`:null;
   const next=chapter<book.chapters?`${route}${chapter+1}/`:bi+1<books.length?`/scripture/${books[bi+1].slug}/1/`:null;
   await page(chapterRoute,`${name}｜和合本聖經線上閱讀`,description,`<article><h1>${escapeHtml(name)}</h1><p class="note">和合本 · ${book.testament}聖經 · <a href="${route}">${escapeHtml(book.name)}章節目錄</a></p><div class="scripture">${verses.map((v,i)=>`<p class="verse" id="v${i+1}"><a class="verse-number" href="#v${i+1}" aria-label="第 ${i+1} 節">${i+1}</a>${escapeHtml(v.text)}</p>`).join('')}</div><nav class="chapter-navigation" aria-label="章節導覽">${prev?`<a rel="prev" href="${prev}">上一${book.name==='詩篇'?'篇':'章'}</a>`:'<span></span>'}<a class="book-link" href="${route}">章節目錄</a>${next?`<a rel="next" href="${next}">下一${book.name==='詩篇'?'篇':'章'}</a>`:'<span></span>'}</nav><aside class="related"><h2>把讀經放進每天的生活</h2><p>在每日讀經應用中，使用 365 天計畫、字級調整與聽經，並保存自己的閱讀位置。</p>${action('開啟每日讀經','/')}<p><a href="/reading-plan/">查看完整讀經計畫</a> · <a href="/guides/listening/">認識一鍵聽經</a></p></aside></article>`,{breadcrumbs:[['每日讀經','/about/'],['和合本聖經','/scripture/'],[book.name,route],[`第 ${chapter} ${book.name==='詩篇'?'篇':'章'}`,chapterRoute]]});
   chapterCount++;verseCount+=verses.length;catalog.push({book:book.name,slug:book.slug,chapter,verses:verses.length,path:chapterRoute});
  }
 }
 if(chapterCount!==1189||verseCount!==31103)throw Error(`Unexpected Bible totals: ${chapterCount} chapters, ${verseCount} verses`);
 const plan=JSON.parse(await readFile(path.join(root,'src/constants/biblePlan.json'),'utf8'));
 const byName=new Map(books.map(b=>[b.name,b]));
 const planChunks=[];
 for(let start=0;start<plan.length;start+=30){const days=plan.slice(start,start+30);planChunks.push(`<details class="plan-block"${start===0?' open':''}><summary>第 ${start+1}–${start+days.length} 天</summary><ol class="plan-days" start="${start+1}">${days.map((day,i)=>`<li><a class="day-label" href="/read?day=${start+i+1}">第 ${start+i+1} 天</a><span class="passages">${day.passages.map(p=>`<a href="/scripture/${byName.get(p.book).slug}/${p.chapter}/">${escapeHtml(p.ref)}</a>`).join('')}</span></li>`).join('')}</ol></details>`);}
 await page('/reading-plan/','365 天讀經計畫｜一年閱讀和合本聖經的每日安排','查看 BibleDaily 完整 365 天讀經計畫，每一天對應實際書卷與章節。可直接閱讀公開經文，或在應用保存自己的完成紀錄。',`<h1>365 天讀經計畫</h1><p class="lead">一天一點，按自己的步調讀完整本聖經。這裡列出應用實際採用的每日書卷與章節，從選定的開始日期算起，不需要等到新年。</p><p>點章節名稱可直接讀公開經文；點天數會開啟應用中的當天閱讀。個人的完成紀錄以應用顯示為準。</p>${action()}${planChunks.join('')}<aside class="related"><h2>讓計畫陪你走得更久</h2><p><a href="/guides/teams/">和朋友組成讀經小隊</a>，或<a href="/guides/reminders/">設定適合自己的每日提醒</a>。偶爾中斷時，可以從今天開始，也能在日曆接回先前的閱讀。</p></aside>`);
 const notFound=`<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>找不到這個頁面｜每日讀經</title><meta name="robots" content="noindex,follow"><link rel="stylesheet" href="${css}">${iconHead}${standaloneHead}</head><body>${header}<main class="layout" id="content"><h1>找不到這個頁面</h1><p>這個網址可能已變更，或章節不存在。你可以回到聖經目錄，或開啟每日閱讀。</p><div class="actions"><a class="button" href="/scripture/">回聖經目錄</a><a href="/">開啟每日讀經</a></div></main>${footer}${pwaNav}${registerScript}</body></html>`;
 await writeFile(path.join(dist,'404.html'),notFound);
 await writeFile(path.join(dist,'robots.txt'),`User-agent: *\nAllow: /\nDisallow: /reading-days/\n\nSitemap: ${origin}/sitemap.xml\n`);
 await writeFile(path.join(dist,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map(p=>`\n<url><loc>${escapeHtml(p.url)}</loc></url>`).join('')}\n</urlset>\n`);
 const verificationName='googlef2df60fb1691b8ee.html';
 const verification=await readFile(path.join(root,'web',verificationName));
 if(verification.toString().trim()!==`google-site-verification: ${verificationName}`)throw Error('Google verification file content mismatch');
 await mkdir(path.join(dist,'verification'),{recursive:true});
 await writeFile(path.join(dist,verificationName),verification);
 const verificationTarget=`/verification/${verificationName.replace('.html','.txt')}`;
 await writeFile(path.join(dist,verificationTarget),verification);
 const redirects=[`/${verificationName} ${verificationTarget} 200`,'/index / 301','/index.html / 301',...site.appRoutes.filter(r=>r.path!=='/').map(r=>`${r.path}/ ${r.path} 301`)];
 await writeFile(path.join(dist,'_redirects'),redirects.join('\n')+'\n');
 const extraHeaders=[...site.appRoutes.filter(r=>!r.index).flatMap(r=>[r.path,'  X-Robots-Tag: noindex, follow']),'/404.html','  X-Robots-Tag: noindex, follow','/seo-manifest.json','  X-Robots-Tag: noindex',`/${verificationName}`,'  Content-Type: text/html; charset=utf-8','  Cache-Control: no-store','  X-Robots-Tag: noindex',verificationTarget,'  Content-Type: text/html; charset=utf-8','  Cache-Control: no-store','  X-Robots-Tag: noindex','/seo-assets/*','  Cache-Control: public, max-age=31536000, immutable','/sitemap.xml','  Content-Type: application/xml; charset=utf-8','  Cache-Control: public, max-age=0, must-revalidate','/robots.txt','  Content-Type: text/plain; charset=utf-8','  Cache-Control: public, max-age=0, must-revalidate',''];
 await writeFile(path.join(dist,'_headers'),(await readFile(path.join(dist,'_headers'),'utf8'))+'\n'+extraHeaders.join('\n'));
 await writeFile(path.join(dist,'seo-manifest.json'),JSON.stringify({origin,pages,privateRoutes:site.appRoutes.filter(r=>!r.index).map(r=>r.path),books:books.length,chapters:chapterCount,verses:verseCount,catalog,verification:{path:`/${verificationName}`,target:verificationTarget,body:verification.toString()}},null,2));
 console.log(`SEO ready: ${pages.length} indexable pages, ${books.length} books, ${chapterCount} chapters, ${verseCount} verses.`);
 return {pages,chapterCount,verseCount};
}
