import {tile,watchTiles,showCards} from './artwork.js';
import {heatBands,HOT_HEAT,MAX_HEAT} from './scoring.js';
import {band,heatLayer,heatFocus,hotList} from './heat.js';
import {$,html,icon,pressed} from './ui.js';
import {trail} from './aisle-route.js';
import {planTrip,visitSegments,selected,byKey,byHall,user,cosZones,ready,accent,descriptor,colorForIP,ipName,genreName,genreColor} from './guide.js';

let heatRange="",showTrail=false,mode='ip',focusIP='',current,rects=[],subset=null,focusKey="";
const percent=n=>(n*100).toFixed(4)+'%';
function overlay(r,css,content=''){
  const [l,t,b,d]=r.bbox;
  return '<div class="'+css+'" style="left:'+percent(l)+';top:'+percent(t)+';width:'+percent(b-l)+';height:'+percent(d-t)+'">'+content+'</div>';
}
function flagshipTile(r){
  const title=r.flagship?.title||r.name;
  const image=r.avatar?'<img alt="" decoding="async" referrerpolicy="no-referrer" src="'+html(r.avatar)+'">':'';
  return '<span class="flagship-tile'+(r.flagship?.kind==='character'?' character':'')+'">'+image+
    '<span class="flagship-caption"><small>'+html(r.label)+'</small><b>'+html(title)+'</b></span></span>';
}
// Keep the title on the map until a usable preview has actually loaded.
function showPreviews(){
  for(const img of $('badges').querySelectorAll('.flagship-tile img')){
    const reveal=()=>{
      if(img.naturalWidth<=1||img.naturalHeight<=1){img.remove();return}
      img.classList.toggle('landscape',img.naturalWidth>1.45*img.naturalHeight);
      img.parentElement.classList.add('has-art');
    };
    if(img.complete)reveal();
    else {img.onload=reveal;img.onerror=()=>img.remove()}
  }
}
function colorize(){
  if(!ready||!current||current.id==='d2cos'||!byHall[current.id])return;
  $('interior').classList.toggle('filtered-view',!!subset);
  const range=mode==='heat'?heatRange:'';
  for(const b of $('heat-scale').children)pressed(b,b.dataset.range===range);
  const filtered=!!focusIP||!!subset;
  const matchRow=r=>(!range||band(r.score)===range)&&(!subset||subset.ids.has(r.key))&&(!focusIP||r.ips.includes(focusIP)||String(r.genre)===focusIP||r.tags.includes(focusIP));
  const visible=byHall[current.id].filter(matchRow);
  const thermal=mode==='heat',pictures=mode==='pictures';
  $('interior').classList.toggle('pictures-view',pictures);
  $('art-side').hidden=!pictures;
  if(pictures)showCards(current.id,visible);
  $('interior').classList.toggle('heat-view',thermal);
  $('heat-side').hidden=!thermal;
  if(thermal)$('heat-side').innerHTML=hotList(current,visible,range);
  heatLayer(!showTrail&&(thermal||mode==='ip'&&!filtered)?visible:null,mode,focusKey);
  for(const {node,r} of rects){
    const match=matchRow(r)||(r.marker.aSide==null&&r.side==='a'&&byKey.has(r.key.slice(0,-1)+'b')&&matchRow(byKey.get(r.key.slice(0,-1)+'b')));
    const isFavorite=Boolean(user.saved[r.key]);
    const other=r.marker.aSide==null&&r.side==='a'?byKey.get(r.key.slice(0,-1)+'b'):null;
    const candidate=other&&matchRow(other)&&(!matchRow(r)||(other.score??-1)>(r.score??-1))?other:r;
    const heat=thermal,color=heat?'var(--'+band(candidate.score)+')':accent(r);
    node.style.setProperty('--tone',subset&&!heat?'#0864e5':color);
    node.style.setProperty('--opacity',mode==='plain'||pictures||r.enterprise&&!subset?'0':!match?'.05':heat?(candidate.score==null?(range?'.82':'.05'):'.85'):filtered?'.72':r.ips.length?'.48':'.17');
    node.classList.toggle('marked',match&&filtered&&mode!=='plain');
    node.classList.toggle('starred',isFavorite);
    node.querySelector('title').textContent=r.label+'  '+r.name+' · '+(r.flagship?.title||descriptor(r))+(r.score==null?'':' · 热度 '+r.score);
  }
  const avatars=byHall[current.id].map(r=>{
    const saved=user.saved[r.key];
    const preview=mode==='flagship'&&r.enterprise&&matchRow(r);
    const picture=pictures&&matchRow(r)?tile(r):'';
    if(!preview&&!saved&&!picture)return '';
    return overlay(r,'overlay-cell'+(saved?' starred':''),
      picture+(preview?flagshipTile(r):'')+
      (saved?'<i></i>':''));
  }).join('');
  const trip=showTrail?planTrip(selected()):[];
  if(showTrail)updateTrail(trip);
  $('badges').innerHTML=avatars+(showTrail?trail(trip,current.id):'');
  if(mode==='flagship')showPreviews();
  watchTiles();
  if(pictures){$('plan-hint').textContent='点摊位看大图 · 金色边框为本届社团图 · 空白处尚缺图';return}
  if(filtered){$('plan-hint').textContent=visible.length+' 个匹配摊位 · 点选高亮位置查看详情';return}
  if(showTrail){$('plan-hint').textContent='数字为全程序号 · 虚线只连接本馆连续两站，实际通行以现场为准';return}
  if(mode==='plain')$('plan-hint').textContent='原图 · 点选摊位查看资料';
  else if(mode==='flagship')$('plan-hint').textContent='放大查看作品名与展位号 · 代表图仅供识别，现场商品请看展位详情';
  else $('plan-hint').textContent=mode==='heat'?'热度满分 '+MAX_HEAT+' · 放大可显示更多分数':'深色为关联 IP · 浅色为题材 · 火焰为 '+HOT_HEAT+' 分及以上';
}
function controls(){
  const rows=byHall[current.id],company=current.category==='corporate';
  const buttons=company?[['flagship','作品与商品'],['plain','原图']]:[['ip','IP / 题材'],['pictures','摊图'],['heat','热度'],['plain','原图']];
  const ips=new Map(),genres=new Map();
  for(const r of rows){
    if(company)break;
    genres.set(r.genre,genreName(r));
    for(const ip of r.ips)ips.set(ip,(ips.get(ip)||0)+1);

  }
  const matches=subset?rows.filter(r=>subset.ids.has(r.key)):[];
  const popup='<button class="map-filter" data-hall-filter="'+current.id+'">'+icon('filter')+(subset?'筛选 '+matches.length:'筛选')+'</button>';
  $('layerbar').innerHTML='<div class="layer-choice">'+buttons.map(([key,t])=>'<button data-layer="'+key+'" aria-pressed="'+(key===mode)+'">'+(key==='heat'?icon('flame'):'')+t+'</button>').join('')+'</div>'+
    popup+(subset?'<button class="scope-clear" aria-label="取消高亮筛选" data-unscope>'+icon('close')+'</button>':'');
  const top=[...ips].sort((a,b)=>b[1]-a[1]).slice(0,6);
  const chips=[...top.map(([k,n])=>[k,ipName(k)+' '+n,colorForIP(k)]),...[...genres].map(([k,n])=>[k,n,genreColor[k]])];
  $('legend-detail').innerHTML=company?'':('<div class="chips">'+chips.map(([k,v,c])=>'<button class="tag" data-focus-ip="'+html(k)+'"><i style="background:'+c+'"></i>'+html(v)+'</button>').join('')+'</div>'+
    '<p>IP 含过往作品线索。</p><button data-rank-hall="'+current.id+'">'+icon('rank')+'本馆人气排行</button>');
  if(subset)$('legend-detail').innerHTML='<div class="subset-head"><b>'+matches.length+' 个匹配摊位</b><span>'+html(subset.label)+'</span><button data-resume-browse>返回筛选 '+icon('arrow')+'</button></div>'+
    matches.slice(0,100).map(r=>'<button class="sequence" data-record="'+r.key+'">'+html(r.label)+'　'+html(r.name)+'</button>').join('')+(matches.length>100?'<button data-resume-browse>查看全部</button>':'');
  function select(val){
    focusIP=focusIP===val?'':val;
    if(mode==='plain')mode='ip';
    colorize();
    document.querySelectorAll('[data-layer]').forEach(n=>pressed(n,n.dataset.layer===mode));
    document.querySelectorAll('[data-focus-ip]').forEach(n=>pressed(n,n.dataset.focusIp===focusIP));
  }
  $('legend-detail').onclick=e=>{const b=e.target.closest('[data-focus-ip]');if(b)select(b.dataset.focusIp)};
  if(!$('heat-scale').childElementCount)$('heat-scale').innerHTML='<button data-range="">全部</button>'+
    heatBands.map(({id,min,max,title})=>'<button data-range="'+id+'" data-band="'+id+'" title="'+title+'">'+
      (max===MAX_HEAT?min+'+ '+title:min+'–'+max)+'</button>').join('')+
    '<button data-range="unknown" data-band="unknown">暂无</button>';
  $('heat-scale').onclick=e=>{
    const b=e.target.closest('[data-range]');if(!b)return;
    heatRange=b.dataset.range===heatRange?'':b.dataset.range;
    if($('room-info').classList.contains('show-record'))$('room-info').querySelector('[data-back-hall]')?.click();
    colorize();$('room-info').scrollTop=0;
  };
  $('layerbar').onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    if('unscope'in b.dataset){subset=null;controls();colorize();return}
    if(!b.dataset.layer)return;
    if(['heat','pictures'].includes(b.dataset.layer)&&showTrail){showTrail=false;controls()}
    if(b.dataset.layer)mode=b.dataset.layer;
    if(mode==='pictures'&&$('room-info').classList.contains('show-record'))$('room-info').querySelector('[data-back-hall]')?.click();
    document.querySelectorAll('[data-layer]').forEach(n=>pressed(n,n.dataset.layer===mode));
    colorize();
    if(mode==='pictures')window.dispatchEvent(new Event('picture-zoom'));
  };
}
export function setFocus(r){focusKey=r?.key||'';heatFocus(focusKey)}
export function setupLayer(a,route=false,view='',scope=null){
  subset=scope;focusKey='';heatRange='';
  heatLayer(null,'');$('heat-side').hidden=true;$('interior').classList.remove('heat-view','pictures-view');$('art-side').hidden=true;
  showTrail=route;
  current=a;focusIP='';rects=[];
  mode=view==='pictures'?'pictures':view==='heat'?'heat':a.category==='corporate'?'flagship':'ip';
  $('badges').innerHTML='';$('legend-detail').innerHTML='';
  const visible=ready&&a.id!=='d2cos'&&byHall[a.id];
  $('layerbar').hidden=!visible;
  $('interior').classList.toggle('has-layers',!!visible);
  if(!visible){$('interior').classList.remove('filtered-view');return}
  controls();
  for(const node of $('regions').querySelectorAll('rect[data-key]')){
    const key=node.dataset.key;
    const r=byKey.get(key)||byKey.get(key+'a');
    if(!r)continue;
    rects.push({node,r});
  }
  colorize();
}
window.addEventListener('local-pictures-ready',()=>{if(mode==='pictures')colorize()});
window.addEventListener('atlas-change',colorize);

