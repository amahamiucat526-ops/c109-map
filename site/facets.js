import {searchBooths,matchingTag} from './search.js';
import {$,icon,html} from './ui.js';
import {records,ipName,fmt} from './guide.js';
import {salePictures} from './sale-pictures.js';
import {groups,emptyFacets,countChoices,facetMatch} from './subjects.js';

const buttons=(key,value,active)=>' data-'+key+'="'+html(value)+'" aria-pressed="'+active+'"';
const name=(k,t)=>k==='ips'?ipName(t):t;
let choices=emptyFacets(),panel='',keyword='',all=false;
let scope,renderResults;
export let bookContext={};
export const countFilters=()=>countChoices(choices);
export function resetFilters(){choices=emptyFacets();panel='';keyword='';all=false}
export function addFilter(k,t){
  if(!groups.some(([v])=>v===k))return;
  if(!choices[k].includes(t))choices[k].push(t);
  panel='';keyword='';
}
function baseRecords(term=scope.query.trim(),ctx){
  if(!ctx)ctx=bookContext={current:scope.withMenu};
  return (term?searchBooths(term,records,ctx):records).filter(r=>(!scope.browseHall||r.hall===scope.browseHall)&&
    (!scope.withOnline||r.hasOnline)&&
    (!scope.withSales||salePictures(r).length>0)&&
    (!scope.withImage||salePictures(r).length||r.myPicture||r.sheets?.length||r.cuts?.length||r.audience?.avatar&&!r.adult||r.avatar||r.previews?.length||r.menus?.length||r.portfolio.length||r.image||r.owner?.photo||r.guests?.some(g=>g.image||g.look)||r.items?.some(o=>o.image||o.shopImage)||r.products.some(o=>o.image||o.shopImage)||r.shopOnly?.some(o=>o.shopImage))&&
    (!scope.withMenu||r.hasMarket));
}
export function matches(){
  return baseRecords().filter(r=>facetMatch(r,choices,'',all));
}
// Keep the live result context intact when counting optional alternatives.
export function countQuery(term){
  return baseRecords(term,{current:scope.withMenu}).filter(r=>facetMatch(r,choices,'',all)).length;
}
export function snapshot(){
  const ids=new Set(matches().map(r=>r.key));
  const label=groups.flatMap(([k])=>choices[k].map(t=>name(k,t))).join(' · ');
  return {ids,label:[scope.query,label,scope.withOnline?'本届可网购':'',scope.withSales?'有贩卖图':''].filter(Boolean).join(' · ')||'匹配摊位',count:countFilters(),books:bookContext};
}
function menuOptions(){
  const k=panel;if(!k)return '';
  let counts=new Map();
  for(const r of baseRecords()){
    if(!facetMatch(r,choices,all?'':k,all))continue;
    for(const t of r[k])counts.set(t,(counts.get(t)||0)+1);
  }
  for(const t of choices[k])if(!counts.has(t))counts.set(t,0);
  const visible=[...counts].filter(([t])=>matchingTag(name(k,t)+' '+t,keyword)).sort((a,b)=>b[1]-a[1]);
  return visible.map(([t,n])=>'<button'+buttons('facet-pick',t,choices[k].includes(t))+' title="'+html(t)+'">'+
    (choices[k].includes(t)?icon('check'):'')+html(name(k,t))+'<small>'+fmt(n)+'</small></button>').join('')||
    '<p class="dim">当前条件下没有匹配项，可移除部分条件。</p>';
}
function draw(keepScroll=false,focus=null){
  const root=$('facets');
  if(!root)return;
  const top=keepScroll?$('facet-options')?.scrollTop:0;
  const picked=groups.flatMap(([k])=>choices[k].map(t=>'<button data-rm-group="'+k+'" data-rm="'+html(t)+'">'+html(name(k,t))+icon('close')+'</button>'));
  const x=keepScroll?root.querySelector('.facet-picked')?.scrollLeft||0:0;
  root.innerHTML='<div class="facet-top">'+groups.map(([k,t])=>'<button'+buttons('facet',k,panel===k)+'>'+t+'<b class="'+(choices[k].length?'chosen':'')+'">'+(choices[k].length||'全部')+'</b>'+icon('arrow')+'</button>').join('')+'</div>'+
    '<div class="facet-meta"><button data-match-mode aria-pressed="'+all+'">组内'+(all?'全部符合':'任一符合')+' '+icon('swap')+'</button> · 跨组同时满足<button data-reset-facets>全部重置</button></div>'+
    (picked.length?'<div class="facet-picked">'+picked.join('')+'</div>':'')+
    (panel?'<section class="facet-panel"><div><label class="search">'+icon('search')+'<input id="facet-search" type="search" aria-label="搜索选项" placeholder="搜索'+groups.find(([k])=>k===panel)[1]+'" value="'+html(keyword)+'"></label><button data-group-clear>清空本组</button></div>'+
    '<div id="facet-options">'+menuOptions()+'</div><button data-facet-finish>查看 '+fmt(matches().length)+' 个匹配摊位 '+icon('arrow')+'</button></section>':'');
  const pickedBox=root.querySelector('.facet-picked');
  if(pickedBox){
    pickedBox.scrollLeft=focus?pickedBox.scrollWidth:x;
    if(focus)pickedBox.scrollTop=pickedBox.scrollHeight;
  }
  if($('facet-search')){
    $('facet-search').oninput=e=>{keyword=e.target.value;$('facet-options').innerHTML=menuOptions();$('facet-options').scrollTop=0};
    $('facet-search').onkeydown=e=>{if(e.key==='Enter'){panel='';draw()}};
    $('facet-options').scrollTop=top||0;
  }
  if(focus)Array.from(root.querySelectorAll('[data-facet-pick]')).find(b=>b.dataset.facetPick===focus)?.focus({preventScroll:true});
}
export function initFacets(state,refresh){
  scope=state;renderResults=refresh;
  const root=$('facets');panel='';keyword='';draw();
  root.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    const d=b.dataset;
    if(d.facet){panel=panel===d.facet?'':d.facet;keyword='';draw();return}
    if('facetFinish'in d){panel='';draw();return}
    if('resetFacets'in d){
      resetFilters();scope.query='';scope.browseHall='';
      scope.withMenu=scope.withImage=scope.withOnline=scope.withSales=false;
      for(const id of ['menu-only','image-only','sales-only','shop-only'])$(id).checked=false;
      $('tag-keyword').value='';document.querySelector('[data-setting="browseHall"]').value='';
    }
    if('groupClear'in d)choices[panel]=[];
    if('matchMode'in d)all=!all;
    if(d.rm)choices[d.rmGroup]=choices[d.rmGroup].filter(t=>t!==d.rm);
    if(d.facetPick){
      const t=d.facetPick,values=choices[panel];
      if(values.includes(t))values.splice(values.indexOf(t),1);else values.push(t);
    }
    draw(true,d.facetPick);renderResults();
  };
}
export function updateFacets(){if(panel)draw()}


export function matchChips(r){
  const selections=groups.map(([k])=>[k,choices[k].filter(t=>r[k].includes(t))]);
  return '<span class="matched-topics">'+selections.map(([k,ts])=>ts.length?'<em class="'+k+'">'+html(ts.map(t=>name(k,t)).join(' / '))+'</em>':'').join('')+'</span>';
}

