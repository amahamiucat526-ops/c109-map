import {passage,stops} from './passages.js';
import {openings} from './routes.js';
import {drawHallMap,legID} from './print-map.js';
import {quantity,validYen,totals as itemTotals} from './itinerary.js';

const W=595.28,H=841.89,L=36,R=W-L,bodyTop=136;
const family='-apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", "Hiragino Sans", "Noto Sans CJK SC", sans-serif';
const font=(size,bold=false)=>(bold?'650 ':'400 ')+size+'px '+family;
const fmt=n=>n.toLocaleString('en-US');
const pad=n=>String(n).padStart(2,'0');
const names=new Map(stops.map(s=>[s.id,s.name]));
export const startText=id=>openings.get(id)?.name||names.get(id)||'馆内起点';
const method={balanced:'兼顾距离和热度',popular:'热门优先',walk:'少走路优先',heat:'按热度降序',manual:'手动排序'};
const label=e=>e.r.area.name+'  '+e.r.label;
const mark=e=>(['','低','中','高'][e.level]||'中')+(e.must?'·必去':e.done?'·已去':'');
const num=e=>pad(e.n);
const yen=v=>v==null?'待核价':'¥'+fmt(v);
const clean=s=>String(s||'').replace(/[\t\r\n ]+/g,' ').trim();
const subtotal=v=>yen(Number.isFinite(v.price)?v.price*quantity(v):null);
function itemTitle(v){
  const qty=quantity(v);
  const unit=Number.isFinite(v.price)?(qty>1?'单价 '+yen(v.price):''):validYen(v.estimate)?'自估 '+yen(v.estimate)+'/件':'';
  return (clean(v.title)||'未命名商品')+' ×'+qty+(unit?'（'+unit+'）':'');
}
function pageCode(section,i,opts){
  // The same hall map may be printed alone or as part of the full trip.
  const hall=['BUY','PLAN','LIST'].includes(section)?opts.hall?.toUpperCase():'';
  return [section,hall,({must:'M',todo:'T',high:'H'})[opts.scope],pad(i)].filter(Boolean).join('-');
}

// Use the same route graph and floor transitions as the on-screen plan.
function transfer(from,to){
  if(from===to)return names.get(to)+' · 馆内出发';
  const leg=passage(from,to);
  const via=leg.markers.slice(1,-1).map(p=>p.floor+'F '+p.name);
  const start=openings.get(from);
  return [start?start.place:names.get(from),...via,names.get(to)].join('  →  ');
}
export function totals(entries){
  const {n,sum,pending}=itemTotals(entries.flatMap(e=>e.items));
  return {count:n,sum,unknown:pending};
}

// Page identity is stable across partial exports. Compare visible content only,
// excluding the generation time. Never store item names or notes in print history.
function fingerprint(content){
  const s=JSON.stringify(content);
  let a=2166136261,b=5381;
  for(let i=0;i<s.length;i++){
    a=Math.imul(a^s.charCodeAt(i),16777619);
    b=Math.imul(b,33)^s.charCodeAt(i);
  }
  return (a>>>0).toString(36)+'-'+(b>>>0).toString(36);
}
function page(code,title,subtitle,stat,caption,opts){
  const ops=[],checks=[];
  const ink=opts.mono?'#151515':'#102a43', accent=opts.mono?'#191919':'#026963';
  const dim=opts.mono?'#464646':'#465c72', lineColor=opts.mono?'#b7b7b7':'#bccbd6';
  const text=(s,x,y,size=11,color=ink,bold=false,align='left',max=R-L)=>ops.push(['text',s,x,y,size,color,bold,align,max]);
  const line=(x,y,x2,y2,color=lineColor,width=.6)=>ops.push(['line',x,y,x2,y2,color,width]);
  const check=(x,y,checked=false,size=12)=>checks.push({x,y:y-size/2,size,checked});
  const p={code,title,ops,checks,ink,accent,dim,text,line,check};
  text('C109   /   三日目',L,40,10,accent,true);
  text('2026.12.31     东京 Big Sight',L+105,40,9,dim);
  text(code,R,40,11,accent,true,'right');
  line(L,52,R,52,ink,1.1);
  text(title,L,76,21,ink,true,'left',300);
  text(subtitle,L,99,10,dim,false,'left',340);
  text(stat,R,75,16,accent,true,'right',175);
  text(caption,R,98,9.5,dim,false,'right',175);
  line(L,783,R,783,ink,.9);
  text('C109   /   '+code,L,800,9,ink,true);
  text('非官方导览   ·   通行与场贩以现场为准',L+110,800,8.5,dim);
  return p;
}

