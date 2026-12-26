import {html,icon} from './ui.js';
import {moveStops,visitSegments,quantity} from './itinerary.js';
import {selected,user,planTrip,routePrefs,setRoutePrefs,saveSequence,persist,fmt,withdrawn} from './guide.js';
import {passage} from './passages.js';
import {openings} from './routes.js';
import {weightsButton} from './score-editor.js';

const grip='<svg viewBox="0 0 18 22" width="18" height="22" aria-hidden="true" fill="currentColor">'+
  [5,11,17].map(y=>'<circle cx="6" cy="'+y+'" r="1.6"/><circle cx="12" cy="'+y+'" r="1.6"/>').join('')+'</svg>';
const pad=n=>String(n).padStart(2,'0');
let compact=false,undo=null;
function handle(kind,index,label,enabled){
  return enabled?'<button type="button" class="trip-grip" data-grip="'+kind+'" data-index="'+index+'" aria-label="移动'+html(label)+'" aria-expanded="false" title="拖动排序，或点击选择位置">'+grip+'</button>':'<span class="grip-space"></span>';
}
function leg(prev,r){
  if(prev===r.hall)return '';
  const path=passage(prev,r.hall);
  return '<details class="leg"><summary>'+icon('nodes')+html(path.label)+'</summary><ol>'+path.steps.map(t=>'<li>'+html(t)+'</li>').join('')+'</ol><button data-jump-path="'+prev+','+r.hall+'">查看这段通路 '+icon('arrow')+'</button></details>';
}
export function renderTrip(list,row){
  const {start,mode}=routePrefs,opening=openings.get(start);
  const done=list.filter(r=>user.visited[r.key]&&!withdrawn(r)),trip=planTrip(list),first=trip[0];
  const canceled=list.filter(withdrawn);
  const sections=visitSegments(trip),fold=compact&&sections.length>1;
  const crossing=opening&&first&&((opening.gate==='east')!==first.hall.startsWith('e'));
  const hint=crossing?'<p class="crossing-note">首站在另一区，入场后请按现场指引跨区。</p>':'';
  const text=mode==='manual'?'按手动顺序出发，新增收藏排在末尾。':mode==='heat'?'全场按热度从高到低，无评分排在最后。':'优先必去摊位，同等条件下优先从入场区开始。';
  const info=mode==='manual'||mode==='heat'?'必去星标仅作提醒，起点只影响首段通路。':'按馆间通道、换层和馆内距离逐站选择。热门优先也会考虑路程。';
  const actions=trip.length?'<div class="trip-overview"><strong>'+trip.length+' 个待逛 <small>· '+sections.length+' 段行程</small></strong>'+
    (undo?'<button data-trip-undo>'+icon('reset')+'撤销</button>':'')+
    (sections.length>1?'<button data-trip-fold>'+icon('layers')+(fold?'展开摊位':'只看馆段')+'</button>':'')+'</div>'+
    '<div class="trip-tip">'+(trip.length>1?'拖动左侧六点可移动'+(fold?'整段行程':'整段或单摊')+'，点按可微调。':'')+'</div>'+hint:'';
  const blocks=sections.map(({start:i,end,visit,hall},j)=>{
    const r=trip[i],prev=i?trip[i-1].hall:start;
    const name=r.area.name+(visit>1?' · 第 '+visit+' 次':'');
    const title='<header class="visit-head">'+handle('hall',j,name+'整段',sections.length>1)+
      '<div><b>'+html(r.area.name)+'</b>'+(visit>1?'<em>返回 · 第 '+visit+' 次</em>':'')+'<small>'+ (end-i)+' 摊</small></div>'+
      '<button class="visit-map" data-trail="'+hall+'">'+icon('map')+'馆内顺序</button></header>';
    const stops=fold?'':trip.slice(i,end).map((stop,k)=>{
      const must=user.saved[stop.key]===2;
      const items=Object.values(user.items[stop.key]||{});
      const note=user.notes[stop.key]?.text;
      return '<div class="trip-stop" data-stop="'+(i+k)+'"><div class="stop-main">'+handle('stop',i+k,stop.area.name+' '+stop.label,trip.length>1)+row(stop,i+k+1,'plan')+'</div>'+
        '<div class="plan-actions"><button data-priority="'+stop.key+'" aria-pressed="'+must+'">'+(must?'★ 必去':'☆ 设为必去')+'</button>'+
        (items.length?'<button data-bag="shop" data-shop-key="'+stop.key+'">已选 '+fmt(items.reduce((n,o)=>n+quantity(o),0))+' 件 '+icon('arrow')+'</button>':'')+
        '<button data-favorite="'+stop.key+'">移出收藏</button></div>'+
        (note?'<p class="line-note">'+html(note)+'</p>':'')+'</div>';
    }).join('');
    return '<section class="trip-visit" data-visit="'+j+'" aria-label="'+html(name)+'">'+title+(fold?'':leg(prev,r))+stops+'</section>';
  }).join('');
  return (canceled.length?'<p class="crossing-note">'+canceled.length+' 个收藏摊位已公告缺席，已从路线及预算中排除。点摊位查看委托变更。</p>'+canceled.map(r=>row(r,0,'favorite')).join(''):'')+
    actions+'<div class="trip-stack">'+blocks+'</div>'+
    (done.length?'<h3 class="done-title">已去过 · '+done.length+'</h3>'+done.map(r=>row(r,0,'plan')).join(''):'')+
    '<div class="trip-info"><details class="explain"><summary>路线依据与注意事项</summary><p>'+text+info+'热度按当前权重计算。开场路线按待机区位置估算，放行门及通行限制以现场为准。'+(opening?.gate==='east'?'12:00 后请改由西南区入场。':'')+'</p></details>'+weightsButton()+'</div>';
}

