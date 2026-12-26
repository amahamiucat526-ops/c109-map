import {accountOnly,profileCounts} from './x-counts.js';
import {bestPlace,rangeText,periods} from './scoring.js';
import {sources} from './score-data.js';
import {searchBooths} from './search.js';
import {html,icon} from './ui.js';
import {fmt,records,byLabel,byKey} from './guide.js';
import {annual2025} from './annual-2025.js';
import {xAccounts} from './x-avatars.js';

const pixivURL='https://www.pixiv.net/ranking.php?mode=weekly&date=20261213';
export const platforms=[['x','X 粉丝'],['pixiv','Pixiv 周榜'],['sales','累计销量'],['favorites','平台收藏'],['annual','漫画年榜'],['event','新刊榜']];
const ext=(url,title)=>'<a href="'+html(url)+'" target="_blank" rel="noopener noreferrer">'+html(title)+' '+icon('link')+'</a>';
const number=s=>(s.approx?'约 ':'')+fmt(s.followers);
const workURL=w=>'https://www.pixiv.net/artworks/'+w.work;
function sampleFor(r,handle){
  const key=handle.toLowerCase();
  if(r.audience?.handle.toLowerCase()===key)return r.audience;
  if(Object.hasOwn(profileCounts,key)&&profileCounts[key].project)return {handle,...profileCounts[key]};
  const other=r.extra?.xMembers?.find(m=>m.handle===handle)?.alsoAt;
  const sample=other&&byLabel.get(other)?.audience;
  if(sample?.handle.toLowerCase()===key)return sample;
  const followers=accountOnly[key];
  if(Number.isSafeInteger(followers))return {handle,followers,asOf:'2026-12-15',accountOnly:true,
    source:'https://api.fxtwitter.com/2/profile/'+handle,title:'FxTwitter · X'};
}
export function profileStats(r){
  const handles=xAccounts(r),w=r.weekly;
  if(!handles.length&&!w)return '';
  const rank=handles.length===1?xDirectory().byHandle.get(handles[0].toLowerCase())?.rank:0;
  const board=handles.length?'<button data-platform="x" data-account-query="'+html(handles.length===1?'@'+handles[0]:r.label)+'">'+
    (rank?'本场 X 粉丝榜 · 第 '+fmt(rank)+' 名':handles.length>1?'查看关联账号的 X 排名':'在 X 榜查看账号')+' '+icon('arrow')+'</button>':'';
  return '<div class="public-stats">'+handles.map(handle=>{
    const s=sampleFor(r,handle);
    const saleSource=r.extra?.saleAccounts?.find(m=>m.handle===handle);
    const proof=saleSource?.evidence||r.accountEvidence?.[handle]||r.extra?.xMembers?.find(m=>m.handle===handle)?.evidence||r.profileProof;
    const credit=proof?.startsWith('https://www.comic1.jp/')?'COMIC1 社团名录':
      proof?.startsWith('https://oshinagaki.bmth.dev/event/C108/')?'C108 社团名录':'账号来源';
    const evidence=saleSource?' · '+ext(proof,'本届公告'):r.extra?.handleDisplay?' · 昵称「'+html(r.extra.handleDisplay)+'」':
      proof?' · '+ext(proof,credit):'';
    return '<div><strong>'+ext('https://x.com/'+handle,'X · @'+handle)+'</strong>'+
      (s?'<b>'+number(s)+' 粉丝</b><small>'+html(s.asOf)+' 核对 · '+ext(s.source,s.title)+
        evidence+
        (s.project?' · 作品官方，不计入个人热度':s.accountOnly&&!r.enterprise?' · 仅账号数据，作者身份待核，不计入热度':'')+'</small>':
        '<small>粉丝数待核'+evidence+'</small>')+'</div>';
  }).join('')+
    (w?'<div><strong>'+ext(workURL(w),'Pixiv 上榜作品')+'</strong><b>周榜第 '+w.rank+' 名</b><small>2026.12.07 – 12.13 · '+ext(pixivURL,'官方周榜')+'</small></div>':'')+
    board+(w?'<button data-platform="pixiv">查看 Pixiv 周榜 '+icon('arrow')+'</button>':'')+'</div>';
}

