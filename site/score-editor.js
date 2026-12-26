import {$,icon,html,pressed} from './ui.js';
import {records,fmt} from './guide.js';
import {sources} from './score-data.js';
import {MAX_HEAT,config,dimensions,counts,presets,presetName,periods,validConfig,measure,applyWeights,rangeText,rankSource} from './scoring.js';

const marker=color=>'<i class="factor-dot" style="background:'+color+'"></i>';
const percent=n=>Number(n.toFixed(1))+'%';
const link=(url,text)=>'<a href="'+html(url)+'" target="_blank" rel="noopener noreferrer">'+html(text)+' '+icon('link')+'</a>';
const total=c=>c.weights.reduce((a,b)=>a+b,0);
const factor=(field,c)=>typeof counts[field]==='number'?counts[field]:counts[field][c[field]];
export const periodOptions=(field,current)=>['',...periods(field)].map(p=>'<option value="'+p+'"'+(current===p?' selected':'')+'>'+(p||('历'+(field==='annual'?'年':'届')+'最佳'))+'</option>').join('');
export const weightsButton=(target='')=>'<button class="tune" data-tune="'+html(target)+'">'+icon('filter')+'热度权重 <span>'+presetName(config)+'</span></button>';
export function weightSummary(){
  return dimensions.map(([field,name],i)=>config.weights[i]?name+(config[field]?'（'+config[field]+'）':'')+' '+percent(100*config.weights[i]/total(config)):'').filter(Boolean).join(' · ');
}
export const method='销量、收藏和粉丝数按各自样本内的百分位计分。Melonbooks 取所选范围内的最佳名次，区间取中点，按（榜单长度 + 1 − 名次）÷ 榜单长度换算。缺项权重按比例分给有记录的项目，全部缺失时不评分。将加权结果记为 p（0 到 1），热度为 500 × (p + 1 − √(1 − p))，拉开高分段的差距，最后四舍五入。';
// A recorded percentile with any positive weight always produces a score, even 0.
export const fansExcluded=r=>r.score==null&&!!r.standing?.followers;
export function breakdown(r){
  const parts=measure(r,config,true)?.parts||[];
  const lines=dimensions.map(([field,name,color],i)=>{
    if(!config.weights[i])return '';
    const part=parts.find(p=>p.field===field),rank=part?.rank;
    return '<div>'+marker(color)+'<span>'+name+(rank?' · '+rank.period+' #'+rangeText(rank):'')+'</span>'+
      (part?'<small>'+percent(part.percent)+'</small><b>'+part.points.toFixed(1)+' 分</b>':'<small>无记录</small><b>—</b>')+'</div>';
  }).join('');
  const charts=['annual','event'].map(field=>{
    const ranked=r.charts?.[field];if(!ranked?.length)return '';
    const links=periods(field).map(p=>{
      const entry=ranked.find(e=>e.period===p);
      return entry?link(rankSource(entry),p+' · 第 '+rangeText(entry)+' 位'):'';
    }).join('');
    return '<div class="chart-links"><strong>Melonbooks · '+(field==='annual'?'成年商业漫画年榜':'历届新刊人气榜')+'</strong>'+links+'</div>';
  }).join('');
  const hint=fansExcluded(r)?'已收录 X 粉丝数。点「热度权重」选择「粉丝榜」，或调高 X 粉丝数的权重，就能看到评分。':'当前权重下暂无可比数据。';
  return '<div class="score-split">'+lines+'</div><p class="dim">'+(r.scoreRaw==null?hint:'热度 '+r.scoreRaw.toFixed(2)+' 分。各项显示有效权重，分数按加权贡献比例分摊，显示时四舍五入。')+'</p>'+
    weightsButton(r.key)+charts;
}
function about(){
  const links=['annual','event'].map(field=>'<div class="weight-links">'+periods(field).map(p=>link(sources[field][p].url,p)).join('')+'</div>');
  return '<details class="explain"><summary>换算方法与数据来源</summary><p>'+method+'</p>'+
   '<p>コミケラボ收录的 DLsite / FANZA 历史记录截至 2026.11.21。X 粉丝数来自公开记录，每个账号的核对日期和来源见摊位详情。</p>'+
   '<p>Melonbooks 成年商业漫画年榜取各年前 50，按作者匹配。链接含成人向内容。</p>'+links[0]+
   '<p>同人新刊榜取各届作品人气排序前 300 中的同人志，按社团和作者匹配，保留原位次。2026.12.15 记录，网页可能更新。</p>'+links[1]+
   '<p>热度仅供逛摊参考，不能代表现场销量。</p></details>';
}
function row([field,name,color],i){
  const menu=i<4?'':'<select aria-label="'+name+'范围" data-period="'+field+'">'+periodOptions(field,config[field])+'</select>';
  return '<div class="factor" style="--tone:'+color+'"><label for="level-'+i+'">'+marker(color)+name+'</label>'+
    '<input type="range" id="level-'+i+'" min="0" max="100" step="1" data-level="'+i+'">'+
    '<input type="number" inputmode="numeric" aria-label="'+name+'权重" min="0" max="100" step="1" required data-weight="'+i+'">'+
    '<output for="level-'+i+'"></output><small>'+menu+'<span></span></small></div>';
}
export function openWeights(scope,scopeName,record){
  const box=$('score-editor');
  if(box.open)return;
  const draft={...config,weights:[...config.weights]};
  box.innerHTML='<form><header><div><h2 id="score-title">热度权重</h2><p>满分 '+MAX_HEAT+' · 排行、热度图、推荐和路线同步更新</p></div><button type="button" class="close" data-cancel aria-label="取消调整">'+icon('close')+'</button></header>'+
    '<div class="score-body"><div class="score-presets">'+Object.keys(presets).map(name=>'<button type="button" data-preset="'+name+'">'+name+'</button>').join('')+'</div>'+
    '<div class="score-sum" aria-hidden="true">'+dimensions.map(d=>'<i style="background:'+d[2]+'"></i>').join('')+'</div>'+
    '<div class="score-caption"><span>滑动或输入 0–100，自动换算比例</span><b>权重</b><b>占比</b></div>'+
    dimensions.slice(0,4).map(row).join('')+
    '<div class="score-source">Melonbooks <span>成年商业漫画年榜 · 各届同人志人气榜</span></div>'+
    dimensions.slice(4).map((d,i)=>row(d,i+4)).join('')+
    '<div class="score-preview" role="status"></div><p class="score-note">仅对有记录的项目按比例计分。所有选中项都缺失的摊位不参与排名。</p>'+about()+'</div>'+
    '<footer><button type="button" data-reset>'+icon('reset')+'恢复原版</button><small>仅保存在此浏览器</small><button class="use-weights" type="submit">应用权重</button></footer></form>';
  const form=box.querySelector('form'),rows=[...box.querySelectorAll('.factor')],bars=[...box.querySelectorAll('.score-sum i')];
  const preview=box.querySelector('.score-preview'),commit=box.querySelector('.use-weights');
  const update=()=>{
    const sum=total(draft),valid=validConfig(draft);
    for(const b of box.querySelectorAll('[data-preset]'))pressed(b,b.dataset.preset===presetName(draft));
    rows.forEach((node,i)=>{
      const [field]=dimensions[i],weight=draft.weights[i];
      const slider=node.querySelector('[data-level]'),number=node.querySelector('[data-weight]');
      slider.value=weight;
      slider.style.setProperty('--fill',weight+'%');
      if(document.activeElement!==number)number.value=weight;
      const pct=sum?100*weight/sum:0;
      node.querySelector('output').textContent=percent(pct);
      node.querySelector('small span').textContent=fmt(factor(field,draft))+(field==='followers'?' 账号':' 摊');
      bars[i].style.width=pct+'%';
      node.classList.toggle('inactive',!weight);
    });
    commit.disabled=!valid;
    if(!valid){preview.textContent='请至少给一项设置大于 0 的权重。';return}
    if(record){
      const score=measure(record,draft)?.score;
      preview.innerHTML='<strong>'+html(record.label)+' · '+html(record.name)+'</strong><b>'+(record.score??'未评分')+' → '+(score??'未评分')+'</b>';
      return;
    }
    let count=0,top=null,best=-1;
    for(const r of scope){
      const result=measure(r,draft);if(!result)continue;
      count++;
      if(result.raw>best){top=r;best=result.raw}
    }
    preview.innerHTML='<strong>'+html(scopeName)+' · '+fmt(count)+' 摊可评分</strong>'+(top?'<span>最高 '+Math.round(best)+' 分 · '+html(top.label)+' '+html(top.name)+'</span>':'<span>可更换年份或调整权重</span>');
  };
  form.oninput=e=>{
    const t=e.target,d=t.dataset;
    if(d.period)draft[d.period]=t.value;
    else if(d.level!=null||d.weight!=null){
      const n=Math.max(0,Math.min(100,Math.round(Number(t.value)||0)));
      if(t.value!==''&&+t.value!==n)t.value=n;
      draft.weights[d.level??d.weight]=n;
    }
    update();
  };
  form.addEventListener('focusout',e=>{if(e.target.dataset.weight!=null&&e.target.value==='')e.target.value=0});
  form.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    if('cancel'in b.dataset){box.close();return}
    const reset='reset'in b.dataset;
    if(reset||b.dataset.preset){
      draft.weights=[...presets[b.dataset.preset||'原版']];
      if(reset)for(const s of box.querySelectorAll('[data-period]'))draft[s.dataset.period]=s.value='';
      update();
    }
  };
  form.onsubmit=e=>{
    e.preventDefault();if(!validConfig(draft))return;
    box.close();
    if(!applyWeights(records,draft))window.alert('已应用到当前页面。浏览器没有允许保存，刷新后会恢复。');
  };
  update();box.showModal();box.querySelector('.score-body').scrollTop=0;
}
