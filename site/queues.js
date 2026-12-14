import {searchBooths} from './search.js';
import {purposes,shapeFor} from './formation.js';
import {resources} from './social-data.js';
import {estimate} from './forecast.js';
import {icon,html} from './ui.js';
import {queueOrder,how,model} from './forecast.js';
import {records,byHall,user,fmt} from './guide.js';
const type={line:'排队',soldout:'售罄',notice:'公告',tickets:'参与条件'};
export const legend='<span class="key-row"><i data-kind="high"></i>重点留意<i data-kind="mid"></i>可能排队<i data-kind="rule"></i>公告<i data-kind="fans"></i>50 万+</span>';
export const method='<details class="explain"><summary>预测依据与局限</summary><p>'+how+'</p><p>'+model+'</p><p>资料核对至 12 月 14 日。队形和人数仅作示意。列尾、通行方向和临时停排以工作人员及「最後尾」牌为准。</p></details>';
export function schedule(q){
  return q.schedule.length?'<div class="q-timeline">'+q.schedule.map(([t,v])=>'<span><b>'+t+'</b>'+v+'</span>').join('')+'</div>':'';
}
function sources(arr){
  return arr.map(f=>'<div class="q-source"><div><b>'+html(f.event)+' · '+type[f.type]+(!['C107','C108','C109'].includes(f.event)||f.signal==='other'?' · 不计入预测':'')+'</b><a href="'+html(f.url)+'" target="_blank" rel="noopener noreferrer">'+html(f.source)+icon('link')+'</a></div><p>'+html(f.text)+'</p></div>').join('');
}
function chineseNotes(){
 const ref=(url,title)=>'<a href="'+html(url)+'" target="_blank" rel="noopener noreferrer">'+html(title)+' ↗</a>';
 return '<details class="explain field-notes"><summary>中文现场记录与攻略</summary>'+
   resources.map(t=>'<p>'+ref(t.url,t.event+' · '+t.source)+'<br>'+html(t.note)+'</p>').join('')+
   '<p>继续搜索现场分享，未核实的帖子不计入预测。</p>'+
   ref('https://www.xiaohongshu.com/search_result?keyword='+encodeURIComponent('C108 Comiket 排队 社团'),'小红书')+'　'+
   ref('https://www.douyin.com/search/'+encodeURIComponent('C108 Comiket 排队 社团'),'抖音')+'</details>';
}
export function outlook(r){
  if(r.enterprise)return '';
  const q=r.queue;
  const main=(q.now[0]||q.past[0])?.text||q.signals.join(' · ');
  return '<section class="forecast" data-kind="'+q.kind+'"><div class="forecast-head">'+icon('queue')+'<b>'+q.title+'</b><span>'+q.basis+'</span></div>'+
    (q.fans?'<p class="fans-text">X 粉丝超过 50 万，实际排队人数待现场确认。</p>':'')+schedule(q)+(q.level===2&&!q.observed&&!r.enterprise&&q.past.length?'<p>'+html(q.signals.join(' · '))+'</p>':'')+(q.now.length||q.past.length?sources([q.now[0]||q.past[0]]):'<p>'+html(q.level===2?main:'暂无足够的现场资料估计排队情况。')+'</p>')+
    (q.now.length&&q.past.length?sources([q.past[0]]):'')+
    (q.now.length>1||q.past.length>1?'<details><summary>另有 '+(Math.max(0,q.now.length-1)+Math.max(0,q.past.length-1))+' 条公告与记录</summary>'+sources(q.now.slice(1))+sources(q.past.slice(1))+'</details>':'')+
    waitForm(r)+
    '<div class="q-bottom"><button data-show-queues>'+icon('map')+'本馆排队图</button><button data-section="queues">社团排队指南'+icon('arrow')+'</button></div>'+
    (q.listed?'<small>实际列尾以「最後尾」牌及工作人员引导为准。</small>':'')+'</section>';
}
function cue(r){
  const q=r.queue;
  if(q.entry&&q.schedule.length)return q.schedule[0].join(' · ');
  if(q.observed){const f=q.past.find(f=>f.type==='line');return f.event+' · '+f.text}
  if(q.schedule.length)return q.schedule[0].join(' · ');
  if(q.now[0])return q.now[0].text;
  if(q.sold)return q.past[0].event+' · '+q.basis;
  if(q.past.length&&q.level<2)return q.past[0].event+' · 仅供查阅';
  return q.signals.join(' · ');
}
function queueRow(r,local=false){
 const q=r.queue;
 return '<button class="q-row" data-kind="'+q.kind+'" data-queue-key="'+html(r.key)+'">'+
   '<span class="q-code"><small>'+(local?q.title:html(r.area.code)+' · '+q.title)+'</small><strong>'+html(r.label)+'</strong></span>'+
   '<span><b>'+html(r.name)+'</b><small>'+(q.fans?'<em class="fans-text">X '+(r.audience.approx?'约 ':'')+fmt(r.audience.followers)+' 粉丝</em> ':'')+html(cue(r))+'</small></span>'+icon('arrow')+'</button>';
}
export const queueModes=[['','全部'],['fans','X 粉丝超 50 万'],['past','往届记录'],['inferred','多项线索推测'],['high','重点留意'],['saved','我的收藏']];
export function queueList(state,shown){
 const all=records.filter(r=>!r.enterprise&&r.queue.listed);
 const rows=(state.inside?.trim()?searchBooths(state.inside,all):all).filter(r=>!state.qHall||state.qHall===r.hall).filter(r=>{
   const q=r.queue;
   switch(state.qMode){
     case 'fans':return q.fans;
     case 'inferred':return !r.enterprise&&q.level===2&&!q.observed;
     case 'past':return q.past.length;
     case 'high':return q.level===3;
     case 'saved':return user.saved[r.key];
     default:return true;
   }
 }).sort(queueOrder);
 if(state.qMode==='fans')rows.sort((a,b)=>b.audience.followers-a.audience.followers);
 const n=all.filter(r=>r.queue.fans&&(!state.qHall||state.qHall===r.hall)).length;
 return '<div class="q-intro"><div><span>12.31 · 第三日社团</span><strong>'+rows.length+' 个摊位</strong><p>点摊位看队形示意和往届记录</p><button class="fan-shortcut" data-fan-mode aria-pressed="'+(state.qMode==='fans')+'">X 超 50 万粉丝 · '+n+' 摊 '+icon('arrow')+'</button></div><img src="./line-guide.svg" alt="排队请认准最後尾牌"></div>'+legend+method+chineseNotes()+
    rows.slice(0,shown).map(r=>queueRow(r)).join('')+
    (!rows.length?'<p class="empty-guide">此范围内暂无相关记录。缺少资料时无法判断是否排队。</p>':'')+
    (rows.length>shown?'<button data-more class="see-more">显示更多</button>':'');
}
export function hallQueues(id,subset){
 if(byHall[id][0]?.enterprise){
   const list=byHall[id].filter(r=>!subset||subset.has(r.key));
   return '<div class="q-side"><h3>队形示意 <small>'+list.length+' 个企业展位</small></h3><p>按参与目的查看可能的分流。现场是否分队、队尾位置和人数请看当天指引。</p>'+
     list.map(r=>'<button class="q-row" data-kind="rule" data-queue-key="'+html(r.key)+'"><span class="q-code"><small>'+shapeFor(r)+'</small><strong>'+r.label+'</strong></span><span><b>'+html(r.name)+'</b><small>'+purposes(r)+'</small></span>'+icon('arrow')+'</button>').join('')+'</div>';
 }
 const rows=byHall[id].filter(r=>r.queue.listed&&(!subset||subset.has(r.key))).sort(queueOrder);
 return '<div class="q-side"><h3>排队指南 <small>'+rows.length+' 个摊位</small></h3>'+legend+
    '<p>点摊位查看队形示意和依据，队尾请认「最後尾」牌。</p>'+
    (rows.map(r=>queueRow(r,true)).join('')||'<p>当前没有可标记的记录。</p>')+method+
    '<button class="q-other" data-section="queues">社团排队指南 '+icon('arrow')+'</button></div>';
}


const samples=new Map();
function waitForm(r){
  const data=samples.get(r.key)||['','',''];
  return '<details class="wait-form" data-wait="'+html(r.key)+'"><summary>按现场速度估算等待时间</summary>'+
    '<p>看同一条队伍每分钟通过多少人，再数前方剩余人数。连续观察两次可算出范围。</p>'+
    '<div>'+['前方人数','第 1 分钟通过','第 2 分钟通过'].map((v,i)=>'<label>'+v+'<input type="number" inputmode="numeric" min="0" max="99999" placeholder="'+(i===2?'可选':'人')+'" value="'+html(data[i])+'"></label>').join('')+'</div>'+
    '<output aria-live="polite">'+estimate(...data)+'</output><small>用前方人数除以每分钟通过人数，向上取整。仅供当下参考，临时停排或分流后请重新观察。</small></details>';
}
document.addEventListener('input',e=>{
  const box=e.target.closest('[data-wait]');if(!box)return;
  const data=Array.from(box.querySelectorAll('input'),a=>a.value);
  samples.set(box.dataset.wait,data);
  box.querySelector('output').textContent=estimate(...data);
});