// Accounts are the ranked entities. Keep all linked booths, even if only
// one is confirmed as the author, and leave unverified numbers unranked.
const boards=new Map();
export function xDirectory(hall=''){
  if(boards.has(hall))return boards.get(hall);
  const unique=new Map(),booths=[];
  for(const r of records){
    if(hall&&!(hall==='brands'?r.enterprise:hall==='circles'?!r.enterprise:hall===r.hall))continue;
    const handles=xAccounts(r);
    if(handles.length)booths.push(r);
    for(const handle of handles){
      const key=handle.toLowerCase();
      if(!unique.has(key))unique.set(key,{handle,key,seats:[],rank:0});
      const a=unique.get(key);
      a.seats.push(r);
      a.sample??=sampleFor(r,handle);
    }
  }
  const accounts=[...unique.values()].sort((a,b)=>(b.sample?.followers??-1)-(a.sample?.followers??-1)||a.key.localeCompare(b.key));
  let ranked=0;
  for(const [i,a] of accounts.entries()){
    if(!a.sample)break;
    a.rank=i&&accounts[i-1].sample.followers===a.sample.followers?accounts[i-1].rank:i+1;
    ranked++;
  }
  const board={accounts,booths,ranked,byHandle:unique};
  if(records.length)boards.set(hall,board);
  return board;
}
function xBoard(state,shown,row){
  const {accounts,booths,ranked}=xDirectory(state.socialHall);
  const scope=state.xScope||'all',raw=state.inside?.trim();
  let list=scope==='ranked'?accounts.slice(0,ranked):scope==='pending'?accounts.slice(ranked):accounts;
  const term=raw?.replace(/^@|^https?:\/\/(?:www\.)?(?:x|twitter)\.com\//i,'').split(/[/?#]/)[0].toLowerCase();
  let hits;
  if(term){
    const exact=(raw.startsWith('@')||/^https?:/i.test(raw))?list.find(a=>a.key===term):null;
    if(exact)list=[exact];
    else{
      hits=new Set(searchBooths(raw,booths));
      const seat=byLabel.get(raw)||byKey.get(raw);
      list=list.filter(a=>seat?a.seats.includes(seat):a.key.includes(term)||a.seats.some(r=>hits.has(r)));
    }
  }
  const size=70,pages=Math.ceil(list.length/size),page=Math.max(1,Math.min(pages,Math.ceil(shown/size)));
  const pager=pages<=1?'':'<nav class="account-pages" aria-label="X 账号翻页">'+
    '<button data-x-page="'+(page-1)+'" '+(page===1?'disabled':'')+' aria-label="上一页">'+icon('back')+'</button>'+
    '<select data-x-jump aria-label="跳转到账号页">'+Array.from({length:pages},(_,j)=>'<option value="'+(j+1)+'" '+(j+1===page?'selected':'')+'>'+ (j*size+1)+' – '+Math.min((j+1)*size,list.length)+' / '+fmt(list.length)+'</option>').join('')+'</select>'+
    '<button data-x-page="'+(page+1)+'" '+(page===pages?'disabled':'')+' aria-label="下一页">'+icon('arrow')+'</button></nav>';
  return '<div class="platform-intro"><strong>X · '+fmt(accounts.length)+' 个账号</strong><span>'+fmt(booths.length)+' 个摊位</span>'+
    '<p>按公开粉丝数排序，同一账号只排一次。核对日期和来源见摊位详情。企业、作品官方及作者身份待核的账号不计入社团热度。</p></div>'+
    '<div class="account-controls"><div class="account-scope">'+[['all','全部',accounts.length],['ranked','有粉丝数',ranked],['pending','待核',accounts.length-ranked]].map(([k,label,n])=>'<button data-x-scope="'+k+'" aria-pressed="'+(k===scope)+'">'+label+' <b>'+fmt(n)+'</b></button>').join('')+'</div>'+pager+'</div>'+
    (raw?'<small class="dim">找到 '+fmt(list.length)+' 个账号，保留原排名</small>':'')+
    list.slice((page-1)*size,page*size).map(a=>{
      const main=a.seats.find(r=>hits?.has(r))||a.seats.find(r=>r.audience)||a.seats[0];
      const value='<span class="platform-stat" data-source="x">'+(a.sample?'<b>'+number(a.sample)+'</b><small>'+(main.enterprise?'企业账号':a.sample.project?'作品官方':a.sample.accountOnly?'仅账号 · 作者待核':'X 粉丝')+'</small>':'<small>粉丝数待核</small>')+'</span>';
      const more=a.seats.filter(r=>r!==main).map(r=>'<button data-record="'+html(r.key)+'">'+html(r.area.code+' · '+r.label+' '+r.name)+icon('arrow')+'</button>').join('');
      return row(main,a.rank,'platform',value,'@'+a.handle,a.handle)+(more?'<div class="also-at">同一账号'+more+'</div>':'');
    }).join('')+pager+(list.length?'':'<p class="empty-guide">当前范围没有匹配的 X 账号。</p>');
}

function comparison(){
  const rows=annual2025.map(([author,low,high,label,uid])=>{
    const r=byLabel.get(label);
    const link=r&&String(r.uid)===uid?'<button data-record="'+html(r.key)+'">'+html(r.area.code+' · '+label+' '+r.name)+'</button>':'<span>未匹配</span>';
    return '<li><b>'+rangeText({low,high})+'</b><span>'+html(author)+'</span>'+link+'</li>';
  });
  return '<details class="year-check"><summary>核对 2025 全榜 · 50 位作者与第三日摊位</summary>'+
    '<p>全馆核对结果。合并同作不同版本、上下卷与附属商品后，15 位作者匹配到第三日。其余作者可能另有署名。第 6 名起沿用官方区间，区间内不分先后。</p>'+
    '<ul><li><b>名次</b><b>作者</b><b>第三日摊位</b></li>'+rows.join('')+'</ul></details>';
}
function editionLinks(){
  return '<div class="edition-links">2025 同人新刊前 100'+['C106','C107'].map(k=>{
    const count=records.filter(r=>bestPlace(r,'event',k)?.low<=100).length;
    return '<button data-edition="'+k+'">'+k+' · '+count+' 摊 '+icon('arrow')+'</button>';
  }).join('')+'</div>';
}
export function renderPlatform(state,shown,row){
  const p=state.platform;
  if(p==='x')return xBoard(state,shown,row);
  const pixiv=p==='pixiv',melon=p==='annual'||p==='event',year=p==='annual'&&state.annual==='2025';
  const cap=p==='event'&&state.top100?100:300;
  const book=r=>bestPlace(r,p,state[p]);
  const score=r=>melon?book(r)?.points:pixiv?r.weekly?.rank:r.metrics?.shared?null:r.metrics?.[p];
  const all=records.filter(r=>!r.enterprise&&(!state.socialHall||r.hall===state.socialHall));
  const list=all.filter(r=>Number.isFinite(score(r))&&(p!=='event'||book(r).low<=cap)).sort((a,b)=>(pixiv?1:-1)*(score(a)-score(b))||a.key.localeCompare(b.key));
  const info=melon?((p==='annual'?'Melonbooks 成年商业漫画年榜前 50，按作者匹配。区间为官方公布的名次段。':'Melonbooks 各届作品人气排序前 '+cap+' 中的同人志，按社团和作者匹配，保留原位次。')+
      ' 每摊取最佳名次。原页可能含成人向内容。<br>'+periods(p).filter(k=>!state[p]||state[p]===k).map(k=>ext(sources[p][k].url,k)).join('　')):
      pixiv?'从 '+ext(pixivURL,'Pixiv 官方综合周榜前 500')+' 中按作者 ID 匹配。显示作品原始名次，每摊取最高名次，未获取作者粉丝数。':
      '按コミケラボ收录的 DLsite / FANZA 历史数据排序。剔除同桌合并统计，数据仅供线上作品比较。';
  const filtered=state.inside?.trim()?new Set(searchBooths(state.inside,list)):null;
  const matches=filtered?list.filter(r=>filtered.has(r)):list;
  return '<div class="platform-intro"><strong>'+html(platforms.find(([k])=>k===p)[1])+(melon&&state[p]?' '+state[p]:'')+' · '+fmt(list.length)+' 摊</strong><span>'+(melon?'2026.12.15 核对':pixiv?'2026.12.07 – 12.13':'截至 2026.11.21')+'</span><p>'+info+'</p></div>'+
    (year?comparison()+editionLinks():'')+
    (p==='event'?'<div class="account-scope book-cap">'+[100,300].map(n=>'<button data-book-cap="'+n+'" aria-pressed="'+(cap===n)+'">前 '+n+'</button>').join('')+'</div>':'')+
    matches.slice(0,shown).map((r,i)=>{
      if(filtered)i=list.indexOf(r);
      let rank=i+1;while(rank>1&&score(list[rank-2])===score(r))rank--;
      const amount=melon?'#'+rangeText(book(r)):pixiv?'#'+r.weekly.rank:fmt(score(r));
      const sub=melon?book(r).period:pixiv?'周榜原名次':p==='sales'?'份':'次收藏';
      const value='<span class="platform-stat" data-source="'+p+'"><b>'+amount+'</b><small>'+sub+'</small></span>';
      return row(r,(pixiv||melon)?0:rank,'platform',value,pixiv?'Pixiv · '+r.weekly.count+' 件作品上榜':r.author);
    }).join('')+
    (matches.length>shown?'<button data-more class="see-more">显示更多</button>':'')+
    (matches.length?'':'<p class="empty-guide">当前范围还没有匹配到这项数据。</p>');
}
