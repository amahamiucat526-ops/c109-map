const el=id=>document.getElementById(id);
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const norm=s=>String(s).normalize('NFKC').toLowerCase().replace(/[\s・＿_／/·ー—-]/gu,'');
const fmt=n=>n.toLocaleString('zh-CN'),yen=n=>n===0?'免费':'¥'+fmt(n);
const origin=(url,label)=>url?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+
  (label||(url.startsWith('https://x.com/')?'X 原帖':url.startsWith('https://www.pixiv.net/')?'Pixiv 原文':'原文'))+' ↗</a>':'';
const shortDate=date=>date?.slice(5).replace('-','/')||'';
const packed=el('packed'),detail=el('detail'),viewer=el('viewer');
const mapRoot=packed?'https://amahamiucat526-ops.github.io/c109-map/':'./';
const zoomIcon='<svg viewBox="0 0 24 24"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5"/></svg>';
const states={open:'可网购',preorder:'可网购',sold:'已售罄',closed:'已截止',upcoming:'待开售',unknown:'网店页'};
const filters=[
  ['有图',r=>r.images.length],['有品书',r=>r.menu],['有会场价',r=>r.prices.length],
  ['可网购',r=>r.available],['企业',r=>r.brand],['X 公告',r=>r.onX],
  ['免费配布',r=>r.prices.includes(0)],['12/23 起',r=>r.date>='2026-12-23']
];
const choices=new Set();
const urls=new Map(),thumbs=new Set();
let data=[],displayed=[],end=0,opened=null,viewing=null,number=0,terms=[];
function photo(id,thumb=false){
  if(!packed)return './sale-photos/'+(thumb&&thumbs.has(id)?'thumb/':'')+id+'.webp';
  if(!urls.has(id)){
    const bytes=atob(el('pic-'+id).textContent);
    const array=new Uint8Array(bytes.length);
    for(let i=0;i<bytes.length;i++)array[i]=bytes.charCodeAt(i);
    urls.set(id,URL.createObjectURL(new Blob([array],{type:'image/webp'})));
  }
  return urls.get(id);
}
function faceURL(account){
  const id=account.portrait?.match(/^\.\/x-faces\/\d{2}\/(s?\d{2,22})\.webp$/)?.[1];
  if(!id)return '';
  return packed?photo('x-'+id):account.portrait;
}
function accounts(r,buttons=false){
  return r.accounts.map((a,i)=>{
    const src=faceURL(a);
    if(!src)return '';
    const label=esc('@'+a.handle+' 的 X 头像');
    const img='<img class="x-photo" loading="lazy" decoding="async" src="'+src+'" alt="" title="'+label+'">';
    return buttons?'<button data-account="'+i+'" aria-label="放大 '+label+'">'+img+'</button>':img;
  }).join('');
}
function showPortrait(a){
  viewing=null;
  el('name').textContent='@'+a.handle;
  el('large').src=faceURL(a);
  el('large').alt='@'+a.handle+' 的 X 头像';
  el('caption').innerHTML='<a href="https://x.com/'+esc(a.handle)+'" target="_blank" rel="noopener noreferrer">打开 X 主页 ↗</a>';
  el('counter').textContent='X 头像';
  el('view-details').hidden=true;
  for(const b of viewer.querySelectorAll('[data-step]'))b.style.visibility='hidden';
  viewer.showModal();resetZoom();
}
const obs=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries)if(isIntersecting){
    obs.unobserve(target);
    target.src=photo(target.dataset.file,true);
  }
},{rootMargin:'460px'});
function hydrate(where,eager=0){
  for(const img of where.querySelectorAll('img[data-file]:not([src])')){
    if(eager>0){
      img.src=photo(img.dataset.file,true);
      eager--;
    }else obs.observe(img);
  }
}
function unwatch(where){
  for(const img of where.querySelectorAll('img[data-file]'))obs.unobserve(img);
}
function thumbnail(id,alt){return '<img decoding="async" data-file="'+id+'" alt="'+esc(alt)+'">'}
// A missing thumbnail can still be displayed from the full local image.
document.addEventListener('error',event=>{
  const img=event.target;
  if(img instanceof HTMLImageElement&&img.classList.contains('x-photo')){
    if(img.parentElement.hasAttribute('data-account'))img.parentElement.remove();
    else img.remove();
    return;
  }
  if(!packed&&img instanceof HTMLImageElement&&img.dataset.file&&img.src.includes('/sale-photos/thumb/')){
    img.src=photo(img.dataset.file);
  }
},true);
function classify(r,i){
  r.posts??=[];
  r.menu=r.posts.some(p=>p.kind==='menu')||r.images.some(p=>p.kind==='menu');
  r.onX=[...r.posts,...r.images,...r.items].some(p=>(p.url||p.source)?.startsWith('https://x.com/'));
  r.walkIn=r.items.filter(p=>!p.reservationOnly);
  r.reserved=r.items.filter(p=>p.reservationOnly);
  r.i=i;r.prices=r.walkIn.map(p=>p.price).filter(Number.isFinite);
  r.accounts=(r.accounts||[]).filter(a=>/^\w{1,15}$/.test(a.handle));
  r.all=[...r.walkIn,...r.reserved,...r.web];
  for(const p of r.all){
    for(const v of p.shops){
      if(Date.now()>=Date.parse(v.end))v.status='closed';
      else if(Date.now()<Date.parse(v.start))v.status='upcoming';
      v.available=['open','preorder'].includes(v.status);
    }
    p.key=norm(p.name);
    p.available=p.shops.some(v=>v.available);
  }
  r.available=r.all.filter(p=>p.available).length;
  r.variants=r.images.filter(p=>p.variant);
  r.key=norm([r.code,r.hall+r.code,r.hall.slice(0,-1)+r.code,r.name,r.author,...r.accounts.map(a=>'@'+a.handle),...r.all.flatMap(p=>[p.name,p.detail]),...r.posts.flatMap(p=>[p.type,p.note]),...r.all.flatMap(p=>p.shops.map(s=>s.name)),...r.variants.map(v=>v.title)].join('|'));
}
function identify(r){
  return '<span class="seat'+(r.brand?' brand':'')+'">'+esc(r.hall)+' · '+esc(r.code)+'</span>';
}
function matching(r){
  if(!terms.length)return;
  const variant=matchVariant(r);
  if(variant)return r.all.find(p=>p.pictures.some(v=>v.id===variant.id));
  return r.all.find(p=>terms.every(t=>p.key.includes(t))&&(!choices.has(3)||p.available));
}
function matchVariant(r){
  if(terms.length&&r.variants.length){
    const keys=terms.filter(t=>![norm(r.code),norm(r.name),norm(r.hall)].includes(t));
    if(keys.length)return r.variants.find(v=>keys.every(t=>norm(v.title).includes(t)));
  }
}
function summary(r,p){
  if(!r.items.length&&r.venue?.mode)return r.venue.mode==='display'?'第三日仅展示':'仅限预约领取';
  if(p?.reservationOnly||!p&&r.reserved.length&&!r.walkIn.length)return '仅限预约'+(Number.isFinite(p?.price)?' · '+yen(p.price):'');
  if(p&&Number.isFinite(p.price))return '会场 '+yen(p.price);
  if(r.prices.length&&!p){
    const min=Math.min(...r.prices),max=Math.max(...r.prices);
    return '会场 '+yen(min)+(max!==min?' – '+yen(max):'');
  }
  if(Number.isFinite(p?.proposed))return '预定 '+yen(p.proposed);
  if(!p&&!r.items.length&&(r.posts.length||r.images.some(i=>i.kind!=='store')))return r.menu?'详见品书':'详见贩卖公告';
  if(r.items.length&&(!p||r.items.includes(p)))return '会场价待核';
  const prices=(p?[p]:r.web).flatMap(o=>o.shops.map(v=>v.shopPrice)).filter(Number.isFinite);
  return prices.length?'网购 '+yen(Math.min(...prices))+(new Set(prices).size>1?' 起':''):'网店商品';
}
function card(r){
  const match=matching(r);
  const item=match||r.walkIn.find(p=>Number.isFinite(p.price))||r.all[0];
  const scan=matchVariant(r)||r.images.find(p=>p.id===match?.pictures[0]?.id)||r.images[0];
  const announcement=r.posts[0];
  const words=announcement?.note||r.walkIn.slice(0,3).map(p=>p.name).join(' · ')||item?.name;
  const notice=announcement?'<b>'+esc(announcement.type)+' · '+esc(shortDate(announcement.date))+'</b>':'';
  const picture=scan?'<button class="picture" data-view="'+r.i+'" data-pic="'+scan.id+'" aria-label="放大 '+esc(r.code+' '+r.name+' '+scan.label)+'">'+
    thumbnail(scan.id,scan.title)+'<span class="stamp">'+zoomIcon+esc(scan.label)+'</span></button>':
    '<button class="not-pictured" data-id="'+r.i+'">'+notice+
      '<span>'+esc(words||(r.adult?'仅展示文字信息':'暂无核实图片'))+'</span></button>';
  return '<article class="card"><button data-id="'+r.i+'" class="card-top">'+identify(r)+'<span class="facet">'+(scan?r.images.length+' 张图':r.onX?'X 原帖':'详情')+' ›</span></button>'+picture+
    '<button class="open" data-id="'+r.i+'" aria-label="查看 '+esc(r.code+' '+r.name)+' 商品价格">'+
    '<span class="seller"><span class="portraits">'+accounts(r)+'</span><span><strong>'+esc(r.name)+'</strong>'+
    '<small>'+esc(r.author||(r.brand?'企业展位':'社团'))+(r.walkIn.length?' · '+r.walkIn.length+' 件场贩':'')+(r.reserved.length?' · '+r.reserved.length+' 件预约':'')+'</small></span></span>'+
    (item&&(scan||announcement?.note)?'<span class="subtitle">'+esc(item.name)+(Number.isFinite(item.price)&&r.prices.length>1&&!match?' · '+yen(item.price):'')+'</span>':'')+
    '<span class="price-row"><span class="cash">'+esc(summary(r,match))+'</span>'+(r.available?'<span class="online">可网购</span>':'')+'</span></button></article>';
}
function show(){
  const exact=el('q').value.trim().normalize('NFKC');
  const handle=/^(?:@|https?:\/\/(?:www\.)?(?:x|twitter)\.com\/)(\w{1,15})(?:[/?#].*)?$/i.exec(exact)?.[1].toLowerCase();
  terms=(handle?'@'+handle:exact).split(/\s+/u).filter(Boolean).map(norm).filter(Boolean);
  const hall=el('hall').value;
  let list=data.filter(r=>(!hall||r.hall===hall)&&terms.every(t=>r.key.includes(t)));
  if(handle){
    const found=list.filter(r=>r.accounts.some(a=>a.handle.toLowerCase()===handle));
    if(found.length)list=found;
  }
  const matches=(r,ignore)=>[...choices].every(i=>i===ignore||filters[i][1](r));
  displayed=list.filter(r=>matches(r));
  const code=exact.replace(/[ ·・ー—-]/gu,'');
  if(code)displayed.sort((a,b)=>Number(b.code===code)-Number(a.code===code));
  const button=(n,count,i,on)=>'<button data-filter="'+i+'" aria-pressed="'+on+'">'+n+' <span>'+fmt(count)+'</span></button>';
  const tabs=el('tabs'),left=tabs.scrollLeft;
  tabs.innerHTML=button('全部',list.length,-1,!choices.size)+filters.map(([name,test],i)=>
    button(name,list.filter(r=>matches(r,i)&&test(r)).length,i,choices.has(i))).join('');
  tabs.scrollLeft=left;
  el('count').textContent=fmt(displayed.length)+' 个摊位 · '+fmt(new Set(displayed.flatMap(r=>r.images.map(p=>p.id))).size)+' 张图';
  el('empty').hidden=!!displayed.length;
  if(!displayed.length){
    const withoutPics=choices.has(0)?list.filter(r=>matches(r,0)).length:0;
    el('empty').querySelector('p').textContent=withoutPics?'有文字记录，暂未核到可展示的贩卖图。':'可以试试其他关键词，或调整展馆和筛选条件。';
    el('show-all').textContent=withoutPics?'查看 '+fmt(withoutPics)+' 个文字结果':'查看全部';
    el('show-all').onclick=withoutPics?()=>{choices.delete(0);change()}:reset;
  }
  end=0;unwatch(el('grid'));el('grid').replaceChildren();more();
}
function more(){
  const grid=el('grid');
  grid.insertAdjacentHTML('beforeend',displayed.slice(end,end+36).map(card).join(''));
  // Start the first row immediately, including after a search or filter change.
  hydrate(grid,end===0?4:0);
  end+=36;el('more').hidden=end>=displayed.length;
}
function change(){window.scrollTo(0,0);show()}
function reset(){el('q').value=el('hall').value='';choices.clear();change();el('tabs').scrollLeft=0}
function shop(v){
  const when=v.status==='upcoming'&&v.start?v.start.slice(5,16).replace('T',' ')+' 东京时间':'';
  const info=[v.name,v.digital?'电子版':'',v.variant,v.status==='preorder'?'预订':v.notice,when,Number.isFinite(v.shopPrice)?yen(v.shopPrice):''].filter(Boolean).join(' · ');
  return '<a class="shop'+(v.available?' live':'')+'" target="_blank" rel="noopener noreferrer" href="'+esc(v.url)+'"><b>'+esc(states[v.status])+(v.adult?' 18+':'')+' ↗</b><span>'+esc(info)+'</span></a>';
}
// Public day-three album and the map use the same browser-local purchase list.
// The standalone file has a different origin. It never reads or writes the list.
const cartStorage='C109.atlas.v3';
let cartIndex=null;
function readCart(){
  const raw=localStorage.getItem(cartStorage);
  if(raw===null)return {saved:{},items:{},notes:{},visited:{},order:[]};
  const list=JSON.parse(raw);
  if(![list?.saved,list?.items,list?.notes].every(v=>v&&typeof v==='object'&&!Array.isArray(v)))
    throw Error('Unreadable list');
  return list;
}
function venueSlot(row,item){
  const info=cartIndex?.[row.menuAt||row.code];
  if(!info||!item||item.reservationOnly)return;
  const place=row.items.indexOf(item);
  if(place<0)return;
  const slot=info[place+1];
  if(slot==null)return;
  const [index,title,previous,withdrawn]=Array.isArray(slot)?slot:[slot,item.name];
  if(!Number.isInteger(index)||index<0||!title||!info[0].startsWith('C109-D3-'))return;
  return {key:info[0],index,title,previous,withdrawn};
}
function slotQuantity(saved,slot){
  if(!saved)return 0;
  if(!saved.title||(saved.title!==slot.title&&saved.title!==slot.previous))return -1;
  return Number.isInteger(saved.qty)&&saved.qty>0&&saved.qty<=99?saved.qty:1;
}
function albumCartStatus(text){
  const status=el('cart-status');
  status.textContent=text;
  status.hidden=!text;
  clearTimeout(albumCartStatus.timer);
  if(text)albumCartStatus.timer=setTimeout(()=>{status.hidden=true},3400);
}
function cartButtons(qty,name){
  return qty<0?'<a href="'+esc(el('map').href)+'" target="_blank" rel="noopener noreferrer">到地图核对清单 ↗</a>':
      qty?'<button type="button" data-step-cart="-1" aria-label="'+(qty>1?'减少 ':'移除 ')+name+'">−</button>'+
        '<output aria-label="数量">'+qty+'</output><button type="button" data-step-cart="1" aria-label="增加 '+name+'"'+(qty>=99?' disabled':'')+'>+</button>':
      '<button type="button" data-step-cart="1" aria-label="加入购物车 '+name+'">＋ 加购</button>';
}
const manualID=id=>/^manual-[1-9]\d{0,5}$/.test(id);
const priceOK=n=>Number.isSafeInteger(n)&&n>=0&&n<=99999999;
function albumExtras(r){
  const key=cartIndex?.[r.code]?.[0];
  if(!key?.startsWith('C109-D3-')||r.venue?.mode)return '';
  return '<div class="own-rows" data-own-rows></div><p class="chosen" hidden data-chosen aria-live="polite"></p>'+
    '<details class="own-entry"'+(r.walkIn.length?'':' open')+'><summary>'+(r.walkIn.length?'补充品书上的其他商品':'手填本届商品')+'</summary>'+
    '<form data-own-form><label>品名<input required maxlength="120" autocomplete="off" name="title" placeholder="按品书填写"></label>'+
    '<label>自估单价<input type="number" inputmode="numeric" min="0" max="99999999" step="1" name="estimate" placeholder="¥ 选填"></label>'+
    '<button type="submit">加购</button></form></details>';
}
function drawExtras(panel,list,chosen){
  const box=panel.querySelector('[data-own-rows]');
  if(!box)return;
  const field=panel.querySelector('[data-own-form]');
  for(const input of field.elements)input.disabled=!list;
  const current=box.contains(document.activeElement)?document.activeElement:null;
  const focus=current?.closest('[data-own]')?.dataset.own,step=current?.dataset.stepCart;
  const items=list?.items[cartIndex[opened.code][0]]||{};
  box.innerHTML=Object.entries(items).filter(([id,o])=>manualID(id)&&typeof o?.title==='string').map(([id,o])=>{
    const name=esc(o.title),qty=slotQuantity(o,o);
    chosen.push({qty,price:null,estimate:o.estimate});
    return '<div class="own-item"><div><b>'+name+'</b><small>手填 · '+(priceOK(o.estimate)?'自估 ¥'+fmt(o.estimate):'待核价')+'</small></div>'+
      '<span class="venue-count" data-own="'+id+'">'+cartButtons(qty,name)+'</span></div>';
  }).join('');
  if(focus){
    const row=box.querySelector('[data-own="'+focus+'"]');
    (row?.querySelector('[data-step-cart="'+step+'"]:enabled')||row?.querySelector('button')||panel.querySelector('.own-entry summary')).focus({preventScroll:true});
  }
  const summary=panel.querySelector('[data-chosen]');
  let n=0,sum=0,unknown=0,estimated=false;
  for(const {qty,price,estimate} of chosen){
    n+=qty;
    if(Number.isFinite(price))sum+=qty*price;
    else if(priceOK(estimate)){estimated=true;sum+=qty*estimate}
    else unknown+=qty;
  }
  summary.hidden=!n;
  summary.textContent=n?'本页已选 '+fmt(n)+' 件'+(unknown<n?' · ¥'+fmt(sum)+(estimated?' 含自估':''):'')+(unknown?' · '+fmt(unknown)+' 件待核价':''):'';
}
function changeSelection(list,slot,step,item,estimate){
  const {key,index,title,withdrawn}=slot;
  const items=list.items[key]??={},saved=items[index];
  const old=slotQuantity(saved,slot);
  if(old<0||![1,-1].includes(step)||old+step<0){drawCart();albumCartStatus('清单有更新，请核对后重试。');return false}
  if(old+step>99){albumCartStatus('每款最多记录 99 件。');return false}
  const qty=old+step;
  if(qty){
    list.saved[key]??=1;
    const price=Number.isFinite(item?.price)?item.price:withdrawn||manualID(index)?null:saved?.price??null;
    items[index]={...saved,title,price,qty};
    if(!saved&&price===null&&priceOK(estimate))items[index].estimate=estimate;
  }else delete items[index];
  localStorage.setItem(cartStorage,JSON.stringify(list));
  drawCart();
  albumCartStatus(qty?(old?'已更新数量 · ':'已加购 · ')+title+' × '+qty:'已移除 '+title);
  return true;
}
function addOwnItem(event){
  const form=event.target;
  if(!form.matches('[data-own-form]'))return;
  event.preventDefault();
  const key=cartIndex?.[opened?.code]?.[0];
  if(!key?.startsWith('C109-D3-')||opened.venue?.mode)return;
  const input=form.elements.namedItem('title'),title=input.value.trim();
  const raw=form.elements.namedItem('estimate').value,estimate=raw===''?undefined:Number(raw);
  if(!title){input.focus();return}
  if(title.length>120||raw!==''&&!priceOK(estimate))return;
  try{
    const list=readCart(),items=list.items[key]||{};
    const product=opened.items.find(p=>p.name===title||venueSlot(opened,p)?.title===title)||
      opened.items.find(p=>venueSlot(opened,p)?.previous===title);
    let slot=product&&venueSlot(opened,product);
    if(!slot&&(product||opened.unavailable?.includes(title))){albumCartStatus('该商品不能现场加购，请核对预约或库存说明。');return}
    if(!slot){
      let id=Object.keys(items).find(id=>manualID(id)&&items[id]?.title===title&&items[id]?.estimate===estimate);
      if(!id){
        let n=1;while(items['manual-'+n])n++;
        id='manual-'+n;
        if(!manualID(id))return;
      }
      slot={key,index:id,title};
    }
    if(changeSelection(list,slot,1,product,estimate)){
      form.reset();
      input.focus({preventScroll:true});
    }
  }catch{albumCartStatus('未能保存，请检查浏览器的本地存储权限。')}
}
function drawCart(){
  if(!cartIndex||!opened)return;
  const panel=el('detail-body');
  const controls=panel.querySelectorAll('[data-counter]');
  if(!controls.length&&!panel.querySelector('[data-own-rows]'))return;
  const chosen=[];
  let list;
  try{list=readCart()}catch{}
  for(const control of controls){
    const item=opened.items[Number(control.dataset.counter)],slot=venueSlot(opened,item);
    if(!slot)continue;
    const qty=list?slotQuantity(list.items[slot.key]?.[slot.index],slot):-1;
    const name=esc(item.name);
    const was=control.contains(document.activeElement)?document.activeElement.dataset.stepCart:null;
    control.closest('.product').classList.toggle('in-cart',qty>0);
    control.innerHTML=cartButtons(qty,name);
    if(qty>0){
      const saved=list.items[slot.key][slot.index],price=Number.isFinite(item.price)?item.price:slot.withdrawn?null:saved.price;
      chosen.push({qty,price,estimate:saved.estimate});
    }
    if(was)(control.querySelector('[data-step-cart="'+was+'"]:enabled')||control.querySelector('button:enabled'))?.focus({preventScroll:true});
  }
  drawExtras(panel,list,chosen);
  if(!list)albumCartStatus('无法读取本机购物车，请在会场地图核对。');
}
function updateCart(button){
  const holder=button.closest('[data-counter],[data-own]');
  const key=cartIndex?.[opened?.code]?.[0];
  if(!holder||!key?.startsWith('C109-D3-'))return;
  try{
    const list=readCart(),id=holder.dataset.own;
    let item,slot;
    if(manualID(id)){
      const saved=list.items[key]?.[id];
      if(!saved?.title||saved.title!==holder.closest('.own-item').querySelector('b').textContent){drawCart();return}
      slot={key,index:id,title:saved.title};
    }else{
      item=opened.items[Number(holder.dataset.counter)];
      slot=venueSlot(opened,item);
    }
    if(slot)changeSelection(list,slot,Number(button.dataset.stepCart),item);
  }catch{albumCartStatus('未能保存，请检查浏览器的本地存储权限。')}
}
function product(p,web){
  const counter=!web&&venueSlot(opened,p)?'<span class="venue-count" data-counter="'+opened.items.indexOf(p)+'"></span>':'';
  const cover=p.pictures[0];
  const price=p.reservationOnly?summary(opened,p):Number.isFinite(p.price)?'会场 '+yen(p.price):Number.isFinite(p.proposed)?'预定 '+yen(p.proposed):'会场价待核';
  const refs=p.shops.some(v=>p.source===v.url)?'':(!web&&p.date?'<small>'+esc(shortDate(p.date))+'</small>':'')+origin(p.source);
  const thumb=cover?'<button class="thumb" data-photo="'+cover.id+'" data-idx="'+opened.all.indexOf(p)+'" aria-label="放大 '+esc(p.name)+'">'+thumbnail(cover.id,p.name)+esc(cover.label)+'</button>':'';
  const priceInfo=web?'<span class="subtle">网店商品</span>':'<b class="cash">'+esc(price)+'</b>';
  return '<article class="product" data-product="'+opened.all.indexOf(p)+'">'+thumb+
    '<div><h4>'+esc(p.name)+'</h4><div class="costline">'+priceInfo+refs+counter+'</div>'+
    (p.detail?'<p class="blurb">'+esc(p.detail)+'</p>':'')+
    (p.shops.length?'<div class="stores">'+p.shops.map(shop).join('')+'</div>':Number.isFinite(p.webPrice)?'<p class="subtle">网购参考价 '+yen(p.webPrice)+'</p>':'')+
    (p.pictures.length>1?p.pictures.slice(1).map(v=>'<button class="also" data-photo="'+v.id+'" data-idx="'+opened.all.indexOf(p)+'">'+esc(v.label)+'</button>').join(''):'')+
    '</div></article>';
}
function stage(id){
  const scan=opened.images.find(p=>p.id===id);if(!scan)return;
  const hero=el('hero');
  hero.dataset.photo=id;
  hero.innerHTML='<img alt="'+esc(scan.title)+'" src="'+photo(id)+'"><span class="stamp">'+zoomIcon+'点图放大</span>';
  el('item-source').innerHTML='<span>'+esc(scan.label)+(scan.date?' · '+esc(shortDate(scan.date)):'')+' · '+(opened.images.indexOf(scan)+1)+' / '+opened.images.length+'</span>'+origin(scan.url);
  for(const t of el('detail-body').querySelectorAll('[data-select]'))t.setAttribute('aria-current',String(t.dataset.select===id));
}
function openDetails(r,id){
  if(detail.open)unwatch(el('detail-body'));
  opened=r;
  const first=matching(r);
  el('where').textContent=r.hall+' · '+r.code;
  el('where').classList.toggle('brand',r.brand);
  el('detail-title').textContent=r.name;
  el('faces').innerHTML=accounts(r,true);
  el('creator').innerHTML='<span>'+esc(r.author||(r.brand?'企业展位':'社团'))+'</span>'+r.accounts.map(a=>
    '<a href="https://x.com/'+esc(a.handle)+'" target="_blank" rel="noopener noreferrer">@'+esc(a.handle)+' ↗</a>').join('');
  el('map').href=mapRoot+'#booth='+encodeURIComponent(r.code);
  const panel=el('detail-body');
  const rail=r.images.length>1?'<div class="rail" aria-label="选择图片">'+r.images.map((p,i)=>'<button data-select="'+p.id+'" aria-label="第 '+(i+1)+' 张 '+esc(p.label)+'">'+thumbnail(p.id,p.title)+'</button>').join('')+'</div>':'';
  const stageBlock=r.images.length?'<section class="photos"><button class="hero" id="hero"></button><div class="item-source" id="item-source"></div>'+rail+'</section>':'';
  const title=(t,n)=>'<div class="shelf"><h3>'+t+'</h3><small>'+n+' 件</small></div>';
  const refs=(r.venue?.sources||[]).map((u,i)=>origin(u,r.venue.sources.length>1?'来源 '+(i+1):'核对来源'));
  const venue=r.venue?'<div class="venue-info"><b>现场须知 · '+esc(r.venue.checked)+' 核对</b><p>'+esc(r.venue.conditions)+'</p>'+
    (refs.length<=3?refs.join(' '):refs.slice(0,2).join(' ')+'<details class="more-refs"><summary>另有 '+(refs.length-2)+' 条来源</summary>'+refs.slice(2).join(' ')+'</details>')+'</div>':
    r.checked?'<p class="meta">场贩资料核对 · '+esc(r.checked)+'</p>':'';
  const warn=r.warning?'<p class="blurb">'+esc(r.warning.text)+' '+origin(r.warning.url)+'</p>':'';
  const posts=r.venue?.mode?[]:r.posts.filter(p=>r.brand||!r.venue?.sources.includes(p.url)||p.kind==='notice');
  const priceUpdates=r.images.length?posts.filter(p=>p.kind==='notice'&&/(?:价格|售价|会场价)(?:更正|调整|变更|修正)/.test(p.type)):[];
  const remaining=posts.filter(p=>!priceUpdates.includes(p));
  const before=p=>!r.walkIn.length||p.kind==='notice'||/限购|限量|售罄|完售|变更|撤摊|取消|预约|更正|清点|缺席|库存|停售|延期|取货|撤回|支付|排队|仅收|调整/.test(p.type);
  const announcements=list=>list.map(p=>'<article class="announcement '+(p.kind==='notice'?'alert':'')+'"><div><b>'+esc(p.type)+' · '+esc(shortDate(p.date))+'</b>'+
    origin(p.url)+'</div>'+(p.note?'<p>'+esc(p.note)+'</p>':'')+'</article>').join('');
  const group=(label,list)=>list.length?title(label,list.length)+list.map(p=>product(p,false)).join(''):'';
  const shared=r.menuAt?'<p class="meta">合摊商品和 '+esc(r.menuAt)+' 共用购物车，数量计在 '+esc(r.menuAt)+'。</p>':'';
  const local=r.venue?.mode?'':r.items.length?group('本届场贩',r.walkIn)+group('仅限预约',r.reserved):'<p class="meta">暂未核到逐件会场价。'+(r.images.some(i=>i.kind==='menu')?'可点开品书查看。':'')+'</p>';
  const web=r.web.length?title('网店商品',r.web.length)+'<p class="meta">以下商品仅网售或尚未确认会场供应。</p>'+r.web.map(p=>product(p,true)).join(''):'';
  const corrections=priceUpdates.length?'<section class="price-updates" aria-label="会场价格更正">'+announcements(priceUpdates)+'</section>':'';
  panel.innerHTML=corrections+stageBlock+'<section class="list">'+venue+warn+announcements(remaining.filter(before))+(!r.images.length&&!posts.length&&!r.venue?'<p class="meta">'+(r.adult?'本摊只收录文字和来源。':'暂未核到可展示的本届图片。')+'</p>':'')+shared+local+albumExtras(r)+announcements(remaining.filter(p=>!before(p)))+web+'</section>';
  if(r.images.length)stage(id||matchVariant(r)?.id||first?.pictures[0]?.id||r.images[0].id);
  albumCartStatus('');drawCart();
  if(!detail.open)detail.showModal();
  panel.scrollTop=0;hydrate(panel);
  if(first)panel.querySelector('[data-product="'+r.all.indexOf(first)+'"]')?.scrollIntoView({block:'nearest'});
}
function resetZoom(){
  el('enlarge').classList.remove('zoomed');el('zoom').textContent='放大';
  el('canvas').scrollTo(0,0);
}
function toggleZoom(event){
  const box=el('canvas'),img=el('large'),rect=img.getBoundingClientRect();
  const point=event?.target===img&&event.detail;
  const x=point?(event.clientX-rect.left)/rect.width:.5,y=point?(event.clientY-rect.top)/rect.height:0;
  if(el('enlarge').classList.toggle('zoomed')){
    el('zoom').textContent='还原';
    box.scrollTo(x*img.clientWidth-box.clientWidth/2,y*img.clientHeight-box.clientHeight/2);
  }else resetZoom();
}
function view(r,id,item){
  viewing=r;number=Math.max(0,r.images.findIndex(p=>p.id===id));
  const p=r.images[number];
  el('large').src=photo(p.id);el('large').alt=p.title;
  el('counter').textContent=number+1+' / '+r.images.length;
  const single=(item?.pictures.some(c=>c.id===p.id)?item:null)||(p.kind==='item'||p.kind==='store'?r.all.find(o=>o.pictures.some(c=>c.id===p.id)):null);
  el('name').textContent=r.code+' · '+(p.variant?p.title:single?.name||r.name);
  el('caption').innerHTML=esc(p.label+' · '+summary(r,single))+'　'+origin(p.url);
  for(const b of viewer.querySelectorAll('[data-step]'))b.style.visibility=r.images.length>1?'visible':'hidden';
  el('view-details').hidden=detail.open;
  if(!viewer.open)viewer.showModal();resetZoom();
}
function step(n){const r=viewing;if(r)view(r,r.images[(number+n+r.images.length)%r.images.length].id)}
async function start(){
  if(packed){
    data=JSON.parse(packed.textContent);
  }else{
    const resp=await fetch('./data/sale-index.json?v=1228art58');
    if(!resp.ok)throw Error('Unable to load album');
    const index=await resp.json();
    data=index.entries;
    if(index.cart){
      cartIndex=index.cart;
      el('album-bag').hidden=false;
      window.addEventListener('storage',e=>{
        if(detail.open&&(e.key===cartStorage||e.key===null))drawCart();
      });
      window.addEventListener('pageshow',e=>{if(e.persisted&&detail.open)drawCart()});
    }
    for(const id of index.thumbs)thumbs.add(id);
  }
  el('home').href=mapRoot;
  const latest=data.reduce((date,r)=>r.date>date?r.date:date,'');
  el('info').textContent=(packed?'离线 · ':'')+'公告至 '+shortDate(latest)+' · 点摊位看价格';
  for(const h of '东1馆 东2馆 东3馆 东7馆 西1馆 西2馆 西3馆 西4馆 南1馆 南2馆 南3馆 南4馆'.split(' '))el('hall').add(new Option(h,h));
  // Mirror verified joint menus only for display. Do not create new cart slots.
  for(const r of data){
    if(!r.menuAt)continue;
    const owner=data.find(x=>x.code===r.menuAt);
    if(!owner?.items.length||r.items.length||r.venue?.mode||owner.venue?.mode){
      delete r.menuAt;
      continue;
    }
    r.items=owner.items.map(p=>({...p,pictures:p.pictures.filter(pic=>r.images.some(img=>img.id===pic.id))}));
  }
  data.forEach(classify);
  el('q').oninput=el('hall').onchange=change;
  el('more').onclick=more;
  el('reset').onclick=reset;
  el('tabs').onclick=e=>{
    const btn=e.target.closest('[data-filter]');if(!btn)return;
    const key=Number(btn.dataset.filter);
    if(key===-1)choices.clear();else if(choices.has(key))choices.delete(key);else choices.add(key);
    change();el('tabs').querySelector('[data-filter="'+key+'"]').focus({preventScroll:true});
  };
  el('grid').onclick=e=>{
    const button=e.target.closest('button');if(!button)return;
    const d=button.dataset;
    if(d.view!=null)view(data[d.view],d.pic,matching(data[d.view]));
    else if(d.id!=null)openDetails(data[d.id]);
  };
  el('detail-body').onsubmit=addOwnItem;
  el('detail-body').onclick=e=>{
    const btn=e.target.closest('button');if(!btn)return;
    if(btn.dataset.stepCart)return updateCart(btn);
    if(btn.dataset.select)stage(btn.dataset.select);
    if(btn.dataset.photo)view(opened,btn.dataset.photo,opened.all[btn.dataset.idx]);
  };
  el('faces').onclick=e=>{
    const btn=e.target.closest('[data-account]');
    if(btn)showPortrait(opened.accounts[btn.dataset.account]);
  };
  for(const d of [detail,viewer])d.addEventListener('click',e=>{
    if(e.target===d||e.target.closest('[data-dismiss]'))d.close();
  });
  const linkedSeat=()=>new URLSearchParams(location.hash.slice(1)).get('booth');
  detail.onclose=()=>{
    if(detail.open)return;
    unwatch(el('detail-body'));el('detail-body').replaceChildren();opened=null;
    if(!packed&&linkedSeat())history.replaceState(history.state,'',location.pathname+location.search);
  };
  el('view-details').onclick=()=>{viewer.close();openDetails(viewing,viewing.images[number].id)};
  el('enlarge').onclick=el('zoom').onclick=toggleZoom;
  for(const b of viewer.querySelectorAll('[data-step]'))b.onclick=()=>step(Number(b.dataset.step));
  viewer.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}};
  show();
  // Following another booth link in this tab changes only the fragment.
  // Dismiss the prior photo and use the new booth's items and cart slots.
  function followSeat(){
    const seat=linkedSeat();
    if(viewer.open)viewer.close();
    if(seat&&detail.open&&opened?.code===seat)return;
    const row=seat&&data.find(v=>v.code===seat);
    if(row)openDetails(row);
    else if(detail.open)detail.close();
  }
  window.addEventListener('hashchange',followSeat);
  followSeat();
}
start().catch(e=>{el('count').textContent='图册载入失败，请刷新后重试。';console.error(e)});