function wrap(ctx,value,width,size,bold=false){
  ctx.font=font(size,bold);
  const result=[];
  for(const paragraph of String(value).replace(/\r\n?/g,'\n').split('\n')){
    let row='',w=0;
    for(const c of paragraph){
      const cw=ctx.measureText(c).width;
      if(row&&w+cw>width-2){result.push(row);row='';w=0}
      row+=c;w+=cw;
    }
    result.push(row);
  }
  return result;
}

function listPages(entries,opts,prefs,measure,shop){
  const result=[],items=totals(entries),done=entries.filter(e=>e.done).length;
  const merged=!shop&&opts.merge&&opts.buy&&items.count>0;
  const limit=opts.write?682:771;
  let p,y,first;
  function writingSpace(){
    if(!opts.write||!p)return;
    // Leave at least three ruled rows. Short lists double as a field notebook.
    const top=Math.max(365,y+18);
    const rows=Math.max(3,Math.floor((770-top-9)/27));
    const pitch=(770-top-5)/rows;
    p.text(shop?'临时加购   /   摊号、商品、数量与实付':'临时调整   /   摊号、顺序与备注',L,top,10,p.accent,true);
    for(let i=1;i<=rows;i++){
      const yy=top+i*pitch;
      p.check(L+3,yy);p.line(L+28,yy+6,R,yy+6);
    }
  }
  function newPage(){
    writingSpace();
    const id=pageCode(shop?'BUY':merged?'PLAN':'LIST',result.length+1,opts);
    const info=items.unknown?items.unknown+' 件待核价':'均有标价';
    p=shop?page(id,'场贩购买单','共 '+items.count+' 件  ·  '+info+'  ·  '+method[prefs.mode],'¥'+fmt(items.sum),'已知合计  ·  不含自估价',opts)
      :merged?page(id,'收藏与场贩',startText(prefs.start)+'  /  '+entries.length+' 个摊位  ·  '+items.count+' 件商品',
        '¥'+fmt(items.sum),'已知合计  ·  '+info,opts)
      :page(id,'收藏清单',startText(prefs.start)+'  /  '+method[prefs.mode],entries.length+' 个摊位',
        (entries.length-done)+' 个待逛   ·   '+done+' 个已去',opts);
    result.push(p);
    const headings=shop?[[L,'已购'],[65,'序号'],[102,'场馆 / 摊号'],[205,'商品 × 数量 / 摊主'],[430,'小计'],[510,'实付']]:
      [[L,'到访'],[65,'序号'],[102,'场馆 / 摊号'],[205,opts.author?'社团或企业 / 作者':'社团或企业'],[462,opts.heat?'热度':''],[509,'重要 / 必去']];
    for(const [x,t] of headings)p.text(t,x,121,9.5,p.dim,true);
    p.line(L,bodyTop-3,R,bodyTop-3,p.ink,.8);
    y=bodyTop;first=true;
  }
  newPage();
  for(const e of entries){
    const {r}=e;
    const rows=shop?e.items:[null];
    for(const item of rows){
      const wide=shop?218:opts.heat?247:302;
      const name=clean(r.name)||r.label;
      const title=shop?itemTitle(item):name;
      const sub=shop?'['+mark(e)+'] '+name:(opts.author&&r.author&&r.author!==name?clean(r.author):'');
      const parts=[...wrap(measure,title,wide,11,true).map(s=>[s,11,true]),
        ...(sub?wrap(measure,sub,wide,9.4).map(s=>[s,9.4,false]):[])];
      const notes=!shop&&opts.notes&&e.note?wrap(measure,'笔记  '+e.note,R-103,10):[];
      const leg=!shop&&!e.done&&opts.transfers&&e.from!==r.hall?transfer(e.from,r.hall):'';
      const rowHeight=10+Math.max(20,parts.length*14),band=leg?24:0;
      const purchases=merged?e.items.map(v=>({lines:wrap(measure,itemTitle(v),283,10),price:subtotal(v)})):[];
      const height=rowHeight+notes.length*14+purchases.reduce((a,v)=>a+v.lines.length*14+5,0);
      if(!first&&y+band+Math.min(height,limit-bodyTop-band)>limit)newPage();
      if(leg){
        p.text(e.n===1?'入场':e.visit>1?'第 '+e.visit+' 次到访':'换馆',L+3,y+12,9.5,p.accent,true,'left',60);
        p.text(leg,102,y+12,10,p.accent,true,'left',R-102);
        p.line(L,y+23,R,y+23);y+=24;
      }
      const base=y+15;
      p.check(L+4,base,shop?false:e.done);
      p.text(num(e),65,base,11,p.accent,true);
      p.text(label(e),102,base,11,p.ink,true,'left',98);
      if(shop){
        p.text(subtotal(item),485,base,10.5,p.ink,true,'right',58);
        p.line(504,base+7,R,base+7,p.dim);
      }else{
        if(opts.heat)p.text(r.score??'—',462,base,10.5,p.dim);
        p.text(mark(e),509,base,9.5,e.done?p.dim:p.accent,true,'left',50);
      }
      let cursor=base;
      for(const [s,size,bold] of parts){
        p.text(s,205,cursor,size,bold?p.ink:p.dim,bold,'left',wide);cursor+=14;
      }
      y+=rowHeight;
      for(const v of purchases){
        if(y+14*v.lines.length+5>limit){
          newPage();
          p.text(num(e)+'   '+label(e)+'   /   购买项续页',L,y+11,10,p.accent,true);y+=23;
        }
        p.check(103,y+8,false,10.5);
        v.lines.forEach((s,i)=>p.text(s,122,y+8+i*14,10,p.ink,false,'left',283));
        p.text(v.price,468,y+8,10,p.ink,true,'right',59);
        p.text('实付',479,y+8,9,p.dim);p.line(504,y+14,R,y+14);
        y+=14*v.lines.length+5;
      }
      for(const s of notes){
        if(y+14>limit){
          newPage();
          p.text(num(e)+'   '+label(e)+'   /   笔记续页',L,y+11,10,p.accent,true);y+=23;
        }
        p.text(s,102,y+4,10,p.dim,false,'left',R-102);y+=14;
      }
      p.line(L,y-1,R,y-1);
      first=false;
    }
  }
  writingSpace();
  return result;
}

