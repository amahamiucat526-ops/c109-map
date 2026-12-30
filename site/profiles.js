import {MAX_HEAT} from './scoring.js';
import {breakdown as scoreBreakdown,fansExcluded} from './score-editor.js';
import {sheetSection,sheetPreview,sheetTitle,findSheet} from './sale-view.js';
import {bindPicture} from './personal-art.js';
import {identity,brandAccounts,mountAvatars,xHandle,portraitCheck} from './x-avatars.js';
import {profileStats} from './social.js';
import {heatLabel} from './heat.js';
import {quantity,totals,validYen} from './itinerary.js';
import {mountGallery} from './gallery.js';
import {$,html,icon,pressed} from './ui.js';
import {guide,byKey,byLabel,byHall,ready,fmt,user,persist,plannedItems,ipName,genreName,accent,price,profileURL,cosZones} from './guide.js';
import {workPanel} from './book-search.js';
import {heart,meter,fromBatch} from './discover.js';
import {canOrder,onlineLinks,orderableProducts,shops,storeReference} from './online.js';
import {saleImage,salePictures,itemPictures,partial,publicSheet} from './sale-pictures.js';
const external=u=>/^https?:\/\//i.test(u||'')?html(u):'';
const media=u=>u&&u===active?.myPicture?html(u):/^\.\/(?:(?:samples|corp|cos|interiors)\/[^<>"]+|x-faces\/\d{2}\/s?\d{2,22}\.webp)$/.test(u||'')?html(u):external(u);
const link=(url,txt)=>external(url)?'<a href="'+external(url)+'" target="_blank" rel="noopener noreferrer">'+html(txt)+' '+icon('link')+'</a>':'';
function thumbnail(url,title,backup,full=false){
  if(!media(url))return '';
  const src=saleImage(url,!full);
  const fallback=backup!==url&&media(backup)&&html(saleImage(backup,true));
  return '<img alt="'+html(title)+'" src="'+html(src)+'"'+(src!==url?' data-remote="'+media(url)+'"':'')+(fallback?' data-backup="'+fallback+'"':'')+
    ' referrerpolicy="no-referrer" loading="lazy">';
}
const note=msg=>'<p class="dim">'+html(msg)+'</p>';
function eventInfo(r){
  const times=(r.times||[]).map(([t,v])=>'<span><b>'+html(t)+'</b>'+html(v)+'</span>').join('');
  const sources=(r.notices||[]).map(f=>'<div class="event-source"><div><b>C109 · '+(f.type==='tickets'?'参与条件':'公告')+'</b>'+link(f.url,f.source)+'</div><p>'+html(f.text)+'</p></div>').join('');
  return (times?'<div class="event-timeline">'+times+'</div>':'')+
    (sources?'<details class="explain"><summary>C109 参与规则与公告</summary>'+sources+'</details>':'');
}
const channel={p:'Pixiv',melon:'Melonbooks',dlsite:'DLsite',fanza:'FANZA',toranoana:'虎之穴'};
const dateInt=n=>n?String(n).replace(/^(\d{4})(\d\d)(\d\d)$/,'$1.$2.$3'):'—';
const labelFor=o=>o.kind==='set'?'套装':o.kind==='menu'?'品书':o.kind==='work'?'作品':'单品';
function enterpriseItems(r){
  if(r.items?.length)return r.items.map(o=>({...o,kind:/セット|套装|\bset\b/i.test(o.name)?'set':'item',title:o.name,event:'C109',price:typeof o.price==='number'?o.price:null}));
  return (r.prices||[]).map(s=>{
    const match=s.match(/^(.*?)\s*[¥￥]([\d,]+)(.*)$/);
    const cost=match?Number(match[2].replaceAll(',','')):null;
    const shop=/通販|网店|网售|线上|线上价/.test(s);
    return {event:'C109',title:match?match[1]+match[3]:s,kind:/套装|set/i.test(s)?'set':'item',
      price:shop?null:cost,shopPrice:shop?cost:null,url:r.sources?.find(u=>!u.includes('Pamphlet.pdf'))||r.url};
  });
}
function productList(r){
  const products=r.enterprise?enterpriseItems(r):r.products;
  return products.map((o,i)=>({...o,index:i}));
}
const customKey=k=>/^manual-[1-9]\d{0,5}$/.test(k);
function selectable(r,o){
  return o&&o.event==='C109'&&!o.venueChange&&!o.sameAs&&!o.soldOut&&!o.reservationOnly&&o.kind!=='menu'&&!storeReference(o)&&!r.extra.xNews?.absent;
}
function countButtons(r,i,title){
  const saved=user.items[r.key]?.[i],n=saved?quantity(saved):0;
  const name=html(title),id=html(i);
  if(!n)return '<button type="button" data-pick="'+id+'" aria-pressed="false" aria-label="加入购物车 '+name+'">'+icon('plus')+'加购</button>';
  return '<button type="button" data-pick="'+id+'" aria-pressed="true" aria-label="'+(n===1?'移除 ':'减少 ')+name+'">'+icon('minus')+'</button>'+
    '<output aria-label="数量">'+n+'</output><button type="button" data-cart-plus="'+id+'" aria-label="增加 '+name+'"'+(n===99?' disabled':'')+'>'+icon('plus')+'</button>';
}
function counter(r,i,title){
  return '<span class="cart-counter" data-cart-index="'+html(i)+'" data-cart-title="'+html(title)+'">'+countButtons(r,i,title)+'</span>';
}
function selectButton(r,o){
  return selectable(r,o)?counter(r,o.index,o.title):'';
}
// Joint items use the selling half's keys. Custom notes and manual items stay local.
const menuOwner=r=>r?.menuAt?byLabel.get(r.menuAt)||r:r;
function menuTotal(r){
  const items=plannedItems(r),owner=menuOwner(r);
  if(owner!==r){
    const listed=Object.entries(user.items[owner.key]||{}).filter(([index])=>!customKey(index));
    items.push(...plannedItems(owner,Object.fromEntries(listed)));
  }
  return totals(items);
}
function cartLabel(r){
  const t=menuTotal(r);
  const subtotal=t.n===t.unknown?'待核价':('¥'+fmt(t.total)+(t.unknown?' + ?':'')+(t.estimated?' 含自估':''));
  return icon('box')+'购物车'+(t.n?'<b>'+t.n+' 件 · '+subtotal+'</b>':'')+icon('arrow');
}
function customRows(r){
  return Object.entries(user.items[r.key]||{}).filter(([k])=>customKey(k)).map(([i,o])=>
    '<div class="manual-item"><span><b>'+html(o.title)+'</b><small>手填 · '+(validYen(o.estimate)?'自估 ¥'+fmt(o.estimate):'待核价')+'</small></span>'+
    counter(r,i,o.title)+'</div>').join('');
}
function cartHead(r){
  return '<button type="button" class="cart-link" data-bag="shop" data-shop-key="'+html(menuOwner(r).key)+'" aria-label="查看购物车">'+cartLabel(r)+'</button>';
}
function addFromSheet(r,listed){
  if(r.extra.xNews?.absent||['display','pickup'].includes(r.venueCheck?.mode))return '';
  return '<div data-manual-rows>'+customRows(r)+'</div>'+
    '<details class="manual-entry"'+(listed||!r.hasMarket?'':' open')+'><summary>'+icon('plus')+(listed?'补充品书上的其他商品':'手填本届商品')+'</summary>'+
    '<form data-cart-custom><label>品名<input name="title" maxlength="120" autocomplete="off" required placeholder="按品书填写"></label>'+
    '<label>自估单价<input type="number" inputmode="numeric" min="0" max="99999999" step="1" name="estimate" placeholder="¥ 选填"></label>'+
    '<button type="submit">加购</button></form><p class="sale-warning" data-entry-error role="alert" hidden></p></details>';
}
function refreshCart(r){
  const box=$('stall-info'),manual=box.querySelector('[data-manual-rows]');
  if(manual)manual.innerHTML=customRows(r);
  for(const el of document.querySelectorAll('.cart-counter[data-cart-index]')){
    const i=el.dataset.cartIndex,was=el.contains(document.activeElement),plus=was&&document.activeElement.hasAttribute('data-cart-plus');
    const next=countButtons(customKey(i)?r:menuOwner(r),i,el.dataset.cartTitle);
    if(el.innerHTML!==next)el.innerHTML=next;
    if(was)(el.querySelector(plus?'[data-cart-plus]:enabled':'[data-pick]')||el.querySelector('button'))?.focus({preventScroll:true});
  }
  for(const button of box.querySelectorAll('.cart-link'))button.innerHTML=cartLabel(r);
}
function reportCart(r,title,delta){
  const t=menuTotal(active||r),info=$('stall-info').querySelector('[data-cart-status]');
  if(info)info.textContent=(delta>0?'已加购 ':delta<0?'已减少 ':'已移除 ')+title+'。本摊 '+t.n+' 件。';
}
function adjustCart(r,i,step,estimate){
  const manual=customKey(i);
  const o=manual?null:productList(r)[Number(i)];
  if(!manual&&!selectable(r,o))return;
  const items=user.items[r.key]??={},saved=items[i];
  if(!saved&&(manual||step<0))return;
  const n=(saved?quantity(saved):0)+step;
  if(n>99)return;
  if(!n)delete items[i];
  else{
    user.saved[r.key]??=1;
    items[i]={...(saved||{title:o.title,price:o.price??null}),qty:n};
    if(!saved&&items[i].price==null&&validYen(estimate))items[i].estimate=estimate;
  }
  persist();reportCart(r,(saved||o).title,n?step:0);
}
// Manual entries have a separate namespace so a later catalogue update
// can never assign an unrelated item or price to the saved entry.
document.addEventListener('submit',e=>{
  const form=e.target;
  if(!form.matches('form[data-cart-custom]'))return;
  e.preventDefault();
  if(!active||!$('stall-info').contains(form)||active.extra.xNews?.absent||['display','pickup'].includes(active.venueCheck?.mode))return;
  const data=new FormData(form),title=String(data.get('title')||'').trim(),raw=data.get('estimate');
  if(!title){form.elements.title.focus();return}
  if(raw!==''&&!validYen(Number(raw)))return;
  const owner=menuOwner(active),products=productList(owner);
  const named=o=>o.title===title||o.venueNo&&'No.'+o.venueNo+' · '+o.title===title;
  const found=products.find(o=>selectable(owner,o)&&named(o))||
    products.find(o=>selectable(owner,o)&&o.previousTitle===title);
  const warning=form.parentNode.querySelector('[data-entry-error]');
  warning.hidden=true;
  if(!found&&products.some(o=>(named(o)||o.previousTitle===title)&&
    (o.venueChange||o.event==='C109'&&(o.reservationOnly||o.soldOut)))){
    warning.textContent='该商品不能现场加购，请核对预约或库存说明。';
    warning.hidden=false;
    form.elements.title.focus({preventScroll:true});
    return;
  }
  if(found){
    adjustCart(owner,String(found.index),1,raw===''?undefined:Number(raw));
  }else{
    const items=user.items[active.key]??={};
    const same=Object.keys(items).find(k=>customKey(k)&&items[k].title===title&&items[k].estimate===(raw===''?undefined:Number(raw)));
    if(same)adjustCart(active,same,1);
    else{
      let n=1;while(items['manual-'+n])n++;
      items['manual-'+n]={title,price:null,qty:1,...(raw!==''?{estimate:Number(raw)}:{})};
      user.saved[active.key]??=1;
      persist();reportCart(active,title,1);
    }
  }
  form.reset();form.elements.title.focus({preventScroll:true});
});
function venuePrice(o){
  if(o.detail?.includes('仅网购'))return '仅网购';
  if(storeReference(o))return '网店商品 · 现场未确认';
  if(o.reservationOnly)return '仅限预约'+(Number.isFinite(o.price)?' · '+price(o.price):'');
  if(Number.isFinite(o.price))return o.price===0?'免费配布':'会场 '+price(o.price);
  if(Number.isFinite(o.proposedPrice))return '预定价 '+price(o.proposedPrice)+' · 待确认';
  return '会场价待核';
}
function venueConditions(o){
  if(o.event!=='C109'||!o.detail)return '';
  const rules=o.detail.split(/(?<=[。！？])/u).filter(s=>
    /套内|每件|可单卖|一起出售|先到者|限购|每人|每次结账|[0-9]限(?:制|购)|限 [0-9]|不拆售|单卖|不单售|整盒价|随机单件|仅限.*预约|仅套装|仅随|售完后|限量发售|[0-9]{1,2}:[0-9]{2}.*(?:起|开售|发售)|[0-9]月[0-9]+日限定|仅限 ?18 ?岁/.test(s)&&
    !/限购及年龄要求以展商标识为准|限购.*不详/.test(s));
  return rules.length?'<small class="venue-conditions">'+html([...new Set(rules)].join(''))+'</small>':'';
}
function itemRow(r,o){
  const cost=venuePrice(o);
  const onSale=selectable(r,o);
  const unit=onSale?'<strong class="venue-unit'+(Number.isFinite(o.price)?'':' pending')+'">'+html(cost)+'</strong>':'';
  const number=o.venueNo?'No.'+o.venueNo+' · ':'';
  const sourceURL=o.venueSource||o.url;
  const source=sourceURL?.startsWith('https://x.com/')?'X':/^https:\/\/www\.pixiv\.net\/(?:artworks\/|novel\/show\.php\?id=)\d+/.test(sourceURL||'')?'Pixiv':'';
  const posted=o.event==='C109'&&o.date&&source?' · '+source+' '+o.date.slice(5).replace('-','/'):'';
  const store=shops(o)[0],yen=store?store.shopPrice:o.shopPrice;
  const online=Number.isFinite(yen)?'<small class="online-price">网购 ¥'+fmt(yen)+(o.detail?.includes('起价')?' 起':'')+(store?.status==='preorder'?' · 预购':'')+'</small>':'';
  const pictures=itemPictures(r,o),[caption,src]=pictures[0]||[];
  const image=src?'<span class="product-thumb">'+thumbnail(src,o.title,pictures[1]?.[1])+
    '<small>'+html(caption==='原始配图'?'商品图':caption.replace(' · 局部预览',' · 局部'))+'</small></span>':'';
  return '<div class="item'+(store?.available?' orderable':'')+'"><button class="item-main" data-product="'+o.index+'">'+image+
    '<span><b>'+html(number+o.title)+'</b>'+unit+(onSale?'':'<small>'+labelFor(o)+' · '+cost+html(posted)+'</small>')+venueConditions(o)+online+'</span></button>'+onlineLinks(o)+selectButton(r,o)+'</div>';
}
function webOffers(offers){
  if(!offers.length)return '';
  const n=offers.filter(canOrder).length;
  return '<section class="profile-section"><h4>C109 · 网店商品 <small>'+offers.length+' 条</small></h4>'+
    note('以下商品仅在网上销售或尚未确认场贩，不计入会场预算。灰色「网店页」表示库存待核。')+
    (n&&n<offers.length?onlineToggle(n):'')+
    '<div class="web-list">'+offers.map(o=>{
      const src=o.shopImage||o.image;
      return '<div class="web-offer'+(canOrder(o)?' orderable':'')+'">'+
        (src?photoButton(src,'网店商品 · '+o.title,o.shopImage?o.shopUrl:o.url):'')+
        '<div><b>'+html(o.title)+'</b>'+(o.venueSource?note(o.detail)+link(o.venueSource,'分日品书'):o.detail?.includes('仅网购记录')?note(o.detail):'')+
        '<div class="shop-links">'+onlineLinks(o,true)+'</div>'+
        (o.url!==o.shopUrl?link(o.url,'原始公告'):'')+'</div></div>';
    }).join('')+'</div></section>';
}
function salesNav(r){
  const available=orderableProducts(r);
  const pictures=salePictures(r),n=pictures.length;
  const venue=r.hasMarket;
  if(!venue&&!available.length&&!n)return '';
  const online=available.length===1?onlineLinks(available[0]):available.length?
    '<button data-jump-shop>查看可网购 · '+available.length+icon('arrow')+'</button>':'';
  const gallery=n||r.salesPosts.length&&!r.extra.xNews?.absent?'<a class="album-link" target="_blank" rel="noopener noreferrer" href="./sales.html#booth='+encodeURIComponent(r.label)+'">'+(n?icon('camera')+'看贩卖图 · '+n:'场贩图册')+'</a>':'';
  return '<div class="sale-jumps">'+gallery+(venue?'<button data-jump-sale>本届场贩'+icon('arrow')+'</button>':'')+online+'</div>';
}
function onlineToggle(n){
  return '<button type="button" class="shop-toggle" data-only-online aria-pressed="false">只看可网购 · '+n+'</button>';
}
function priceNotice(post){
  return post.kind==='notice'&&/(?:价格|售价|会场价)(?:更正|调整|变更|修正)/.test(post.type);
}
function saleAlert(post){
  if(priceNotice(post))return true;
  if(post.kind==='menu'&&/^(?:品书与延期提醒|品书更新提醒)$/.test(post.type))return true;
  return post.kind==='notice'&&/^(?:库存变更|售罄提醒|代售提醒|撤摊提醒|出席更新提醒|新刊限购|新刊调整|部分新刊延期|色纸抽选提醒|色纸竞拍提醒|摊号更正|海报时间变更|卡套到货变更)$/.test(post.type);
}
function salesPost(r,posts=r.salesPosts){
  return posts.filter(p=>!r.venueCheck?.sources.includes(p.url)||p.image||p.kind==='notice'||r.enterprise).map(p=>{
    const source=p.url.startsWith('https://x.com/')?'X 原帖':'Pixiv 原文';
    return '<div class="event-source market-post '+p.kind+'"><div><b>'+html(p.type)+' · '+html(p.date.slice(5).replace('-','/'))+
      '</b>'+link(p.url,source)+'</div>'+(p.note?'<p>'+html(p.note)+'</p>':'')+
      (p.image&&!r.adult?'<div class="photos">'+photoButton(p.image,p.type,p.url)+'</div>':'')+'</div>';
  }).join('');
}
function contact(r){
  const links=[];
  const add=(label,url)=>{if(url&&!links.some(x=>x.url===url))links.push({label,url})};
  if(r.enterprise){
    add('展商官网',r.url);for(const u of r.social||[])if(!xHandle(u))add('社交平台',u);
  }else{
    if(r.pixiv)add('Pixiv','https://www.pixiv.net/users/'+r.pixiv);
    if(r.post)add('本届告知',r.post);
    for(const a of r.extra.links||[])if(!r.handle||xHandle(a.url).toLowerCase()!==r.handle.toLowerCase())add(a.label,a.url);
    add('社团目录',profileURL(r));
  }
  return '<div class="links">'+links.map(l=>link(l.url,l.label)).join('')+'</div>';
}
function metrics(r){
  const m=r.metrics,h=r.history;
  const breakdown=m?'<dl class="metric-grid">'+[
    ['累计销量',fmt(m.sales)],['平台收藏',fmt(m.favorites)],['单作最高',fmt(m.best)],['作品数',fmt(m.titles)],['作品均销',fmt(Math.round(m.sales/Math.max(1,m.titles)))],['最近发行',dateInt(m.latest)]]
    .map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'+
    note((m.shared?'同桌两社团合并统计。':'')+'DLsite / FANZA 历史合计，统计至 2026.11.21。')+
    note('资料来自コミケラボ的历史记录。'):note('未找到可比的数字平台记录。');
  const emptyLabel=fansExcluded(r)?'X 粉丝权重为 0':'暂无数据';
  return '<details class="metrics"><summary><span>热度明细</span>'+(r.score!=null?'<b>'+r.score+' / '+MAX_HEAT+'</b>'+meter(r):'<small>'+emptyLabel+'</small>')+'</summary>'+scoreBreakdown(r)+breakdown+
    (h?'<p>目录记录了 '+h.count+' 届参展，'+h.walls+' 次壁位。涵盖 C'+h.first+' 至 C'+h.last+'。</p>':'')+
    '</details>';
}
function works(r){
  const list=r.works||[];
  const examples=(r.examples||[]).map(([name,url])=>link(url,name)).join('');
  return '<details class="group"><summary>作品与贩卖链接'+(list.length?' · '+list.length:'')+'</summary>'+
    (examples?'<div class="links">'+examples+'</div>':'')+(list.length?'<div class="links">'+list.map(([k,url,adult],i)=>link(url,(channel[k]||k)+' '+(i+1)+(adult?' · 18+':''))).join('')+'</div>':note('暂未核到独立作品链接。'))+
    note('链接来自社团公开资料，未标注本届的作品仅供参考。')+'</details>';
}
function photoButton(src,title,url){
  return '<button class="photo-button" data-picture="'+media(src)+'" data-title="'+html(title)+'" data-ref="'+external(url)+'">'+thumbnail(src,title)+'<span>'+html(title)+' '+icon('search')+'</span></button>';
}
function guests(r){
  const entries=r.enterprise?r.guests||[]:r.owner?[r.owner]:[];
  if(!entries.length)return r.enterprise?note('暂无可确认的第三日 Coser 或嘉宾安排。'):'';
  return '<div class="profile-section"><h4>'+(r.enterprise?'第三日嘉宾与 Coser':'摊主的 Cosplay 作品')+'</h4>'+entries.map(g=>{
    const look=g.look;
    const match=look?'<div class="match-source"><b>'+(look.kind==='role'?'同角色':'同 IP')+' · '+html(look.character)+'</b><small>'+html([look.ip,look.event].join(' · '))+'</small>'+link(look.url,'照片出处')+(look.note?note(look.note):'')+'</div>':
      r.enterprise&&/^(112|1111|1123|1161|1241|1331|1332|1422|2423|2541|2621)$/.test(r.label)&&!/摄影师|导演|主持|SEA Girls|演唱会/.test(g.role)?note((g.image?'嘉宾资料照 · ':'')+'同角色或同 IP 作品待核实'):'';
    const img=look?.image||g.image||g.photo,desc=[g.role,g.time,g.work].filter(Boolean).join(' · ');
    return '<article class="guest">'+(img?photoButton(img,look?g.name+' · '+look.character+' · '+look.event:g.name,look?.url||g.photoSource||g.url||g.source):'')+'<div><b>'+html(g.name)+'</b><p>'+html(desc)+'</p>'+match+link(g.url||g.source,'查看原文')+(g.source&&g.source!==g.url?link(g.source,'作品出处'):'')+(g.profile&&g.profile!==g.url?link(g.profile,'X 主页'):'')+(g.photoSource?link(g.photoSource,'照片来源'):'')+'</div></article>';
  }).join('')+'</div>';
}
function venueNote(r){
  const v=r.venueCheck;
  if(!v)return r.marketChecked?'<p class="market-checked">场贩资料核对 · <time>'+html(r.marketChecked)+'</time></p>':'';
  const links=v.sources.map((url,i)=>link(url,v.sources.length===1?'核对来源':'来源 '+(i+1)));
  const refs=links.length<=3?links.join(''):links.slice(0,2).join('')+
    '<details class="more-refs"><summary>另有 '+(links.length-2)+' 条来源</summary>'+links.slice(2).join(' ')+'</details>';
  return '<aside class="venue-note"><header><strong>现场须知</strong><time datetime="'+html(v.checked)+'">'+html(v.checked)+' 核对</time></header>'+
    '<p>'+html(v.conditions)+'</p><div>'+refs+'</div></aside>';
}
function menuStrip(pages){
  if(!pages.length)return '';
  const tiles=pages.map(p=>photoButton(p.image,p.title+(partial(p.image)?' · 局部预览':''),p.url));
  const wide=tiles.length>9;
  return (wide?'<small class="photo-count">其余 '+tiles.length+' 张本届贩售图 · 可横向滑动</small>':'')+
    '<div class="sales-photos all-sale-photos'+(wide?' many-sale-photos':'')+'">'+tiles.join('')+'</div>';
}
// One post can contain several price sheets. Only a product's assigned
// menu image identifies its page. A shared post URL alone cannot do that.
function menuPages(r,items){
  const menus=new Set((r?.salesMedia||[]).filter(m=>m.kind==='menu').map(m=>m.image));
  const pages=new Map();
  if(menus.size>1)for(const o of items){
    if(!menus.has(o.image))continue;
    const key=saleImage(o.image);
    if(!pages.has(key))pages.set(key,new Set());
    pages.get(key).add(o.index);
  }
  return pages;
}
function bindVenueFilter(box,r){
  const area=box.querySelector('.venue-sales');
  const field=area?.querySelector('[data-venue-filter]'),toggle=area?.querySelector('[data-page-filter]');
  if(!field&&!toggle)return;
  const count=area.querySelector('[data-venue-total]');
  const normalize=t=>t.normalize('NFKC').toLowerCase().replace(/[¥￥,，\s]/g,'');
  const items=Array.from(area.querySelectorAll('.item-list .item'),el=>({
    el,title:normalize(el.textContent),index:Number(el.querySelector('[data-product]').dataset.product)
  }));
  const owner=menuOwner(r);
  const pages=toggle&&menuPages(r,productList(owner).filter(o=>selectable(owner,o)));
  let matches,onlyPage=false;
  const apply=()=>{
    const terms=field?field.value.trim().split(/\s+/).map(normalize):[];
    let n=0;
    for(const {el,title,index} of items){
      el.hidden=(onlyPage&&!matches.has(index))||!terms.every(t=>title.includes(t));
      if(!el.hidden&&(!el.parentNode.classList.contains('only-online')||el.classList.contains('orderable')))n++;
    }
    if(count)count.textContent=n+' / '+items.length;
    if(toggle){
      toggle.hidden=!matches;
      pressed(toggle,onlyPage);
      if(matches)toggle.textContent=onlyPage?'显示全部 · '+items.length+' 项':'只看本图 · '+matches.size+' 项';
    }
  };
  field?.addEventListener('input',apply);
  area.querySelector('[data-only-online]')?.addEventListener('click',()=>queueMicrotask(apply));
  if(toggle)toggle.onclick=()=>{onlyPage=!!matches&&!onlyPage;apply()};
  apply();
  if(toggle&&pages.size>1)return image=>{
    matches=image&&pages.get(saleImage(image));
    if(!matches)onlyPage=false;
    apply();
  };
}
function sales(r,withGallery=false,afterSale=''){
  const list=productList(r),all=list.filter(o=>o.event==='C109');
  const owner=menuOwner(r);
  const current=owner===r?all.filter(o=>!storeReference(o)):productList(owner).filter(o=>selectable(owner,o));
  const walkIn=current.filter(o=>!o.reservationOnly),reserved=current.filter(o=>o.reservationOnly);
  // Display the exhibitor's printed numbers without moving saved item IDs.
  if(walkIn.some(o=>o.venueNo))walkIn.sort((a,b)=>(a.venueNo??Infinity)-(b.venueNo??Infinity));
  const rows=items=>items.length?'<div class="item-list">'+items.map(o=>itemRow(owner,o)).join('')+'</div>':'';
  const onlineOnly=webOffers([...all.filter(storeReference),...r.shopOnly]);
  const nOnline=current.filter(canOrder).length;
  const direct=salePictures(r).filter(p=>p.kind!=='store');
  const pages=[...direct,publicSheet(r),...r.salesMedia].filter(Boolean);
  const shown=new Set(withGallery?[saleImage(salePictures(r)[0]?.image)]:[]);
  const images=menuStrip(pages.filter(p=>{
    const key=saleImage(p.image);
    if(shown.has(key))return false;
    shown.add(key);return true;
  }));
  const canBuy=!r.extra.xNews?.absent&&!['display','pickup'].includes(r.venueCheck?.mode);
  const gallery=(r.menus||[]).filter(u=>!shown.has(saleImage(u))).map((u,i)=>photoButton(u,'品书 / 新刊图 '+(i+1),profileURL(r))).join('');
  const history=r.enterprise?'':['C108','C107','其他'].map(n=>{
    const subset=list.filter(o=>!o.fromSheet&&!o.sameAs&&o.event!=='旧预告'&&(n==='其他'?!['C109','C108','C107','本届已撤回'].includes(o.event):o.event===n));
    const sheets=(r.sheets||[]).filter(s=>s.event===n);
    if(!subset.length&&!sheets.length&&n==='其他')return '';
    const count=sheets.flatMap(s=>s.items).filter(o=>Number.isFinite(o.price)).length;
    return '<details class="group history-group"><summary>'+(n==='其他'?'其他作品':n+' 往届商品')+
      (count?' · '+count+' 项会场价':sheets.length?' · 品书与图片':subset.length?' · '+subset.length:'')+'</summary>'+
      sheets.map(s=>sheetSection(s)).join('')+
      (subset.some(o=>o.shopPrice)?'<p class="sale-warning">通販参考价 · 与会场价分列</p>':'')+
      (subset.map(o=>itemRow(r,o)).join('')||(!sheets.length?note('暂未核到这一届的商品资料。'):''))+'</details>';
  }).join('');
  if(r.extra?.xNews?.absent)return '<section class="profile-section venue-sales"><h4>C109 · 第三日缺席</h4>'+salesPost(r)+'</section>'+onlineOnly+history;
  if(r.venueCheck?.mode&&!current.length){
    const label=r.venueCheck.mode==='display'?'第三日仅展示':'预约领取';
    return '<section class="profile-section venue-sales"><h4>C109 · '+label+'</h4>'+venueNote(r)+images+'</section>'+onlineOnly+history;
  }
  const tags=r.tags.length;
  const priced=walkIn.some(o=>Number.isFinite(o.price));
  const banner=!withGallery&&walkIn.length&&canBuy?
    '<div class="price-band"><b>'+html(r.label)+' · '+(priced?'会场价目表':'本届商品')+'</b><small>12.31 · 第三日</small></div>':'';
  const state=!withGallery&&!walkIn.length&&!reserved.length&&!r.venueCheck?
    '<p class="no-sale-photo">'+(r.hasMarket?'尚未核实可展示的第三日品书和逐件售价。可按现场标价手填加购。':'尚未核实第三日贩售信息。可按现场标价手填加购。')+'</p>':'';
  const source=banner&&r.hasMenu&&priced?'<p class="sale-brief">按本届品书整理，价格单位为日元。</p>':'';
  return '<section class="profile-section venue-sales"><div class="venue-heading"><h4>C109 · 本届贩卖'+(current.length?' <small>'+current.length+' 项</small>':'')+'</h4>'+
    (canBuy?cartHead(r):'')+'</div><span data-cart-status role="status" aria-live="polite"></span>'+
    salesPost(r,r.salesPosts.filter(priceNotice))+
    (withGallery?'<div class="sale-hero sales-photos"><div id="gallery"></div></div>':'')+images+
    salesPost(r,r.salesPosts.filter(p=>saleAlert(p)&&!priceNotice(p)))+
    (r.venueCheck?venueNote(r):'')+
    (r.enterprise?(r.offerings||[]).map(s=>'<p>'+html(s)+'</p>').join(''):'')+
    (gallery?'<div class="photos">'+gallery+'</div>':'')+
    (canBuy&&withGallery&&!reserved.length&&walkIn.length>1&&r.salesMedia.length>1?'<button type="button" class="shop-toggle" data-page-filter aria-pressed="false" hidden></button>':'')+
    (nOnline?'<div class="sales-toolbar"><small>库存和价格以网店为准</small>'+(nOnline<current.length?onlineToggle(nOnline):'')+'</div>':'')+
    (current.length>30?'<label class="venue-filter"><input type="search" data-venue-filter aria-label="在本摊商品中查找" placeholder="本摊内搜商品、作品或价格"><output data-venue-total aria-live="polite"></output></label>':'')+
    (owner!==r?note('合摊商品和 '+owner.label+' 共用购物车，数量计在 '+owner.label+'。'):'')+
    state+banner+rows(walkIn)+source+(reserved.length?'<h4>仅限预约 · 请先核对预订</h4>'+rows(reserved):'')+
    (canBuy?addFromSheet(r,current.length):'')+
    salesPost(r,r.salesPosts.filter(p=>!saleAlert(p)))+(!r.venueCheck?venueNote(r):'')+
    (tags?note('商品分类来自品名或宣传图识别，请对照品书确认。'):'')+
    (!current.length&&!canBuy?note('暂未核到逐件会场售价。'):'')+
    '</section>'+afterSale+onlineOnly+history;
}
function personal(r){
  return '<details class="group"><summary>我的场刊笔记'+(user.notes[r.key]?.text?' · 已记录':'')+'</summary>'+
  '<textarea id="stall-note" maxlength="2000" placeholder="补记 IP、限购数量、品书或其他信息">'+html(user.notes[r.key]?.text)+'</textarea>'+
  '<button class="primary" data-note>保存笔记</button></details>';
}
function chips(r){
  const buttons=r.ips.map(ip=>'<button class="tag" data-filter-ip="'+html(ip)+'">'+html(ipName(ip))+(r.verifiedIPs.includes(ip)?'':' · 关联')+'</button>').join('');
  const themes=r.themes.map(t=>'<button class="tag" data-filter-theme="'+html(t)+'">'+html(t)+'</button>').join('');
  return (buttons?'<div class="chips"><b>IP</b>'+buttons+'</div>':'')+
    '<div class="chips"><b>题材</b>'+themes+'</div>'+
    (r.tags.length?'<div class="chips"><b>商品</b>'+r.tags.map(t=>'<button class="tag" data-filter-tag="'+html(t)+'">'+html(t)+'</button>').join('')+'</div>':'')+
    '<details class="theme-basis"><summary>分类依据与相关排行</summary>'+r.themeInfo.map(t=>'<p>'+html(t.theme)+' · '+(t.url?link(t.url,t.basis):html(t.basis))+'</p>').join('')+
    (r.extra.ipUrl?link(r.extra.ipUrl,'原作信息'):'')+(r.ips.some(ip=>!r.verifiedIPs.includes(ip))?note('关联 IP 含历史作品线索，不保证本次有售。'):'')+
    (!r.enterprise?r.ips.map(ip=>'<button data-rank-ip="'+html(ip)+'">'+html(ipName(ip))+' 排行 '+icon('arrow')+'</button>').join(''):'')+'</details>';
}
let active=null,activeBooks=null;
export function renderRecord(r,books=null){
  activeBooks=books;
  active=r;
  if(!r){$('stall-info').hidden=true;return}
  const box=$('stall-info');
  $('room-info').classList.add('show-record');box.hidden=false;
  const code=r.marker.label;
  const directSale=!r.extra.xNews?.absent&&!r.venueCheck?.mode;
  const hasCurrent=directSale&&(salePictures(r).some(p=>p.kind!=='store')||r.salesMedia.length);
  const sameDesk=r.enterprise?[]:byHall[r.hall].filter(o=>o.marker===r.marker);
  const pair=sameDesk.length>1?'<div class="pair">'+sameDesk.map(o=>'<button data-record="'+o.key+'" aria-pressed="'+(r.key===o.key)+'">'+html(o.label)+'</button>').join('')+'</div>':'';
  const where=r.enterprise?'企业展位':r.side==='ab'?'整桌':r.marker.aSide?'按朝向推算，以桌贴为准':'左右待核，定位到整桌';
  const back=fromBatch(r)?'<button data-return-picks>'+icon('back')+'返回这批</button>':'';
  const seatInfo='<div class="seat-info"><small>'+where+'</small><button class="go-stall" data-booth-nav="'+html(r.key)+'">'+icon('navigate')+'3D 导航</button></div>';
  const background=salesNav(r)+(hasCurrent?'':'<div id="gallery" data-reference></div>')+'<div class="personal-image"></div>'+
    (r.enterprise&&r.flagship&&!r.avatar?'<div class="flagship-title">代表作品 · '+(link(r.flagship.url,r.flagship.title)||html(r.flagship.title))+'</div>':'')+profileStats(r);
  box.innerHTML='<div class="profile-nav"><button data-back-hall>'+icon('back')+'馆内索引</button>'+(!back&&$('interior').classList.contains('filtered-view')?'<button data-resume-browse>返回筛选</button>':'')+'<button data-section="plan">我的路线 '+icon('arrow')+'</button>'+back+'</div>'+
    '<div class="profile-head"><div><span>'+html(r.area.name)+' · '+html(r.label)+(r.wall?' · 壁位':'')+(r.adult?' · 18+':'')+'</span> '+heatLabel(r,true)+'</div>'+heart(r.key)+'</div>'+
    (r.enterprise?'<div class="x-identity x-brand">'+thumbnail(r.avatar,r.name)+'<h3>'+html(r.name)+'</h3></div>'+brandAccounts(r):identity(r))+
    (pair?'<div class="seat-info seat-switch">'+pair+'<small>'+where+'</small></div>':'')+
    (directSale?sales(r,hasCurrent,seatInfo+background):sales(r)+seatInfo+background)+workPanel(books,r)+
    chips(r)+contact(r)+
    (r.extra.seatWarning?'<p class="seat-warning"><b>请核对摊位号</b>'+html(r.extra.seatWarning.text)+' '+link(r.extra.seatWarning.url,'查看公告')+'</p>':'')+
    (!r.enterprise?metrics(r):'')+
    (r.best?'<div class="best-work"><small>历史单作最高销量 · '+fmt(r.metrics.best)+' 份</small>'+link(r.best.url,(r.best.title||'查看该作品')+(r.best.adult?' · 18+':''))+'</div>':'')+

    (r.label==='2913'?note('展商公告与主办方地图的馆号有差异，图中按官方摊位图定位，请在现场再次核对。'):'')+
    (r.enterprise?'<section class="profile-section"><h4>现场体验与安排</h4>'+eventInfo(r)+((r.experiences||[]).map(t=>'<p>· '+html(t)+'</p>').join('')||note('暂无单独活动时间表。'))+'</section>':'')+
    guests(r)+(r.enterprise?'':works(r))+personal(r)+
    '<div class="links profile-foot">'+(r.enterprise?(r.sources||[]).map((u,i)=>link(u,i?'公告 '+i:'官方手册')).join(''):link(profileURL(r),'社团资料来源'))+
    '<button data-copy>'+icon('copy')+html(r.key)+'</button></div>';
  mountAvatars(box);
  const filterPhoto=bindVenueFilter(box,r);
  const redraw=()=>{
    if(active!==r)return;
    mountGallery($('gallery'),r,filterPhoto);
    bindPicture(box.querySelector('.personal-image'),r,redraw);
  };
  redraw();
  $('room-info').scrollTop=0;
}
window.addEventListener('local-pictures-ready',()=>{
  if(active?.myPicture)renderRecord(active,activeBooks);
});
export function clearRecord(){
  active=null;activeBooks=null;$('room-info').classList.remove('show-record');
  $('stall-info').hidden=true;
}
function zoomCard(title,body){
  $('zoom-title').textContent=title;
  $('zoom-body').innerHTML=body;
  if(!$('zoom-card').open)$('zoom-card').showModal();
  $('zoom-body').scrollTop=0;
}
function fullImage(src,title){return media(src)?'<button data-enlarge title="点按放大或缩小" class="large-media">'+thumbnail(src,title,null,true)+'</button>':''}
function productMedia(o,r){
  const choices=itemPictures(r,o);
  if(!choices.length)return '';
  if(choices.length===1)return fullImage(choices[0][1],o.title)+
    '<small class="media-caption">'+html(choices[0][0])+' · 点图可放大</small>';
  const tabs=choices.map(([label],i)=>'<button type="button" data-show-photo="'+i+
    '" aria-pressed="'+(i===0)+'">'+html(label)+'</button>').join('');
  const panels=choices.map(([label,src],i)=>'<div data-photo-panel="'+i+'"'+(i?' hidden':'')+'>'+
    fullImage(src,o.title+' · '+label)+'</div>').join('');
  return '<div class="product-media"><div class="media-caption" role="group" aria-label="图片来源">'+tabs+'</div>'+panels+'</div>';
}
function openProduct(index,r){
  const o=productList(r).find(p=>p.index===index);if(!o)return;
  const links=onlineLinks(o,true),outlets=shops(o);
  const date=outlets[0]?.asOf;
  zoomCard(o.title,productMedia(o,r)+
    '<div class="detail-text"><b>'+html(o.event)+' · '+labelFor(o)+' · '+venuePrice(o)+'</b>'+
    (links?'<div class="shop-links">'+links+'</div><small class="sale-status">'+(date?html(date)+' 核对。':'')+'库存、运费和最终售价以网店为准。</small>':Number.isFinite(o.shopPrice)?'<p>网购参考价 ¥'+fmt(o.shopPrice)+'</p>':'')+
    (o.imageSource?link(o.imageSource,'图片出处'):'')+(o.venueSource?link(o.venueSource,o.venueNo?'官方品书 PDF':'分日品书'):'')+(o.detail?'<p>'+html(o.detail)+'</p>':'')+(o.proposedPrice?'<p>预定价暂不计入会场合计，可以在购买清单里填写自估单价。</p>':'')+
    (outlets.some(s=>s.url===o.url)?'':link(o.url||r.url,'查看原始来源'))+selectButton(r,o)+'</div>');
}
document.addEventListener('error',e=>{
  if(e.target instanceof HTMLImageElement && e.target.closest('.photo-button,.large-media,.guest,.item-main,.result-row,.x-brand,.sheet-picture,.x-thumb')){
    if(e.target.dataset.remote){
      const original=e.target.dataset.remote;
      delete e.target.dataset.remote;
      e.target.src=original;
      return;
    }
    const backup=e.target.dataset.backup;
    if(backup){
      delete e.target.dataset.backup;
      e.target.src=backup;
      return;
    }
    e.target.hidden=true;
    const frame=e.target.closest('.product-thumb');
    if(frame)frame.hidden=true;
    const b=e.target.closest('.photo-button,.large-media,.sheet-picture');
    if(b&&!b.querySelector('small'))b.insertAdjacentHTML('beforeend','<small>图片暂时无法加载</small>');
    // If a shop withdraws its photo, keep the artist's own image in view.
    const panel=b?.closest('[data-photo-panel="0"]:not([hidden])');
    panel?.closest('.product-media')?.querySelector('[data-show-photo="1"]')?.click();
  }
},true);
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if('showPhoto'in d){
    const media=b.closest('.product-media');
    for(const t of media.querySelectorAll('[data-show-photo]'))pressed(t,t===b);
    for(const p of media.querySelectorAll('[data-photo-panel]'))p.hidden=p.dataset.photoPanel!==d.showPhoto;
    return;
  }
  if('enlarge'in d){
    b.classList.toggle('enlarged');
    b.closest('.sheet-dialog')?.classList.toggle('zooming',b.classList.contains('enlarged'));
  }
  if('picture'in d){
    const sheet=findSheet(active,d.picture);
    if(sheet)zoomCard(sheetTitle(sheet)+' · '+active.name,sheetPreview(sheet,d.picture));
    else if(d.xFace)zoomCard(d.title,'<div class="x-preview">'+fullImage(d.picture,d.title)+portraitCheck(d.xFace)+link(d.ref,'打开 X 主页 @'+d.xFace)+'</div>');
    else{
      const picture=saleImage(d.picture);
      const src=active&&salePictures(active).find(p=>saleImage(p.image)===picture&&p.kind!=='store');
      const owner=menuOwner(active);
      const available=src?productList(owner).filter(o=>selectable(owner,o)):[];
      const direct=available.filter(o=>saleImage(o.image)===picture||o.url===src.url||o.venueSource===src.url);
      const list=direct.length?direct:src?.kind==='menu'&&active.salesMedia.filter(m=>m.kind==='menu').length===1?available:[];
      const pages=menuPages(active,list);
      const page=pages.size>1&&pages.get(picture);
      const rows=items=>items.length?'<div class="zoom-cart">'+items.map(o=>'<div><span><b>'+html(o.title)+'</b><small>'+html(venuePrice(o))+'</small></span>'+selectButton(owner,o)+'</div>').join('')+'</div>':'';
      const entries=page?'<h4>本图商品 · '+page.size+' 项</h4>'+rows(list.filter(o=>page.has(o.index)))+
        '<details class="group"><summary>同帖其他商品 · '+(list.length-page.size)+' 项</summary>'+
        rows(list.filter(o=>!page.has(o.index)))+'</details>':rows(list);
      zoomCard(d.title,fullImage(d.picture,d.title)+entries+link(d.ref,'查看原文'));
    }
  }
  if(!active)return;
  if('jumpShop'in d||'jumpSale'in d){
    const target=$('stall-info').querySelector('jumpShop'in d?'.orderable .shop-link.is-open':'.venue-sales h4');
    if(target){
      if(!target.matches('a'))target.tabIndex=-1;
      target.focus({preventScroll:true});
      (target.closest('.orderable')||target).scrollIntoView({block:'start',inline:'nearest'});
    }
  }
  if('onlyOnline'in d){
    const list=b.closest('.profile-section').querySelector('.item-list,.web-list');
    pressed(b,list.classList.toggle('only-online'));list.scrollTop=0;
  }
  if('backHall'in d){clearRecord();$('selected-booth').hidden=true;$('room-info').scrollTop=0;return}
  if('product'in d)openProduct(+d.product,b.closest('.venue-sales')?menuOwner(active):active);
  if('pick'in d||'cartPlus'in d){
    const i=d.cartPlus??d.pick;
    const owner=customKey(i)?active:menuOwner(active);
    adjustCart(owner,i,'cartPlus'in d||!user.items[owner.key]?.[i]?1:-1);
  }
  if('copy'in d)navigator.clipboard.writeText(active.key).then(()=>b.textContent='已复制').catch(()=>window.getSelection()?.selectAllChildren(b));
  if('note'in d){user.notes[active.key]={text:$('stall-note').value};persist();b.textContent='已保存'}
});
window.addEventListener('atlas-change',()=>{
  if(!active)return;
  refreshCart(active);
});

window.addEventListener('heat-change',()=>{
  if(!active||active.enterprise||!$('interior').open)return;
  const details=$('stall-info').querySelector('.metrics');
  if(!details)return;
  const opened=details.open;
  details.outerHTML=metrics(active);
  $('stall-info').querySelector('.metrics').open=opened;
  const head=$('stall-info').querySelector('.profile-head>div');
  head.querySelector('.heat-score')?.remove();
  head.insertAdjacentHTML('beforeend',heatLabel(active,true));
});
