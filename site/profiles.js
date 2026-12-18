import {MAX_HEAT} from './scoring.js';
import {breakdown as scoreBreakdown} from './score-editor.js';
import {sheetSection,sheetPreview,sheetTitle,findSheet} from './sale-view.js';
import {bindPicture} from './personal-art.js';
import {identity,brandAccounts,mountAvatars,xHandle} from './x-avatars.js';
import {profileStats} from './social.js';
import {heatLabel} from './heat.js';
import {mountGallery} from './gallery.js';
import {$,html,icon,pressed} from './ui.js';
import {guide,byKey,byHall,ready,fmt,user,persist,ipName,genreName,accent,price,profileURL,cosZones} from './guide.js';
import {workPanel} from './book-search.js';
import {heart,meter,fromBatch} from './discover.js';
const external=u=>/^https?:\/\//i.test(u||'')?html(u):'';
const media=u=>u&&u===active?.myPicture?html(u):/^\.\/(samples|corp|cos|interiors)\/[^<>"]+$/.test(u||'')?html(u):external(u);
const link=(url,txt)=>external(url)?'<a href="'+external(url)+'" target="_blank" rel="noopener noreferrer">'+html(txt)+' '+icon('link')+'</a>':'';
const thumbnail=(url,title)=>media(url)?'<img alt="'+html(title)+'" src="'+media(url)+'" referrerpolicy="no-referrer" loading="lazy">':'';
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
const picked=(r,i)=>!!user.items[r.key]?.[i];
function selectButton(r,o){
  if(o.event!=='C109'||o.kind==='menu')return '';
  return '<button data-pick="'+o.index+'" aria-pressed="'+picked(r,o.index)+'" aria-label="选购 '+html(o.title)+'">'+icon(picked(r,o.index)?'check':'plus')+'</button>';
}
function itemRow(r,o){
  const cost=typeof o.price==='number'?price(o.price):o.shopPrice?'通販 ¥'+fmt(o.shopPrice):'价格待核';
  const posted=o.event==='C109'&&o.date&&/^https:\/\/x\.com\/\w+\/status\/\d+/.test(o.url||'')?' · X '+o.date.slice(5).replace('-','/'):'';
  return '<div class="item"><button class="item-main" data-product="'+o.index+'">'+thumbnail(o.image,o.title)+
    '<span><b>'+html(o.title)+'</b><small>'+labelFor(o)+' · '+cost+html(posted)+'</small></span></button>'+selectButton(r,o)+'</div>';
}
function salesPost(r){
  const post=r.extra?.xNews;
  if(!post||r.enterprise)return '';
  const caption=[post.title,post.spec].filter(Boolean).join(' · ');
  return '<div class="event-source"><div><b>'+html(post.type)+' · '+html(post.date.slice(5).replace('-','/'))+
    '</b>'+link(post.url,'X 原帖')+'</div>'+(caption?'<p>'+html(caption)+'</p>':'')+
    (post.image&&!r.adult?'<div class="photos">'+photoButton(post.image,post.type,post.url)+'</div>':'')+'</div>';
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
    link(profileURL(r),'核对历史数据'):note('未找到可比的数字平台记录。');
  return '<details class="metrics"><summary><span>热度明细</span>'+(r.score!=null?'<b>'+r.score+' / '+MAX_HEAT+'</b>'+meter(r):'<small>暂无数据</small>')+'</summary>'+scoreBreakdown(r)+breakdown+
    (h?'<p>目录记录了 '+h.count+' 届参展，'+h.walls+' 次壁位。涵盖 C'+h.first+' 至 C'+h.last+'。</p>'+link('https://comicmarket-labo.com/labo/veterans/','参展记录'):'')+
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
function sales(r){
  const list=productList(r),current=list.filter(o=>o.event==='C109');
  const gallery=(r.menus||[]).map((u,i)=>photoButton(u,'品书 / 新刊图 '+(i+1),profileURL(r)+'#oshimg')).join('');
  const history=r.enterprise?'':['C108','C107','其他'].map(n=>{
    const subset=list.filter(o=>!o.fromSheet&&(n==='其他'?!['C109','C108','C107'].includes(o.event):o.event===n));
    const sheets=(r.sheets||[]).filter(s=>s.event===n);
    if(!subset.length&&!sheets.length&&n==='其他')return '';
    const count=sheets.flatMap(s=>s.items).filter(o=>Number.isFinite(o.price)).length;
    return '<details class="group history-group"'+(n==='C108'&&subset.length&&!sheets.length?' open':'')+'><summary>'+(n==='其他'?'其他作品':n+' 往届商品')+
      (count?' · '+count+' 项会场价':sheets.length?' · 品书与图片':subset.length?' · '+subset.length:'')+'</summary>'+
      sheets.map(s=>sheetSection(s)).join('')+
      (subset.some(o=>o.shopPrice)?'<p class="sale-warning">通販参考价 · 与会场价分列</p>':'')+
      (subset.map(o=>itemRow(r,o)).join('')||(!sheets.length?note('暂未核到这一届的商品资料。'):''))+'</details>';
  }).join('');
  if(r.extra?.xNews?.absent)return '<section class="profile-section"><h4>C109 · 第三日缺席</h4>'+salesPost(r)+'</section>'+history;
  const tags=r.tags.length;
  return '<section class="profile-section"><h4>C109 · 本届贩卖'+(current.length?' <small>'+current.length+' 条</small>':'')+'</h4>'+
    salesPost(r)+
    (r.enterprise?(r.offerings||[]).map(s=>'<p>'+html(s)+'</p>').join(''):'')+
    (tags?note('商品分类来自品名或宣传图识别，请对照品书确认。'):'')+
    (gallery?'<div class="photos">'+gallery+'</div>':'')+
    (r.hasMenu?link(profileURL(r)+'#oshimg','查看社团原图'+(r.adult?' · 18+':'')):'')+
    (current.length?'<div class="item-list">'+current.map(o=>itemRow(r,o)).join('')+'</div>'+note('点开查看详情，＋ 加入购物清单。通販价不计入会场预算。'):note(r.extra?.xNews?'逐件会场价待核，预告不计入预算。':'暂未核到逐件会场售价。可通过上方链接追踪公告。'))+
    '</section>'+history;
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
  const sameDesk=r.enterprise?[]:byHall[r.hall].filter(o=>o.marker===r.marker);
  const pair=sameDesk.length>1?'<div class="pair">'+sameDesk.map(o=>'<button data-record="'+o.key+'" aria-pressed="'+(r.key===o.key)+'">'+html(o.label)+'</button>').join('')+'</div>':'';
  const where=r.enterprise?'企业展位':r.side==='ab'?'整桌':r.marker.aSide?'按朝向推算，以桌贴为准':'左右待核，定位到整桌';
  const back=fromBatch(r)?'<button data-return-picks>'+icon('back')+'返回这批</button>':'';
  box.innerHTML='<div class="profile-nav"><button data-back-hall>'+icon('back')+'馆内索引</button>'+(!back&&$('interior').classList.contains('filtered-view')?'<button data-resume-browse>返回筛选</button>':'')+'<button data-section="plan">我的路线 '+icon('arrow')+'</button>'+back+'</div>'+
    '<div class="profile-head"><div><span>'+html(r.area.name)+' · '+html(r.label)+(r.wall?' · 壁位':'')+(r.adult?' · 18+':'')+'</span> '+heatLabel(r,true)+'</div>'+heart(r.key)+'</div>'+
    (r.enterprise?'<div class="x-identity x-brand">'+thumbnail(r.avatar,r.name)+'<h3>'+html(r.name)+'</h3></div>'+brandAccounts(r):identity(r))+
    workPanel(books,r)+'<div id="gallery"></div><div class="personal-image"></div>'+(r.enterprise&&r.flagship&&!r.avatar?'<div class="flagship-title">代表作品 · '+(link(r.flagship.url,r.flagship.title)||html(r.flagship.title))+'</div>':'')+profileStats(r)+
    '<div class="seat-info">'+pair+'<small>'+where+'</small><button class="go-stall" data-booth-nav="'+html(r.key)+'">'+icon('navigate')+'3D 导航</button></div>'+chips(r)+contact(r)+
    (!r.enterprise?metrics(r):'')+
    (r.best?'<div class="best-work"><small>历史单作最高销量 · '+fmt(r.metrics.best)+' 份</small>'+link(r.best.url,(r.best.title||'查看该作品')+(r.best.adult?' · 18+':''))+'</div>':'')+

    (r.label==='2913'?note('展商公告与主办方地图的馆号有差异，图中按官方摊位图定位，请在现场再次核对。'):'')+
    (r.enterprise?'<section class="profile-section"><h4>现场体验与安排</h4>'+eventInfo(r)+((r.experiences||[]).map(t=>'<p>· '+html(t)+'</p>').join('')||note('暂无单独活动时间表。'))+'</section>':'')+
    guests(r)+sales(r)+(r.enterprise?'':works(r))+personal(r)+
    '<div class="links profile-foot">'+(r.enterprise?(r.sources||[]).map((u,i)=>link(u,i?'公告 '+i:'官方手册')).join(''):link(profileURL(r),'社团资料来源'))+
    '<button data-copy>'+icon('copy')+html(r.key)+'</button></div>';
  mountAvatars(box);
  const redraw=()=>{
    if(active!==r)return;
    mountGallery($('gallery'),r);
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
function fullImage(src,title){return media(src)?'<button data-enlarge title="点按放大或缩小" class="large-media">'+thumbnail(src,title)+'</button>':''}
function openProduct(index){
  const o=productList(active).find(p=>p.index===index);if(!o)return;
  zoomCard(o.title,fullImage(o.image,o.title)+
    '<div class="detail-text"><b>'+html(o.event)+' · '+labelFor(o)+' · '+price(o.price)+'</b>'+
    (o.shopPrice?'<p>通販参考价 ¥'+fmt(o.shopPrice)+(o.shopUrl?'　'+link(o.shopUrl,'网店'):'')+'</p>':'')+
    '<p>'+html(o.detail)+'</p>'+link(o.url||active.url,'查看原始来源')+selectButton(active,o)+'</div>');
}
document.addEventListener('error',e=>{
  if(e.target instanceof HTMLImageElement && e.target.closest('.photo-button,.large-media,.guest,.item-main,.result-row,.x-brand,.sheet-picture')){
    e.target.hidden=true;
    const b=e.target.closest('.photo-button,.large-media,.sheet-picture');
    if(b&&!b.querySelector('small'))b.insertAdjacentHTML('beforeend','<small>图片暂时无法加载</small>');
  }
},true);
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if('enlarge'in d){
    b.classList.toggle('enlarged');
    b.closest('.sheet-dialog')?.classList.toggle('zooming',b.classList.contains('enlarged'));
  }
  if('picture'in d){
    const sheet=findSheet(active,d.picture);
    if(sheet)zoomCard(sheetTitle(sheet)+' · '+active.name,sheetPreview(sheet,d.picture));
    else if(d.xFace)zoomCard(d.title,'<div class="x-preview">'+fullImage(d.picture,d.title)+link(d.ref,'打开 X 主页 @'+d.xFace)+'</div>');
    else zoomCard(d.title,fullImage(d.picture,d.title)+link(d.ref,'查看原文'));
  }
  if(!active)return;
  if('backHall'in d){clearRecord();$('selected-booth').hidden=true;$('room-info').scrollTop=0;return}
  if('product'in d)openProduct(+d.product);
  if('pick'in d){
    const o=productList(active)[+d.pick];if(!o||o.event!=='C109')return;
    const items=user.items[active.key]??={};
    if(items[o.index])delete items[o.index];
    else {items[o.index]={title:o.title,price:o.price??null};user.saved[active.key]??=1}
    persist();
  }
  if('copy'in d)navigator.clipboard.writeText(active.key).then(()=>b.textContent='已复制').catch(()=>window.getSelection()?.selectAllChildren(b));
  if('note'in d){user.notes[active.key]={text:$('stall-note').value};persist();b.textContent='已保存'}
});
window.addEventListener('atlas-change',()=>{
  if(!active)return;
  document.querySelectorAll('[data-pick]').forEach(b=>{const on=picked(active,+b.dataset.pick);pressed(b,on);b.innerHTML=icon(on?'check':'plus')});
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
