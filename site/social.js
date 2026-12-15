import {bestPlace,rangeText,periods} from './scoring.js';
import {sources} from './score-data.js';
import {searchBooths} from './search.js';
import {html,icon} from './ui.js';
import {fmt,records} from './guide.js';

const pixivURL='https://www.pixiv.net/ranking.php?mode=weekly&date=20261213';
export const platforms=[['x','X 粉丝'],['pixiv','Pixiv 周榜'],['sales','累计销量'],['favorites','平台收藏'],['annual','漫画年榜'],['event','新刊榜']];
const ext=(url,title)=>'<a href="'+html(url)+'" target="_blank" rel="noopener noreferrer">'+html(title)+' '+icon('link')+'</a>';
const number=s=>(s.approx?'约 ':'')+fmt(s.followers);
const workURL=w=>'https://www.pixiv.net/artworks/'+w.work;
export function profileStats(r){
  if(!r.audience&&!r.weekly)return '';
  const s=r.audience,w=r.weekly;
  return '<div class="public-stats">'+
    (s?'<div><strong>'+ext('https://x.com/'+s.handle,'X · @'+s.handle)+'</strong><b>'+number(s)+' 粉丝</b><small>'+html(s.asOf)+' 核对 · '+ext(s.source,s.title)+'</small></div>':'')+
    (w?'<div><strong>'+ext(workURL(w),'Pixiv 上榜作品')+'</strong><b>周榜第 '+w.rank+' 名</b><small>2026.12.07 – 12.13 · '+ext(pixivURL,'官方周榜')+'</small></div>':'')+
    '<button data-platform="'+(s?'x':'pixiv')+'">查看平台榜 '+icon('arrow')+'</button></div>';
}
export function renderPlatform(state,shown,row){
  const p=state.platform;
  const followers=p==='x',pixiv=p==='pixiv',melon=p==='annual'||p==='event';
  const book=r=>bestPlace(r,p,state[p]);
  const score=r=>melon?book(r)?.points:followers?r.audience?.followers:pixiv?r.weekly?.rank:r.metrics?.shared?null:r.metrics?.[p];
  const all=records.filter(r=>!r.enterprise&&(!state.socialHall||r.hall===state.socialHall));
  const list=all.filter(r=>Number.isFinite(score(r))).sort((a,b)=>(pixiv?1:-1)*(score(a)-score(b))||a.key.localeCompare(b.key));
  if(followers){
    const seen=new Set();
    for(let i=0;i<list.length;){
      const handle=list[i].audience.handle.toLowerCase();
      if(seen.has(handle))list.splice(i,1);
      else{seen.add(handle);i++}
    }
  }
  const info=melon?((p==='annual'?'Melonbooks 成年商业漫画年榜前 50，按作者匹配。区间表示官方公布的名次段。':'Melonbooks 各届作品人气排序前 300 中的同人志，按社团和作者匹配，保留原位次。')+
      ' 每摊取最佳名次。原页可能含成人向内容。<br>'+periods(p).filter(k=>!state[p]||state[p]===k).map(k=>ext(sources[p][k].url,k)).join('　')):
      followers?'按 FxTwitter 获取的 X 粉丝快照排列，同账号只列一次，未核到的账号不参与。点社团可核对账号、日期和来源。':
      pixiv?'从 '+ext(pixivURL,'Pixiv 官方综合周榜前 500')+' 中按作者 ID 匹配。显示作品原始名次，每摊取最高名次，未获取作者粉丝数。':
      '按 '+ext('https://comicmarket-labo.com/c109/gallery/','DLsite / FANZA 历史数据')+' 排序。剔除同桌合并统计，数据仅供线上作品比较。';
  let rank=0;
  const filtered=state.inside?.trim()?new Set(searchBooths(state.inside,list)):null;
  const matches=filtered?list.filter(r=>filtered.has(r)):list;
  return '<div class="platform-intro"><strong>'+html(platforms.find(([k])=>k===p)[1])+' · '+fmt(list.length)+(followers?' 个账号':' 摊')+'</strong><span>'+(melon?'2026.12.15 核对':followers?'2026.12.14–15 快照':pixiv?'2026.12.07 – 12.13':'截至 2026.11.21')+'</span><p>'+info+'</p></div>'+
    matches.slice(0,shown).map((r,i)=>{
      if(filtered)i=list.indexOf(r);
      rank=i+1;while(rank>1&&score(list[rank-2])===score(r))rank--;
      const amount=melon?'#'+rangeText(book(r)):followers?number(r.audience):pixiv?'#'+r.weekly.rank:fmt(score(r));
      const sub=melon?book(r).period:followers?'X 粉丝':pixiv?'周榜原名次':p==='sales'?'份':'次收藏';
      const value='<span class="platform-stat" data-source="'+p+'"><b>'+amount+'</b><small>'+sub+'</small></span>';
      return row(r,(pixiv||melon)?0:rank,'platform',value,followers?'@'+r.audience.handle:pixiv?'Pixiv · '+r.weekly.count+' 件作品上榜':r.author);
    }).join('')+
    (matches.length>shown?'<button data-more class="see-more">显示更多</button>':'')+
    (matches.length?'':'<p class="empty-guide">当前范围还没有匹配到这项数据。</p>');
}