function updateTrail(trip){
  const visits=visitSegments(trip).filter(s=>s.hall===current.id);
  const list=visits.map(({start,end,visit})=>{
    const previous=trip[start-1],next=trip[end];
    const heading=visits.length>1?'<p><b>第 '+visit+' 次到访</b>'+(previous?' · 从'+html(previous.area.name)+'过来':'')+'</p>':'';
    const stops=trip.slice(start,end).map((r,i)=>'<button class="sequence" data-record="'+r.key+'">'+(start+i+1)+'　'+html(r.label)+' · '+html(r.name)+'</button>').join('');
    const onward=next?'<button class="sequence" data-trail="'+next.hall+'">'+icon('arrow')+'下一站 '+(end+1)+' · '+html(next.area.name)+' '+html(next.label)+'</button>':'';
    return heading+stops+onward;
  }).join('');
  $('legend-detail').innerHTML='<p><b>我的馆内顺序</b> · '+(visits.length?'按全程编号前进，虚线仅供参考。':'本馆没有待逛摊位。')+'</p>'+
    list+'<button data-section="plan">返回我的路线 '+icon('arrow')+'</button>';
}
window.addEventListener('route-change',()=>{
  if(showTrail&&$('interior').open)colorize();
});
window.addEventListener('heat-change',()=>{
  if(!$('interior').open)return;
  colorize();
});
