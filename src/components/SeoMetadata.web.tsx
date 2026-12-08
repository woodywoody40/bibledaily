import {useEffect} from 'react';
import {usePathname} from 'expo-router';
import site from '../constants/seo.json';

export default function SeoMetadata(){
 const pathname=usePathname();
 useEffect(()=>{
  const path=(pathname.replace(/^\/\(tabs\)/,'').replace(/\/$/,'')||'/');
  const meta=site.appRoutes.find(r=>r.path===path)||{path,title:'找不到這個頁面｜每日讀經 BibleDaily',description:'回到每日讀經首頁，或開啟公開聖經與使用指南。',index:false};
  document.title=meta.title;
  const set=(attribute:'name'|'property',key:string,value:string)=>{
   let element=document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
   if(!element){element=document.createElement('meta');element.setAttribute(attribute,key);document.head.appendChild(element);}
   element.content=value;
  };
  const url=site.origin+meta.path;
  set('name','description',meta.description);
  set('name','robots',meta.index?'index,follow,max-image-preview:large':'noindex,follow');
  for(const key of ['og:title','twitter:title'])set(key.startsWith('og:')?'property':'name',key,meta.title);
  for(const key of ['og:description','twitter:description'])set(key.startsWith('og:')?'property':'name',key,meta.description);
  set('property','og:url',url);
  let canonical=document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if(!canonical){canonical=document.createElement('link');canonical.rel='canonical';document.head.appendChild(canonical);}
  canonical.href=url;
  const schema=document.getElementById('seo-structured-data');
  if(schema)schema.textContent=JSON.stringify({'@context':'https://schema.org','@graph':[
   {'@type':'WebSite','@id':site.origin+'/#website',name:site.name,url:site.origin+'/',inLanguage:site.language},
   {'@type':'WebPage',url,name:meta.title,description:meta.description,inLanguage:site.language,isPartOf:{'@id':site.origin+'/#website'}},
   ...(meta.index?[{'@type':'WebApplication','@id':site.origin+'/#app',name:site.name,url:site.origin+'/',description:site.description,applicationCategory:'ReferenceApplication',operatingSystem:'iOS, Android, Windows, macOS',inLanguage:site.language}]:[])
  ]});
 },[pathname]);
 return null;
}
