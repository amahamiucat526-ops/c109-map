import {html,icon} from './ui.js';
import {user,selected,budget,fmt,persist,withdrawn,plannedItems,venueChange} from './guide.js';
import {validYen,quantity,totals} from './itinerary.js';
import {onlineLinks} from './online.js';

const yen=n=>'¥'+fmt(n);
const expenses={limit:'总预算',ticket:'入场',travel:'交通',food:'餐饮',other:'其他'};
export function readFunds(values){
  return Object.fromEntries(Object.keys(expenses).filter(k=>validYen(values?.[k])).map(k=>[k,values[k]]));
}
const pending=b=>b.unknown?'另有 '+b.unknown+' 件未计价':'';
const groupLabel=g=>g.n?(g.n===g.unknown?'待核价':yen(g.total)+(g.unknown?' + ?':'')):'¥0';
function groups(){
  return selected().map(r=>{
    const items=Object.entries(user.items[r.key]||{});
    const planned=plannedItems(r);
    return {r,items,planned,amount:totals(planned)};
  }).filter(g=>g.items.length);
}
// The route's must-visit flag is independent of the user's three-level rating.
// Entries saved before ratings were added start at medium priority.
export const importanceFor=id=>[1,2,3].includes(user.importance?.[id])?user.importance[id]:2;
export function priorityTools(r){
  const level=importanceFor(r.key),must=user.saved[r.key]===2;
  const who=html(r.label),key=html(r.key);
  return '<div class="fav-priority" data-rank-key="'+key+'" role="group" aria-label="'+who+' 重要程度与必去">'+
    '<span>重要程度</span><div class="fav-levels">'+
    ['低','中','高'].map((title,i)=>'<button type="button" data-fav-level="'+(i+1)+'" aria-label="'+who+' 重要程度 '+title+'" aria-pressed="'+(level===i+1)+'">'+title+'</button>').join('')+
    '</div><button type="button" class="fav-must" data-fav-must aria-label="'+who+' 必去" aria-pressed="'+must+'">'+(must?'★':'☆')+' 必去</button></div>';
}
export function editPriority(button){
  const key=button.closest('[data-rank-key]')?.dataset.rankKey;
  if(!key||!Object.hasOwn(user.saved,key))return false;
  if(button.hasAttribute('data-fav-must'))user.saved[key]=user.saved[key]===2?1:2;
  else{
    const level=Number(button.dataset.favLevel);
    if(![1,2,3].includes(level))return false;
    user.importance[key]=level;
  }
  persist();return true;
}

