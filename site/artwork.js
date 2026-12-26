import {$,html,icon} from './ui.js';
import {galleryFor} from './gallery.js';
import {byKey,fmt} from './guide.js';
import {saleImage} from './sale-pictures.js';

const titles={archive:'往届品书','old-product':'往届商品',personal:'我的摊图',cut:'社团摊图',current:'本届宣传',work:'作者作品',profile:'作者头像'};
const covers=new WeakMap();
function cover(r){
  if(r.myPicture)return {image:r.myPicture,kind:'personal'};
  if(!covers.has(r))covers.set(r,galleryFor(r)[0]||null);
  return covers.get(r);
}
function picture(r,p,defer=false){
  return '<img '+(defer?'data-src':'loading="lazy" src')+'="'+html(saleImage(p.image,true))+'" alt="" referrerpolicy="no-referrer" decoding="async"'+(r.label==='A21ab'&&p.kind==='cut'?' class="french-thumb"':'')+'>';
}
export function thumb(r){
  const p=cover(r);
  return !p||p.image===r.audience?.avatar?'':'<span class="booth-thumb" title="'+html(titles[p.kind]||p.title)+'">'+picture(r,p)+'</span>';
}
export function tile(r){
  const p=cover(r);
  if(!p)return '';
  const unknown=!r.marker.aSide&&['a','b'].includes(r.side);
  return '<span class="map-art '+(unknown?'side-'+r.side:'')+'" data-type="'+p.kind+'">'+picture(r,p,true)+'<b>'+html(r.label)+'</b></span>';
}
let observer;
let detail=false;
export function imageScale(z){if(detail===(z>=2))return;detail=z>=2;if($('interior').classList.contains('pictures-view'))watchTiles()}
export function watchTiles(){
  observer?.disconnect();
  if(!detail||!$('interior').classList.contains('pictures-view'))return;
  const stage=$('plan-stage');
  const reveal=img=>{if(img.dataset.src){img.src=img.dataset.src;img.removeAttribute('data-src')}};
  observer=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting,boundingClientRect:rect} of entries)if(isIntersecting&&Math.max(rect.width,rect.height)>=13){
      reveal(target);observer.unobserve(target);
    }
  },{root:stage,rootMargin:'60px'});
  for(const img of $('badges').querySelectorAll('img[data-src]'))observer.observe(img);
}
function artCard(r){
  const p=cover(r);
  return '<button data-record="'+html(r.key)+'" class="art-card"><span class="art-img">'+picture(r,p)+'<small data-type="'+p.kind+'">'+html(titles[p.kind]||'参考图')+'</small></span>'+
    '<b>'+html(r.label)+'</b><span>'+html(r.name)+'</span></button>';
}
let hall='',category='',limit=32;
export function showCards(id,rows){
  const host=$('art-side');
  if(id!==hall){hall=id;category='';limit=32}
  const priority=r=>({personal:-1,cut:0,current:1,work:2,profile:3}[cover(r)?.kind]??4);
  const pool=rows.filter(cover).sort((a,b)=>priority(a)-priority(b)||Number(b.label==='A21ab')-Number(a.label==='A21ab')||a.label.localeCompare(b.label,'ja',{numeric:true}));
  const items=pool.filter(r=>category==='event'?[0,1].includes(priority(r)):category==='cut'?priority(r)===0:true);
  const paint=()=>{
    host.innerHTML='<h3>摊图索引 <small>'+fmt(items.length)+' / '+fmt(rows.length)+' 摊</small></h3>'+
      '<p>优先展示本届社团图和宣传。作品与头像仅供认摊，放大地图可看缩略图。</p>'+
      '<nav>'+[['','全部有图'],['event','本届'],['cut','社团摊图']].map(([k,v])=>'<button data-art-filter="'+k+'" aria-pressed="'+(k===category)+'">'+v+'</button>').join('')+'</nav>'+
      '<div class="art-grid">'+items.slice(0,limit).map(artCard).join('')+'</div>'+
      (items.length>limit?'<button class="see-more" data-more-art>再看 32 个 '+icon('arrow')+'</button>':!items.length?'<p>当前范围还没有核实的图片。</p>':'');
  };
  paint();
  host.onclick=e=>{
    const el=e.target.closest('button');if(!el)return;
    if('artFilter'in el.dataset){
      category=el.dataset.artFilter;limit=32;showCards(id,rows);$('room-info').scrollTop=0;
    }
    if('moreArt'in el.dataset){limit+=32;paint()}
  };
}
document.addEventListener('error',e=>{
  const i=e.target;
  if(!i.matches?.('.art-img img,.map-art img,.booth-thumb img,.guest .photo-button img'))return;
  const box=i.parentElement;
  const key=box.closest('[data-record]')?.dataset.record;
  if(key&&box.matches('.art-img')){
    const images=galleryFor(byKey.get(key));
    const p=images[images.findIndex(x=>x.image===i.getAttribute('src'))+1];
    if(p){box.querySelector('small').textContent=titles[p.kind]||'参考图';i.src=p.image;return}
    box.textContent='原站图片暂不可用';return;
  }
  box.hidden=true;
},true);