// A visit is draggable as a block. A booth can be dropped at every gap,
// including between two stops of another hall, splitting that visit in two.
function targets(root,button){
  const hall=button.dataset.grip==='hall',i=+button.dataset.index,trip=planTrip(selected());
  const blocks=hall?visitSegments(trip):trip.map((r,start)=>({start,end:start+1}));
  const nodes=Array.from(root.querySelectorAll(hall?'[data-visit]':'[data-stop]'));
  const {start,end}=blocks[i];
  const label=trip[start].area.name+' · '+(hall?(end-start)+' 摊':trip[start].label);
  const boundary=j=>blocks[j]?.start??trip.length;
  return {trip,blocks,nodes,i,start,end,label,hall,boundary};
}
export function setupRouteEditor(root,redraw,announce){
  let hold=null;
  const menu=()=>root.querySelector('.trip-menu');
  function dismiss(){
    menu()?.remove();
    root.querySelector('.trip-grip[aria-expanded=true]')?.setAttribute('aria-expanded','false');
  }
  function reveal(index,hall){
    const trip=planTrip(selected()),j=visitSegments(trip).findIndex(v=>v.start<=index&&index<v.end);
    const node=root.querySelector(hall?'[data-visit="'+j+'"] .visit-head':'[data-stop="'+index+'"]');
    if(!node)return;
    node.querySelector('.trip-grip')?.focus({preventScroll:true});
    node.scrollIntoView({block:'nearest'});
  }
  function move(t,j){
    const at=t.boundary(j);
    if(at>=t.start&&at<=t.end){dismiss();return}
    const order=moveStops(t.trip,t.start,t.end,at);
    undo={mode:routePrefs.mode,order:user.order.slice()};
    saveSequence(order);
    const index=order.indexOf(t.trip[t.start]);
    reveal(index,t.hall);
    announce(t.label+' 已移至第 '+(index+1)+' 站');
  }
  function toggleMenu(b){
    const shown=b.getAttribute('aria-expanded')==='true';
    dismiss();
    if(shown)return;
    const t=targets(root,b),n=t.nodes.length;
    const actions=[[0,'置顶'],[t.i-1,'上移'],[t.i+2,'下移'],[n,'置底']];
    const box=document.createElement('div');
    box.className='trip-menu';
    box.innerHTML=actions.map(([j,label])=>'<button data-move="'+j+'" '+(j<0||j>n||j===t.i||j===t.i+1?'disabled':'')+'>'+label+'</button>').join('');
    b.setAttribute('aria-expanded','true');
    b.parentElement.after(box);
    box.onclick=e=>{const btn=e.target.closest('[data-move]');if(btn)move(t,+btn.dataset.move)};
    box.scrollIntoView({block:'nearest'});
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(b?.matches('.trip-grip')){toggleMenu(b);return}
    dismiss();
    if(b?.hasAttribute('data-trip-fold')){compact=!compact;redraw()}
    if(b?.hasAttribute('data-trip-undo')&&undo){
      user.order=undo.order;
      setRoutePrefs(routePrefs.start,undo.mode);
      undo=null;persist();announce('已撤销上次移动');
    }
  });
  const dlg=root.closest('dialog');
  dlg.addEventListener('cancel',e=>{
    if(hold||menu()){e.preventDefault();cancel();dismiss()}
  });
  root.addEventListener('keydown',e=>{
    const b=e.target.closest('.trip-grip');if(!b||hold)return;
    const t=targets(root,b);
    const j={ArrowUp:t.i-1,ArrowDown:t.i+2,Home:0,End:t.nodes.length}[e.key];
    if(j==null)return;
    e.preventDefault();if(j>=0&&j<=t.nodes.length)move(t,j);
  });
  function cancel(){
    if(!hold)return;
    cancelAnimationFrame(hold.frame);
    hold.ghost?.remove();hold.marker?.remove();hold.t?.nodes[hold.t.i].classList.remove('being-moved');
    root.classList.remove('trip-dragging');hold=null;
  }
  function paint(){
    const h=hold;if(!h?.t)return;
    if(!h.b.isConnected||!dlg.open){cancel();return}
    const box=root.getBoundingClientRect(),frame=dlg.getBoundingClientRect(),{nodes}=h.t;
    const scroll=Math.max(-16,Math.min(16,(Math.min(0,h.y-box.top-40)+Math.max(0,h.y-box.bottom+40))*.32));
    if(scroll)root.scrollTop+=scroll;
    let lo=0,hi=nodes.length;
    while(lo<hi){
      const mid=(lo+hi)>>1,r=nodes[mid].getBoundingClientRect();
      if(h.y>=r.top+r.height*.5)lo=mid+1;else hi=mid;
    }
    h.j=lo;
    const edge=lo===nodes.length?nodes.at(-1).getBoundingClientRect().bottom:nodes[lo].getBoundingClientRect().top;
    h.marker.style.top=(Math.max(box.top,Math.min(box.bottom-3,edge))-frame.top)+'px';
    h.marker.hidden=lo===h.t.i||lo===h.t.i+1;
    h.ghost.style.top=(Math.max(box.top,Math.min(box.bottom-38,h.y-19))-frame.top)+'px';
    if(scroll)h.frame=requestAnimationFrame(paint);
  }
  root.addEventListener('pointerdown',e=>{
    const b=e.target.closest('.trip-grip');
    if(!b||hold||e.button!==0||!e.isPrimary)return;
    b.setPointerCapture(e.pointerId);
    hold={b,id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  root.addEventListener('pointermove',e=>{
    const h=hold;if(!h||h.id!==e.pointerId)return;
    if(!h.t){
      if(Math.hypot(e.clientY-h.y,e.clientX-h.x)<6)return;
      dismiss();
      h.t=targets(root,h.b);
      h.t.nodes[h.t.i].classList.add('being-moved');
      root.classList.add('trip-dragging');
      h.ghost=document.createElement('div');h.ghost.className='trip-ghost';h.ghost.textContent=h.t.label;
      h.marker=document.createElement('div');h.marker.className='trip-drop';
      dlg.append(h.ghost,h.marker);
    }
    h.y=e.clientY;
    cancelAnimationFrame(h.frame);paint();
  });
  root.addEventListener('pointerup',e=>{
    if(!hold||e.pointerId!==hold.id)return;
    const h=hold;
    if(h.t){
      h.y=e.clientY;cancelAnimationFrame(h.frame);paint();
      // Ignore the synthetic click following a drag, including a no-op drop.
      const block=ev=>{ev.preventDefault();ev.stopImmediatePropagation()};
      dlg.addEventListener('click',block,{once:true,capture:true});
      setTimeout(()=>dlg.removeEventListener('click',block,true),0);
    }
    cancel();
    if(h.t&&h.b.isConnected)move(h.t,h.j);
  });
  for(const event of ['pointercancel','lostpointercapture'])root.addEventListener(event,e=>{if(e.pointerId===hold?.id)cancel()});
  dlg.addEventListener('close',cancel);
  window.addEventListener('blur',cancel);
  return ()=>{undo=null;cancel()};
}