export function favorites(list,row){
  if(!list.length)return emptyFavorites();
  return '<div class="bag-heading"><div><strong>收藏的摊位 · '+list.length+'</strong><small>可分别标记重要程度和必去，下载时同步</small></div><button data-section="tags">'+icon('plus')+'找摊位</button></div>'+
    list.map(r=>{
      const flags=[user.saved[r.key]===2?'★ 必去':'',user.visited[r.key]?'已去':'',r.author].filter(Boolean);
      return '<div class="favorite-entry">'+row(r,0,'favorite','',flags.join(' · '))+priorityTools(r)+'</div>';
    }).join('');
}
export const emptyFavorites=()=>'<div class="empty-guide">'+icon('heart')+'<h3>先收藏想逛的摊位</h3><p>点摊位旁的爱心，就能加入收藏和路线。</p><button class="primary" data-section="tags">按商品找摊位</button></div>';
function input(name,label,value,placeholder='0'){
  return '<label>'+label+'<span>¥ <input type="number" min="0" max="99999999" step="1" inputmode="numeric" name="'+name+'" placeholder="'+placeholder+'" value="'+(validYen(value)?value:'')+'"></span></label>';
}
function purchase([index,item],r){
  // Resolve against the current catalogue, never a URL in an imported list.
  const current=(r.enterprise?r.items:r.products)?.[index];
  const matched=current&&[current.title,current.name,current.previousTitle].includes(item.title);
  const link=matched?onlineLinks(current):'';
  const n=quantity(item),known=Number.isFinite(item.price),cost=known?item.price:item.estimate;
  const attr=' data-shopping-key="'+html(r.key)+'" data-shopping-index="'+html(index)+'"';
  const label=html(item.title);
  const change=venueChange(r,index,item);
  if(withdrawn(r)||change)return '<div class="purchase"'+attr+'><div><b>'+label+' × '+n+'</b><small>'+html(change)+'保留记录 · 未计入预算</small>'+link+'</div><span></span><span></span><button class="drop-item" data-remove-item aria-label="移除商品 '+label+'">'+icon('close')+'</button></div>';
  const estimate=known?'':'<form class="set-estimate"'+attr+'>'+input('estimate','自估单价',cost,'选填')+'<button>保存</button></form>';
  const unit=(index.startsWith('manual-')?'手填 · ':'')+(matched&&current.priceWithdrawn&&!known?'原报价已撤回 · ':'')+
    (matched&&current.sameAs?'与「'+html(current.sameAs)+'」同款，请核对数量 · ':'')+
    (known?cost===0?'免费配布':'会场单价 '+yen(cost):validYen(cost)?'自估单价 '+yen(cost):'待核价');
  return '<div class="purchase"'+attr+'><div><b>'+label+'</b><small>'+(matched&&current.reservationOnly?'仅限预约 · ':'')+unit+'</small>'+link+'</div>'+
    '<div class="quantity"><button data-qty="-1" aria-label="减少 '+label+'" '+(n===1?'disabled':'')+'>'+icon('minus')+'</button><b>'+n+'</b><button data-qty="1" aria-label="增加 '+label+'" '+(n===99?'disabled':'')+'>'+icon('plus')+'</button></div>'+
    '<strong>'+(cost!=null?yen(n*cost):'—')+'</strong><button class="drop-item" data-remove-item aria-label="移除商品 '+label+'">'+icon('close')+'</button>'+estimate+'</div>';
}
export function purchases(){
  const rows=groups(),b=budget();
  if(!rows.length)return '<div class="empty-guide">'+icon('box')+'<h3>还没选购商品</h3><p>打开摊位详情，在「本届贩卖」里点加购，也可以按品书手填商品。</p><button class="primary" data-bag="saved">查看收藏</button></div>';
  const active=rows.filter(g=>g.planned.length).length,absent=rows.filter(g=>withdrawn(g.r)).length;
  return '<div class="bag-heading"><div><strong>'+active+' 个摊位 · '+b.n+' 件商品</strong><small>'+['已标价 '+yen(b.sum),b.pending>b.unknown?'自估 '+yen(b.estimated):'',pending(b),absent?'另有 '+absent+' 摊缺席':''].filter(Boolean).join(' · ')+'</small></div><button data-bag="budget">预算 '+yen(b.total)+icon('arrow')+'</button></div>'+
    rows.map(({r,items,amount})=>'<section class="buy-group" data-shop="'+html(r.key)+'"><div><button data-record="'+html(r.key)+'"><b>'+html(r.area.name)+' '+html(r.label)+'</b><span>'+html(r.name)+'</span>'+icon('arrow')+'</button><strong>'+(withdrawn(r)?'已公告缺席':groupLabel(amount))+'</strong></div>'+
      items.map(v=>purchase(v,r)).join('')+'</section>').join('')+
    '<p class="bag-help">移除商品会保留摊位收藏。自估价只用于预算，确认会场价后自动改用会场价。</p>';
}
const palette=['#2261c7','#0c897e','#7d56c7','#c87a16','#cd5276','#5794ae'];
function split(title,rows,total,help){
  const parts=rows.filter(([,amount])=>amount>0);
  const graph=parts.map(([,amount],i)=>'<i style="background:'+palette[i%palette.length]+';width:'+100*amount/total+'%"></i>').join('');
  const legend=parts.map(([name,amount],i)=>{
    const share=Number((amount*100/total).toFixed(1));
    return '<div><i style="background:'+palette[i%palette.length]+'"></i>'+html(name)+'<small>'+(share||'&lt;0.1')+'%</small><b>'+yen(amount)+'</b></div>';
  }).join('');
  return '<section class="money-split"><h3>'+title+'</h3>'+(graph?'<div class="money-track" aria-hidden="true">'+graph+'</div>'+legend:'<p class="bag-help">'+help+'</p>')+'</section>';
}
export function fundsView(){
  const values=readFunds(user.funds),b=budget(),rows=groups().filter(g=>g.planned.length);
  const extra=Object.keys(expenses).slice(1).map(k=>[expenses[k],values[k]||0]);
  const total=b.total+extra.reduce((s,[,v])=>s+v,0);
  const left=values.limit==null?null:values.limit-total;
  const progress=left==null?'':'<div class="limit-track"><i class="'+(left<0?'over':'')+'" style="width:'+(values.limit?Math.min(100,total*100/values.limit):total?100:0)+'%"></i></div>';
  const halls=new Map();
  for(const g of rows){
    const name=g.r.area.name;
    if(!halls.has(name))halls.set(name,[]);
    halls.get(name).push(g);
  }
  const detail=[...halls].map(([name,entries])=>{
    const amounts=totals(entries.flatMap(g=>g.planned));
    const booths=entries.map(g=>'<button data-bag="shop" data-shop-key="'+html(g.r.key)+'"><span>'+html(g.r.label+' · '+g.r.name)+'</span><b>'+groupLabel(g.amount)+'</b>'+icon('arrow')+'</button>').join('');
    return {sum:amounts.total,html:'<details class="hall-cost"><summary>'+html(name)+'<small>'+entries.length+' 摊 · '+amounts.n+' 件</small><b>'+groupLabel(amounts)+'</b></summary>'+booths+'</details>'};
  }).sort((a,b)=>b.sum-a.sum).map(d=>d.html).join('');
  const fields=Object.entries(expenses).map(([k,label])=>input(k,label,values[k],k==='limit'?'未设置':'0')).join('');
  return '<section class="money-card"><div><div><small>预计支出 · 日元</small><strong>'+yen(total)+'</strong></div><div><small>'+(left==null?'总预算':left<0?'超出预算':'剩余预算')+'</small><strong '+(left<0?'class="over"':'')+'>'+(left==null?'未设置':yen(Math.abs(left)))+'</strong></div></div>'+
    progress+'<p>已选 '+b.n+' 件 · 商品合计 '+yen(b.total)+(b.unknown?'　'+pending(b):'')+'</p></section>'+
    '<details class="budget-edit" '+(values.limit==null?'open':'')+'><summary>设置预算和其他费用'+(left==null?'':' · 总额 '+yen(values.limit))+'</summary><form id="budget-settings">'+fields+'<button class="primary">保存预算</button></form></details>'+
    split('预算组成',[['商品 · 会场价',b.sum],['商品 · 自估价',b.estimated],...extra],total,'从摊位详情选择商品，或在上方填写预计费用。')+
    '<div class="bag-heading"><strong>各馆商品支出</strong><button data-bag="shop">购买清单 '+icon('arrow')+'</button></div>'+
    (detail||'<p class="bag-help">选好商品后可按馆查看各摊小计。</p>')+
    '<p class="bag-help">金额按单价 × 数量计算。没有会场价时采用自估价，均未填写的商品不计入合计。已去摊位仍计入预算。</p>';
}
export function setupShopping(root,announce){
  function entry(el){
    const {shoppingKey:key,shoppingIndex:i}=el.closest('[data-shopping-key]').dataset;
    return {key,i,item:user.items[key]?.[i]};
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('[data-qty],[data-remove-item]');if(!b)return;
    const {item,key,i}=entry(b);if(!item)return;
    if(b.dataset.qty){
      item.qty=Math.max(1,Math.min(99,quantity(item)+Number(b.dataset.qty)));
      persist();
      root.querySelector('[data-shopping-key="'+CSS.escape(key)+'"][data-shopping-index="'+i+'"] [data-qty="'+b.dataset.qty+'"]')?.focus({preventScroll:true});
      announce('商品合计 '+yen(budget().total));
    }else{
      delete user.items[key][i];persist();announce('商品已移除，保留摊位收藏');
    }
  });
  root.addEventListener('submit',e=>{
    const form=e.target;
    if(!form.matches('#budget-settings,.set-estimate'))return;
    e.preventDefault();
    const values={};
    for(const [k,v] of new FormData(form))if(v!==''&&validYen(Number(v)))values[k]=Number(v);
    if(form.id==='budget-settings'){
      user.funds=readFunds(values);persist();root.scrollTop=0;announce('预算已保存');
    }else{
      const {item}=entry(form);if(!item||item.price!=null)return;
      if(values.estimate==null)delete item.estimate;else item.estimate=values.estimate;
      persist();announce(values.estimate==null?'自估价已清除':'自估价已保存');
    }
  });
}