function mapPages(entries,opts){
  const groups=new Map(),result=[];
  for(const entry of entries){
    const h=entry.r.hall;
    if(!groups.has(h))groups.set(h,[]);
    groups.get(h).push(entry);
  }
  for(const [hall,group] of groups){
    const a=group[0].r.area;
    for(let start=0;start<group.length;start+=12){
      const part=group.slice(start,start+12);
      const first=part[0];
      const lead=first.done?'已去过的摊位':first.from===hall&&first.n>1?'接第 '+pad(first.n-1)+' 站，按全程编号继续':
        transfer(first.from,hall);
      const code=pageCode(hall.toUpperCase(),start/12+1,opts);
      const p=page(code,a.name+'路线图',lead,part.length+' 个摊位',a.floor+'F   /   '+(first.r.enterprise?'企业展位':'社团摊位'),opts);
      const y=124;
      p.text('●  待逛      ■  必去      ○  已去',L,y,10,p.ink,true);
      p.legs=[];
      for(let i=1;i<part.length;i++){
        const u=part[i-1],v=part[i],id=legID(u,v);
        if(!id)continue;
        const label=a.code+' · '+num(u)+' '+u.r.label+' → '+num(v)+' '+v.r.label;
        p.legs.push({id,label,hidden:opts.lines===false||!!opts.hiddenLinks?.has(id)});
      }
      p.hiddenLines=p.legs.filter(l=>l.hidden).map(l=>l.id);
      const shown=p.legs.length-p.hiddenLines.length;
      const hint=shown?(p.hiddenLines.length?'仅显示所选连线，按全程编号前进':'虚线连接本页连续站点，按全程编号前进'):'按全程编号前进';
      p.text(hint,R,y,9.5,p.dim,false,'right');
      const space=Math.max(3,Math.ceil(part.length/2))*22;
      const top=opts.write?716:772;
      // One base map serves multiple visits. Each return keeps its real stop
      // number and preceding hall, even when the other halls aren't printed.
      const returns=part.filter((e,i)=>e.visit>1&&part[i-1]?.visit!==e.visit);
      returns.forEach((e,i)=>{
        const from=e.from===hall?'馆内继续':'从'+names.get(e.from)+'返回';
        p.text(num(e)+'  ·  第 '+e.visit+' 次到访  ·  '+from,L+(i%3)*175,143+Math.floor(i/3)*15,9.5,p.accent,true,'left',170);
      });
      const mapY=140+Math.ceil(returns.length/3)*15;
      p.map={x:L,y:mapY,w:R-L,h:top-space-mapY-12};
      p.entries=part;
      p.line(L,top-space-2,R,top-space-2,p.ink,.9);
      part.forEach((e,i)=>{
        const x=L+(i%2)*265,y=top-space+10+Math.floor(i/2)*22;
        p.check(x+2,y,e.done,10.5);
        p.text(num(e),x+20,y,10.5,p.accent,true);
        p.text(e.r.label,x+55,y,10.5,p.ink,true,'left',54);
        p.text(clean(e.r.name),x+112,y,9.5,p.ink,false,'left',99);
        p.text(mark(e),x+257,y,9,p.accent,true,'right',43);
        p.line(x,y+10,x+257,y+10);
      });
      if(opts.write){
        p.text('现场改线',L,735,10,p.accent,true);
        p.line(L+64,742,R,742);p.line(L,765,R,765);
      }
      result.push(p);
    }
  }
  return result;
}
export function makePages(entries,opts,prefs){
  if(!entries.length)return [];
  const pages=[],measure=document.createElement('canvas').getContext('2d');
  if(opts.list)pages.push(...listPages(entries,opts,prefs,measure,false));
  if(opts.maps)pages.push(...mapPages(entries,opts));
  if(opts.buy&&!(opts.list&&opts.merge)&&entries.some(e=>e.items.length))pages.push(...listPages(entries,opts,prefs,measure,true));
  for(const p of pages){
    p.mono=opts.mono;
    p.hash=fingerprint([2,p.mono,p.ops,p.checks,p.map,p.hiddenLines,p.entries?.map(e=>[e.r.key,e.n,e.done,e.must,e.level])]);
  }
  return pages;
}

