import {onlineLinks} from './online.js';
import {html,icon} from './ui.js';

const money=n=>'¥'+Number(n).toLocaleString('zh-CN');
const onsite=s=>s.items.some(t=>Number.isFinite(t.price));
const mailOrder=s=>s.items.some(t=>Number.isFinite(t.shopPrice));
const pictureKind=s=>s.sample?'作品预览':s.excerpt?'品书节选':!onsite(s)&&mailOrder(s)?'套装实拍':'品书';
export const sheetTitle=s=>s.event+' · '+pictureKind(s)+(onsite(s)?'与会场价':mailOrder(s)?'与通販价':'');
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
  return '<small>会场价待核</small>';
}
function rows(s){
  if(!s.items.length)return '<p class="sheet-note">暂未核实会场价。</p>';
  const list=s.items.map(o=>'<li>'+
    (o.image?salePicture(o.image,o.title):'')+
    '<div><b>'+html(o.title)+'</b>'+(o.detail?'<span>'+html(o.detail)+'</span>':'')+onlineLinks(o)+'</div>'+salePrice(o)+'</li>').join('');
  const contents=s.items.filter(t=>t.contents?.length).map(t=>'<div class="set-parts"><b>'+html(t.title)+'内容</b><ol>'+t.contents.map(v=>'<li>'+html(v)+'</li>').join('')+'</ol></div>').join('');
  return '<ul class="sheet-prices">'+list+'</ul>'+contents;
}
export function sheetBody(s,zoom=false){
  const photos=s.photos||[];
  const heading=onsite(s)?'会场价':mailOrder(s)?'通販参考价':pictureKind(s);
  const note=s.sample?(onsite(s)?'作品预览，价格据作者当届公告。':'作品预览。'):s.excerpt?'品书节选。':'';
  return '<div class="sheet-body">'+
    '<div class="sheet-heading"><b>'+s.event+' · '+heading+'</b>'+(s.booth?'<span>'+html(s.booth)+'</span>':'')+'</div>'+
    rows(s)+(zoom?'':photoStrip(photos))+
    '<div class="sheet-foot">'+note+'C109 再贩及价格待确认。</div>'+
    '<details class="sheet-refs"><summary>'+(onsite(s)||mailOrder(s)?'图片与价格出处':'图片出处')+'</summary>'+source(s.url,s.event+' 作者原帖')+source(s.post,'X 公告')+
    photos.map(p=>source(p.url,p.title)).join('')+[...new Set(photos.map(p=>p.credit).filter(Boolean))].map(c=>'<span>实拍 · '+html(c)+'</span>').join('')+
    s.items.map(o=>source(o.url,o.title)).join('')+'</details></div>';
}
export function sheetSection(s,zoom=false,image=s.image){
  const title=sheetTitle(s),extras=[...(s.photos||[]),...s.items.filter(o=>o.image)];
  const current=extras.find(p=>p.image===image);
  const slides=zoom&&extras.length?[{image:s.image,title:pictureKind(s)},...extras]:[];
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
