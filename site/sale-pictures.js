import {saleFiles} from './sale-files.js';
import {storeReference} from './online.js';

// Only reviewed images in this edition have a local copy. Source URLs stay
// intact for credits, older catalogues and links to the original post.
export const saleID=src=>saleFiles.get(src)?.slice(0,18);
export function saleImage(src,thumb=false){
  const file=saleFiles.get(src);
  if(!file)return src;
  return './sale-photos/'+(thumb&&file.endsWith('+')?'thumb/':'')+file.slice(0,18)+'.webp';
}
export const partial=src=>src?.startsWith('https://embed.pixiv.net/decorate.php?');
// Only this reviewed, non-explicit plush set sheet is public. Never infer
// permission from the rest of a restricted booth or its external shop.
export function publicSheet(r){
  const p=r?.extra?.checkedPublicMenu;
  if(r?.label!=='A21ab'||r.uid!=='24012320'||r.extra?.xNews?.absent||
      p?.url!=='https://x.com/pedori3/status/2135667123032920493'||
      p.image!=='https://pbs.twimg.com/media/HaNj3ZSa8AAcQlg.jpg?name=orig'||
      saleID(p.image)!=='a943e0b146951655b1')return null;
  return {...p,id:saleID(p.image),kind:'menu'};
}
const cache=new WeakMap();
export function salePictures(r){
  if(!r||r.extra?.xNews?.absent)return [];
  if(r.adult){const p=publicSheet(r);return p?[p]:[]}
  if(cache.has(r))return cache.get(r);
  const out=[],seen=new Set();
  function add(image,label,url,kind,date,variant){
    const id=saleID(image);
    if(!id||seen.has(id))return;
    seen.add(id);
    const title=label+(partial(image)?' · 局部预览':'');
    out.push({id,image,title,url,kind,date,variant});
  }
  for(const m of r.salesMedia||[])add(m.image,m.title,m.url,m.kind,m.date);
  for(const m of r.previews||[])if(m.kind==='menu'||m.kind==='event')add(m.image,m.title,m.url,m.kind,m.date);
  const products=r.enterprise?r.items||[]:(r.products||[]).filter(p=>p.event==='C109');
  function addItem(o,web=false){
    if(o.shopAdult)return;
    const title=o.title||o.name;
    if(!web)for(const v of o.photoVariants||[]){
      add(v.image,v.code+' · '+v.title,o.url||r.url,'item',o.date,v.code);
    }
    add(o.image,(web?'网店商品':'本届商品')+' · '+title,o.imageSource||o.url||r.url,web?'store':'item',o.date);
    add(o.shopImage,'网店配图 · '+title,o.shopUrl||o.url,'store',o.shopDate);
  }
  for(const p of products)addItem(p,storeReference(p));
  for(const p of r.shopOnly||[])addItem(p,true);
  const weight=p=>Number(partial(p.image))*4+({menu:0,item:1,event:2,store:3}[p.kind]??2);
  out.sort((a,b)=>weight(a)-weight(b));
  cache.set(r,out);
  return out;
}

// A price list for the whole booth must never masquerade as an item photo.
export function itemPictures(r,o){
  const list=[],seen=new Set();
  const add=(label,src)=>{
    if(!src||seen.has(src))return;
    list.push([label+(partial(src)?' · 局部预览':''),src]);seen.add(src);
  };
  if(!r||o.shopAdult||r.extra?.xNews?.absent)return list;
  if(r.adult){
    const p=publicSheet(r);
    if(p&&o.image===p.image&&o.event==='C109'&&o.url===p.url)add('本届品书',p.image);
    return list;
  }
  const thisEvent=o.event==='C109'||r.enterprise;
  const announcements=thisEvent?r.salesMedia||[]:[];
  const sheet=announcements.find(m=>m.kind==='menu'&&m.image===o.image);
  add('网店配图',o.shopImage);
  for(const v of o.photoVariants||[])add('款式 '+v.code,v.image);
  add(sheet?'本届品书':'原始配图',o.image);
  // Exhibitors publish several menus at one URL. An unrelated page
  // must not appear on a product whose own image was withheld.
  if(thisEvent&&!storeReference(o)&&!sheet&&!o.verifiedOn){
    const match=announcements.find(m=>m.url&&m.url===o.url&&m.kind==='menu');
    const related=match||announcements.find(m=>m.url&&m.url===o.url);
    if(related)add(match?'本届品书':'同帖配图',related.image);
    if(!list.length)add('本摊品书',announcements.find(m=>m.kind==='menu')?.image);
  }
  return list;
}