export async function paintPage(canvas,p,stamp,preview=false){
  const scale=preview?2:3.5;
  canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw new Error('浏览器可用内存不足，请分批导出。');
  ctx.scale(canvas.width/W,canvas.height/H);
  ctx.fillStyle='white';ctx.fillRect(0,0,W,H);ctx.textBaseline='middle';
  function draw(op,...args){
    if(op==='text'){
      const [s,x,y,size,color,bold,align,max]=args;
      ctx.fillStyle=color;ctx.font=font(size,bold);ctx.textAlign=align;
      let str=String(s);
      if(ctx.measureText(str).width>max){
        let v=[...str];
        while(v.length&&ctx.measureText(v.join('')+'…').width>max)v.pop();
        str=v.join('')+'…';
      }
      ctx.fillText(str,x,y);
    }else{
      const [x,y,x2,y2,color,w]=args;
      ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();
    }
  }
  for(const op of p.ops)draw(...op);
  draw('text',stamp+'  JST',R,800,8.5,p.dim,false,'right',145);
  if(p.entries){
    ctx.save();await drawHallMap(ctx,p.map,p.entries,{mono:p.mono,hiddenLines:p.hiddenLines});ctx.restore();
  }
  // PDF checkboxes have their own appearance streams. Draw them here only in preview.
  if(preview)for(const {x,y,size,checked} of p.checks){
    ctx.fillStyle='#fff';ctx.fillRect(x,y,size,size);
    ctx.strokeStyle='#383838';ctx.lineWidth=size/16;ctx.strokeRect(x+.4,y+.4,size-.8,size-.8);
    if(checked){
      ctx.beginPath();ctx.moveTo(x+.23*size,y+.5*size);ctx.lineTo(x+.43*size,y+.73*size);
      ctx.lineTo(x+.8*size,y+.26*size);ctx.lineWidth=size/8;ctx.stroke();
    }
  }
}
