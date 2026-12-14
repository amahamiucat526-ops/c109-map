import {html,icon} from './ui.js';

const money=n=>'¥'+Number(n).toLocaleString('zh-CN');
const onsite=s=>s.items.some(t=>Number.isFinite(t.price));
export const sheetTitle=s=>s.event+' · '+(onsite(s)?'品书与会场价':s.items.length?'套装实拍与通販价':'品书节选');
const photo=(src,title)=>'<img src="'+html(src)+'" alt="'+html(title)+'" decoding="async" loading="lazy" referrerpolicy="no-referrer">';
const source=(url,text)=>/^https:\/\//.test(url||'')?'<a target="_blank" rel="noreferrer noopener" href="'+html(url)+'">'+html(text)+' ↗</a>':'';
function salePicture(image,title,enlarge=false){
  return '<button '+(enlarge?'data-enlarge':'data-picture="'+html(image)+'" data-title="'+html(title)+'"')+' class="sheet-picture" aria-label="放大 '+html(title)+'">'+photo(image,title)+'<span>'+icon('expand')+'</span></button>';
}
function photoStrip(photos,current){
  if(!photos.length)return '';
  return '<div class="sale-photos">'+photos.map(p=>'<figure>'+
    (current?'<button class="sheet-picture" data-picture="'+html(p.image)+'" aria-pressed="'+(p.image===current)+'" aria-label="查看 '+html(p.title)+'">'+photo(p.image,p.title)+'</button>':salePicture(p.image,p.title))+
    '<figcaption>'+html(p.title)+'</figcaption></figure>').join('')+'</div>';
}
function salePrice(item){
  if(Number.isFinite(item.price))return '<strong>'+money(item.price)+'</strong>';
  if(Number.isFinite(item.shopPrice))return '<strong class="mail-price">通販 '+money(item.shopPrice)+'</strong>';
  return '<small>场价未核实</small>';
}
function rows(s){
  if(!s.items.length)return '<p class="sheet-note">仅收录品书预览，未核到完整会场价。</p>';
  const list=s.items.map(o=>'<li>'+
    (o.image?salePicture(o.image,o.title):'')+
    '<div><b>'+html(o.title)+'</b>'+(o.detail?'<span>'+html(o.detail)+'</span>':'')+'</div>'+salePrice(o)+'</li>').join('');
  const contents=s.items.filter(t=>t.contents?.length).map(t=>'<div class="set-parts"><b>'+html(t.title)+'内容</b><ol>'+t.contents.map(v=>'<li>'+html(v)+'</li>').join('')+'</ol></div>').join('');
  return '<ul class="sheet-prices">'+list+'</ul>'+contents;
}
export function sheetBody(s,zoom=false){
  const photos=s.photos||[];
  return '<div class="sheet-body">'+
    '<div class="sheet-heading"><b>'+s.event+' · '+(onsite(s)?'会场价':'往届资料')+'</b><span>'+html(s.booth||'往届品书')+'</span></div>'+
    rows(s)+(zoom?'':photoStrip(photos))+
    '<div class="sheet-foot">'+(s.excerpt?'品书节选 · ':'')+'往届资料，C109 再贩及价格待确认。</div>'+
    '<details class="sheet-refs"><summary>图片与价格出处</summary>'+source(s.url,s.event+' 作者原帖')+source(s.post,'X 公告')+
    photos.map(p=>source(p.url,p.title)).join('')+[...new Set(photos.map(p=>p.credit).filter(Boolean))].map(c=>'<span>实拍 · '+html(c)+'</span>').join('')+
    s.items.map(o=>source(o.url,o.title)).join('')+'</details></div>';
}
export function sheetSection(s,zoom=false,image=s.image){
  const title=sheetTitle(s),extras=[...(s.photos||[]),...s.items.filter(o=>o.image)];
  const current=extras.find(p=>p.image===image);
  const slides=zoom&&extras.length?[{image:s.image,title:onsite(s)?'品书':'套装实拍'},...extras]:[];
  return '<div class="sale-layout'+(zoom?' sheet-dialog':'')+'"><div class="sheet-media">'+
    salePicture(image,current?.title||title,zoom)+
    '<small>'+html(current?.title||s.caption)+'</small>'+photoStrip(slides,image)+'</div>'+sheetBody(s,zoom)+'</div>';
}
export function findSheet(r,image){
  return r?.sheets?.find(s=>s.image===image||s.photos?.some(p=>p.image===image)||s.items.some(o=>o.image===image));
}
export function sheetPreview(s,image){
  return sheetSection(s,true,image);
}
