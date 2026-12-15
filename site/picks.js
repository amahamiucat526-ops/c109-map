import {galleryFor} from './gallery.js';
import {descriptor,fmt,records} from './guide.js';
import {html,icon} from './ui.js';
import {heatLabel} from './heat.js';

export const pickModes=[
  ['featured','推荐 · 有图摊位'],['archive','往届品书'],['priced','本届有会场价'],
  ['company','企业展位'],['circle','全部社团'],['all','全场摊位']
];
const current=r=>r.enterprise?r.items||[]:r.products.filter(o=>o.event==='C109');
const priced=p=>Number.isFinite(p.price);
const past=r=>r.sheets?.find(s=>s.items.some(priced))||r.sheets?.[0];
let pools;
function catalogPools(){
  if(pools)return pools;
  const circle=records.filter(r=>!r.enterprise);
  const company=records.filter(r=>r.enterprise);
  const featured=records.filter(r=>!r.adult&&galleryFor(r).length);
  const archive=circle.filter(r=>r.sheets?.length);
  pools={
    all:records,circle,company,featured,archive,
    priced:records.filter(r=>current(r).some(priced)),
    newArt:featured.filter(r=>!r.enterprise&&current(r).some(priced)),
    pastArt:archive.filter(r=>past(r).items.some(priced)),
    brands:featured.filter(r=>r.enterprise),
    art:featured.filter(r=>!r.enterprise)
  };
  return pools;
}

export function pickCandidates(mode,range){
  const pool=catalogPools()[mode];
  if(!range)return pool;
  return pool.filter(r=>r.score!=null&&range.min<=r.score&&r.score<=range.max);
}
// Prefer new booths, then reuse earlier results only when necessary.
export function drawPicks(mode,previous=[],range=null){
  const pool=catalogPools();
  const eligible=pickCandidates(mode,range);
  const skip=new Set(previous.map(r=>r.key)),next=[];
  function take(source){
    const available=source.filter(r=>!skip.has(r.key));
    if(!available.length)return;
    const choice=available[Math.floor(Math.random()*available.length)];
    next.push(choice);
    skip.add(choice.key);
  }
  if(!range&&mode==='archive')take(pool.pastArt);
  if(!range&&mode==='featured'){
    take(pool.newArt);
    take(pool.pastArt);
    take(pool.brands);
    take(pool.art);
    take(pool.art);
  }
  const target=Math.min(5,eligible.length);
  for(let i=next.length;i<target;i++)take(eligible);
  if(next.length<target){
    skip.clear();
    next.forEach(r=>skip.add(r.key));
    while(next.length<target)take(eligible);
  }
  return next;
}

const captions={archive:'往届品书','old-product':'往届商品',cut:'社团图',current:'本届宣传',work:'作者作品',profile:'头像',brand:'展商资料',personal:'我的图片',coser:'角色参考'};
function card(r,mode,heart){
  const pics=r.adult?[]:galleryFor(r);
  const sheet=past(r);
  const now=current(r);
  const archive=sheet&&(mode==='archive'||(!now.some(priced)&&mode!=='priced'));
  const products=archive?sheet.items:now;
  const offer=products.find(o=>priced(o)&&o.kind==='set')||products.find(priced);
  const pic=(archive?pics.find(p=>p.sheet===sheet):offer?.image&&pics.find(p=>p.image===offer.image))||pics[0];
  const caption=pic?.sheet?pic.sheet.event+(pic.sheet.sample?' 作品预览':pic.sheet.excerpt?' 品书节选':' 品书'):captions[pic?.kind]||'参考图';
  const image=pic?'<img src="'+html(pic.image)+'" referrerpolicy="no-referrer" decoding="async" alt=""'+(r.label==='A21ab'&&pic.kind==='cut'?' class="french-thumb"':'')+'><small>'+html(caption)+'</small>':'';
  const period=archive?sheet.event:'C109';
  const highlight=offer?'<span class="pick-price" data-edition="'+period+'"><b>'+period+' ¥'+fmt(offer.price)+'</b> '+html(offer.title||offer.name)+'</span>':
    '<span class="pick-copy">'+html(archive?sheet.caption:r.adult?'18+ · '+descriptor(r):now[0]?.title||now[0]?.name||r.tags.slice(0,3).join(' · ')||r.author||r.area.theme)+'</span>';
  return '<article class="pick-card"><button class="pick-open" data-record="'+html(r.key)+'">'+
    '<span class="pick-preview"><b>'+html(r.area.code)+'</b>'+image+'</span>'+
    '<span class="pick-info"><span class="pick-loc"><b>'+html(r.area.name)+' · '+html(r.label)+'</b>'+heatLabel(r)+'<span>'+html(descriptor(r))+'</span></span>'+
    '<strong>'+html(r.name)+(r.adult?' · 18+':'')+'</strong>'+highlight+'</span></button>'+heart(r.key)+'</article>';
}
export function pickList(mode,batch,heart,range=null){
  const n=pickCandidates(mode,range).length;
  if(!n)return '<div class="empty-guide" role="status">这个范围没有符合条件的摊位。<br>试试切换到「全部社团」或放宽分数范围。<br><button data-band-pick="">清除热度限制</button></div>';
  return '<p class="pick-count" role="status">'+(range?range.min+'–'+range.max+' 分 · ':'')+
    (n<=5?'符合条件的 '+n+' 个摊位已全部显示':'从 '+fmt(n)+' 个摊位中抽出 '+batch.length+' 个')+
    (range?' · 已排除未评分摊位':' · 点摊位看地图和详情')+'</p>'+
    '<div class="pick-listing">'+batch.map(r=>card(r,mode,heart)).join('')+'</div>';
}
export const shuffleIcon='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h2c6 0 8 12 14 12h2m-3-3 3 3-3 3M3 18h2c2 0 3-1 5-4m4-5c2-2 3-3 5-3h2m-3-3 3 3-3 3"/></svg>';
export function catalogTitle(section){
  const title={random:'随机逛摊',plan:'收藏与路线',tags:'搜索与筛选'};
  if(section==='random')return '<span class="pick-title">'+shuffleIcon+'</span>'+title.random;
  return title[section]||'<span class="pick-title ranking">'+icon('rank')+'</span>摊位排行榜';
}
