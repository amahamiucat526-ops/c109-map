import {html,icon} from './ui.js';
import {byHall,profileURL} from './guide.js';

export function galleryFor(r){
  const photos=[];
  if(r.myPicture)photos.push({image:r.myPicture,title:'我的摊图 · 本机保存',kind:'personal'});
  function add(image,title,url,kind=''){
    if(!image||!/^(\.\/(samples|corp|cos)\/|https:\/\/)/.test(image)||photos.some(p=>p.image===image))return;
    photos.push({image,title,url,kind});
  }
  for(const p of r.cuts||[])add(p.image,p.title,p.url,p.kind);
  if(r.flagship)add(r.avatar,(r.flagship.kind==='logo'?'':r.flagship.kind==='character'?'角色 · ':'代表商品 · ')+r.flagship.title+'（参考）',r.flagship.url,'brand');
  for(const p of r.previews||[])if(p.kind==='menu'||p.kind==='event')add(p.image,p.title,p.url,'current');
  for(const img of r.menus||[])add(img,'C109 · 品书 / 新刊',profileURL(r)+'#oshimg','current');
  const list=r.enterprise?r.items||[]:r.products.filter(o=>o.event==='C109');
  for(const p of list)add(p.image,'C109 · '+(p.name||p.title),p.url||r.url,'current');
  if(r.image)add(r.image,r.imageType||'展商公开预览',r.url||r.sources?.[0]);
  if(r.owner)add(r.owner.photo,r.owner.name+' · Cosplay',r.owner.photoSource||r.owner.url||r.owner.source);
  for(const g of r.guests||[]){
    if(g.look)add(g.look.image,g.name+' · '+g.look.character+' · '+g.look.event,g.look.url,'coser');
    add(g.image,g.name+' · 第三日嘉宾',g.url||g.profile);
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
    '<div><small>'+html(r.area.code)+' / 摊位位置</small><strong>'+html(r.label)+'</strong></div><span>暂无可展示的公开图片</span></div>';
}
export function mountGallery(host,r){
  const photos=galleryFor(r);
  function draw(index){
    if(!photos.length){host.ontouchstart=host.ontouchend=null;host.innerHTML=seatCard(r);return}
    const p=photos[index];
    const url=/^https:\/\//.test(p.url)?p.url:'';
    host.innerHTML='<div class="hero-frame '+p.kind+(r.label==='A21ab'&&p.kind==='cut'?' frenchletter':'')+'"><button class="hero-main" data-picture="'+html(p.image)+'" data-title="'+html(p.title)+'" data-ref="'+html(url)+'"><img src="'+html(p.image)+'" referrerpolicy="no-referrer" fetchpriority="high" alt="'+html(p.title)+'"><span>'+icon('expand')+'</span></button>'+
      (photos.length>1?'<button data-slide="-1" aria-label="上一张">'+icon('back')+'</button><button data-slide="1" aria-label="下一张">'+icon('arrow')+'</button>':'')+'</div>'+
      '<div class="hero-caption">'+(url?'<a href="'+html(url)+'" target="_blank" rel="noopener noreferrer">'+html(p.title)+' ↗</a>':'<span>'+html(p.title)+'</span>')+
      '<b>'+(index+1)+' / '+photos.length+'</b></div>';
    const img=host.querySelector('img');
    function failed(){
      if(!host.contains(img))return;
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

