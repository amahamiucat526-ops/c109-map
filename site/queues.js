import {searchBooths} from './search.js';
import {fieldGuide} from './formation.js';
import {resources} from './social-data.js';
import {icon,html} from './ui.js';
import {queueOrder} from './forecast.js';
import {records,byHall,user,fmt} from './guide.js';
const type={line:'排队',soldout:'售罄',notice:'公告',tickets:'参与条件'};
const legend='<span class="key-row"><i data-kind="history"></i>往届排队<i data-kind="note"></i>售罄或公告</span>';
export function schedule(q){
  return q.schedule.length?'<div class="q-timeline">'+q.schedule.map(([t,v])=>'<span><b>'+t+'</b>'+v+'</span>').join('')+'</div>':'';
}
function sources(arr){
  return arr.map(f=>'<div class="q-source"><div><b>'+html(f.event)+' · '+type[f.type]+'</b><a href="'+html(f.url)+'" target="_blank" rel="noopener noreferrer">'+html(f.source)+icon('link')+'</a></div><p>'+html(f.text)+'</p></div>').join('');
}
function chineseNotes(){
 const ref=(url,title)=>'<a href="'+html(url)+'" target="_blank" rel="noopener noreferrer">'+html(title)+' ↗</a>';
 return '<details class="explain field-notes"><summary>中文现场记录与攻略</summary>'+
   resources.map(t=>'<p>'+ref(t.url,t.event+' · '+t.source)+'<br>'+html(t.note)+'</p>').join('')+
   '<p>搜索更多现场分享</p>'+
   ref('https://www.xiaohongshu.com/search_result?keyword='+encodeURIComponent('C108 Comiket 排队 社团'),'小红书')+'　'+
   ref('https://www.douyin.com/search/'+encodeURIComponent('C108 Comiket 排队 社团'),'抖音')+'</details>';
}
export function notices(q){
  return q.now.length?'<details class="explain"><summary>C109 参与规则与公告</summary>'+sources(q.now)+'</details>':'';
}
export function outlook(r){
  const q=r.queue;
  if(!q.listed)return '';
  const first=q.now[0]||q.line||q.past[0];
  const more=[...q.now,...q.past].filter(f=>f!==first);
  return '<section class="queue-record" data-kind="'+q.kind+'"><div class="record-head">'+icon('queue')+'<b>现场记录</b><span>'+html(q.title)+'</span></div>'+
    sources([first])+
    (more.length?'<details><summary>另有 '+more.length+' 条公告与记录</summary>'+sources(more)+'</details>':'')+
    '<div class="q-bottom"><button data-show-queues>'+icon('map')+'本馆记录</button><button data-section="queues">怎样找队尾'+icon('arrow')+'</button></div></section>';
}
function cue(r){
  const q=r.queue;
  return (q.now[0]||q.line||q.past[0])?.text||'';
}
function queueRow(r,local=false){
 const q=r.queue;
 return '<button class="q-row" data-kind="'+(q.listed?q.kind:'fans')+'" data-queue-key="'+html(r.key)+'">'+
   '<span class="q-code"><small>'+(local?q.title:html(r.area.code)+' · '+(q.title||'X 50 万+'))+'</small><strong>'+html(r.label)+'</strong></span>'+
   '<span><b>'+html(r.name)+'</b><small>'+(q.fans?'<em class="fans-text">X '+(r.audience.approx?'约 ':'')+fmt(r.audience.followers)+' 粉丝</em> ':'')+html(cue(r))+'</small></span>'+icon('arrow')+'</button>';
}
export const queueModes=[['','全部记录'],['line','往届排队'],['sold','往届售罄'],['saved','我的收藏'],['fans','X 粉丝超 50 万']];
export function queueList(state,shown){
 const fans=state.qMode==='fans';
 const all=records.filter(r=>!r.enterprise&&(!state.qHall||r.hall===state.qHall));
 const pool=all.filter(r=>fans?r.queue.fans:r.queue.listed);
 const rows=(state.inside?.trim()?searchBooths(state.inside,pool):pool).filter(r=>{
   switch(state.qMode){
     case 'line':return r.queue.line;
     case 'sold':return r.queue.sold;
     case 'saved':return user.saved[r.key];
     default:return true;
   }
 }).sort(fans?(a,b)=>b.audience.followers-a.audience.followers:queueOrder);
 const n=all.filter(r=>r.queue.fans).length;
 return '<div class="q-intro"><div><span>12.31 · 第三日社团</span><strong>'+rows.length+' 个摊位</strong><p>'+(fans?'按 X 粉丝数排序，和排队记录分开统计':'点摊位查看当时的记录与出处')+
    '</p><button class="fan-shortcut" data-fan-mode aria-pressed="'+fans+'">'+(fans?'返回现场记录':'X 超 50 万粉丝 · '+n+' 摊 ')+icon('arrow')+'</button></div><img src="./line-guide.svg" alt="排队请认准最後尾牌"></div>'+
    (fans?'':fieldGuide+chineseNotes()+legend)+
    rows.slice(0,shown).map(r=>queueRow(r)).join('')+
    (!rows.length?'<p class="empty-guide">此范围内暂无相关记录。</p>':'')+
    (rows.length>shown?'<button data-more class="see-more">显示更多</button>':'');
}
export function hallQueues(id,subset){
 const rows=byHall[id].filter(r=>r.queue.listed&&(!subset||subset.has(r.key))).sort(queueOrder);
 return '<div class="q-side"><h3>社团现场记录 <small>'+rows.length+' 个摊位</small></h3>'+legend+
    '<p>标记只指向本届的摊位，往届记录不能用来确定当天队尾。</p>'+
    (rows.map(r=>queueRow(r,true)).join('')||'<p>当前范围暂未收录现场记录。</p>')+
    '<button class="q-other" data-section="queues">靠墙摊与热门摊怎么找队尾 '+icon('arrow')+'</button></div>';
}
