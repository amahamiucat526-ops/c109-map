import {sheetBody,sheetTitle} from './sale-view.js';
import {html,icon} from './ui.js';
import {byHall,profileURL} from './guide.js';
import {salePictures,saleImage} from './sale-pictures.js';

export function galleryFor(r){
  const photos=[];
  const local=r.myPicture&&{image:r.myPicture,title:'我的摊图 · 本机保存',kind:'personal'};
  const current=salePictures(r);
  if(local&&!current.some(p=>p.kind!=='store'))photos.push(local);
  function add(image,title,url,kind='',sheet=null){
    if(!image||!/^(\.\/(samples|corp|cos|x-faces)\/|https:\/\/)/.test(image)||photos.some(p=>p.image===image))return;
    photos.push({image,title,url,kind,sheet});
  }
  for(const p of current)add(p.image,p.title,p.url,'current');
  if(local&&!photos.includes(local))photos.push(local);
  for(const p of r.salesMedia||[])add(p.image,p.title,p.url,'current');
  for(const p of r.cuts||[])add(p.image,p.title,p.url,p.kind);
  if(r.flagship)add(r.avatar,(r.flagship.kind==='logo'?'':r.flagship.kind==='character'?'角色 · ':'代表商品 · ')+r.flagship.title+'（参考）',r.flagship.url,'brand');
  for(const p of r.previews||[])if(p.kind==='menu'||p.kind==='event')add(p.image,p.title,p.url,'current');
  for(const img of r.menus||[])add(img,'C109 · 品书 / 新刊',profileURL(r),'current');
  const list=r.enterprise?r.items||[]:r.products.filter(o=>o.event==='C109');
  if(!r.adult)for(const p of list)add(p.image,'C109 · '+(p.name||p.title),p.url||r.url,'current');
  if(r.image)add(r.image,r.imageType||'展商公开预览',r.url||r.sources?.[0]);
  if(r.owner)add(r.owner.photo,r.owner.name+' · Cosplay',r.owner.photoSource||r.owner.url||r.owner.source);
  for(const g of r.guests||[]){
    if(g.look)add(g.look.image,g.name+' · '+g.look.character+' · '+g.look.event,g.look.url,'coser');
    add(g.image,g.name+' · 第三日嘉宾',g.url||g.profile);
  }
  const archive=r.sheets||[];
  for(const sheet of archive)add(sheet.image,sheetTitle(sheet),sheet.url,'archive',sheet);
  for(const item of r.products||[])if(!r.enterprise&&!item.fromSheet&&['C108','C107'].includes(item.event)&&item.image){
    const amount=Number.isFinite(item.price)?'会场 ¥'+item.price.toLocaleString('zh-CN'):Number.isFinite(item.shopPrice)?'通販 ¥'+item.shopPrice.toLocaleString('zh-CN'):'价格待核';
    add(item.image,item.event+' · '+amount+' · '+item.title,item.url,'old-product');
  }
  for(const p of r.previews||[])add(p.image,p.title,p.url,p.type==='profile'?'profile':'work');
  for(const p of r.portfolio)add(p.image,r.enterprise?p.title:'Pixiv · 作者作品（参考）',p.url,r.enterprise?'brand':'work');
  if(r.audience?.avatar&&!r.adult)add(r.audience.avatar,'X · @'+r.audience.handle+' 头像','https://x.com/'+r.audience.handle,'profile');
  return photos;
}
function seatCard(r){
  const img=document.getElementById('plan-image');
  const ratio=(img.naturalHeight||1)/(img.naturalWidth||1);
  const w=448/Math.max(.19,(r.bbox[2]-r.bbox[0])*19,(r.bbox[3]-r.bbox[1])*ratio*18),h=w*ratio;
  const spot=b=>'<rect x="'+(224+(b.bbox[0]-r.x)*w)+'" y="'+(74+(b.bbox[1]-r.y)*h)+'" width="'+Math.max(1,(b.bbox[2]-b.bbox[0])*w-1)+'" height="'+Math.max(1,(b.bbox[3]-b.bbox[1])*h-1)+'" rx="1.8"/>';
  const seats=byHall[r.hall].filter(b=>Math.abs(b.x-r.x)*w<310&&Math.abs(b.y-r.y)*h<130);
  return '<div class="seat-card"><svg viewBox="0 0 448 148" preserveAspectRatio="xMidYMid slice" aria-label="周围摊位示意" role="img">'+
    '<g fill="#94c6fc" opacity=".38">'+seats.map(spot).join('')+'</g><g fill="#ffd26e">'+spot(r)+'</g>'+
    '<circle cx="224" cy="74" r="27" fill="#ffd26e" fill-opacity=".14" stroke="#ffdc88" stroke-width="1.4" stroke-dasharray="3 3"/>'+
    '<circle cx="224" cy="74" r="5" fill="#ffb329" stroke="white" stroke-width="2"/></svg>'+
    '<div><small>'+html(r.area.code)+' / 摊位位置</small><strong>'+html(r.label)+'</strong></div><span>暂无公开摊图或商品图</span></div>';
}
export function mountGallery(host,r,onPhoto){
  // The X portrait already has a dedicated zoom control beside the author.
  const inSale=!!host.closest('.venue-sales');
  const today=new Set(salePictures(r).filter(p=>p.kind!=='store').map(p=>saleImage(p.image)));
  for(const u of r.menus||[])today.add(saleImage(u));
  const seen=new Set();
  const photos=galleryFor(r).filter(p=>inSale?today.has(saleImage(p.image)):
    p.kind!=='profile'||p.image!==r.audience?.avatar).filter(p=>{
    const id=saleImage(p.image);
    if(seen.has(id))return false;
    seen.add(id);return true;
  });
  function draw(index){
    if(!photos.length){onPhoto?.(null);host.ontouchstart=host.ontouchend=null;host.innerHTML=inSale?'<p class="no-sale-photo">图片暂时无法载入，请查看下方价目表。</p>':host.hasAttribute('data-reference')?'':seatCard(r);return}
    const p=photos[index];
    onPhoto?.(p.image);
    const set=p.sheet?.items.find(o=>o.kind==='set'&&Number.isFinite(o.price));
    const stamp=set?'<b class="price-stamp">'+p.sheet.event+' · 套装 ¥'+set.price.toLocaleString('zh-CN')+'</b>':'';
    const url=/^https:\/\//.test(p.url)?p.url:'';
    const src=saleImage(p.image);
    host.innerHTML='<div class="hero-frame '+p.kind+(r.label==='A21ab'&&p.kind==='cut'?' frenchletter':'')+'"><button class="hero-main" data-picture="'+html(p.image)+'" data-title="'+html(p.title)+'" data-ref="'+html(url)+'"><img src="'+html(src)+'" referrerpolicy="no-referrer" fetchpriority="high" alt="'+html(p.title)+'"><span>'+icon('expand')+'</span></button>'+stamp+
      (photos.length>1?'<button data-slide="-1" aria-label="上一张">'+icon('back')+'</button><button data-slide="1" aria-label="下一张">'+icon('arrow')+'</button>':'')+'</div>'+
      '<div class="hero-caption">'+(p.sheet||p.kind==='old-product'?'<span>'+html(p.title)+'</span>':url?'<a href="'+html(url)+'" target="_blank" rel="noopener noreferrer">'+html(p.title)+' ↗</a>':'<span>'+html(p.title)+'</span>')+
      '<b>'+(index+1)+' / '+photos.length+'</b></div>'+(p.sheet?sheetBody(p.sheet):'');
    const img=host.querySelector('img');
    function failed(){
      if(!host.contains(img))return;
      if(src!==p.image&&img.getAttribute('src')===src){img.src=p.image;return}
      if(p.sheet){
        img.hidden=true;
        host.querySelector('.hero-main').insertAdjacentHTML('afterbegin',p.sheet.items.length?'<small>预览暂不可用，价格明细见下方</small>':'<small>图片暂不可用</small>');
        return;
      }
      photos.splice(index,1);draw(index%Math.max(1,photos.length));
    }
    img.onerror=failed;
    if(img.complete&&!img.naturalWidth)failed();
    for(const b of host.querySelectorAll('[data-slide]'))b.onclick=()=>draw((index+Number(b.dataset.slide)+photos.length)%photos.length);
    let x;
    host.ontouchstart=e=>x=e.touches[0].clientX;
    host.ontouchend=e=>{
      const d=e.changedTouches[0].clientX-x;
      if(Math.abs(d)>50&&photos.length>1)draw((index+(d>0?-1:1)+photos.length)%photos.length);
    };
  }
  draw(0);
}

