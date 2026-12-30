import {$,html,icon} from './ui.js';
import {selected,planTrip,visitSegments,user,routePrefs,withdrawn,plannedItems} from './guide.js';
import {makePages,paintPage,totals,startText} from './print-pages.js';
import {importanceFor,priorityTools,editPriority} from './shopping.js';
import {pdfWriter} from './print-pdf.js';

const panel=$('print-panel'),settingsKey='C109.D3.print.settings.1',historyKey='C109.D3.print.pages.1';
const read=key=>{try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}};
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
const shortDate=()=>new Date(Date.now()+9*3600000).toISOString().slice(0,16).replace('T',' ');
const downloadIcon='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>';
const head='<header class="pdf-head"><div><h2 id="print-title">导出参展计划</h2><small>A4 竖版 · 210 × 297 mm</small></div><button class="close" data-pclose aria-label="关闭导出">'+icon('close')+'</button></header>';
function currentEntries(){
  const list=selected().filter(r=>!withdrawn(r));
  const trip=planTrip(list),order=[...trip,...list.filter(r=>user.visited[r.key])];
  // Keep the full itinerary's visit numbers when reprinting one hall or priority stops.
  const visits=new Array(trip.length);
  for(const segment of visitSegments(trip))visits.fill(segment,segment.start,segment.end);
  return order.map((r,i)=>({
    r,n:i+1,from:order[i-1]?.hall||routePrefs.start,visit:visits[i]?.visit,done:!!user.visited[r.key],must:user.saved[r.key]===2,level:importanceFor(r.key),
    note:user.notes[r.key]?.text?.trim()||'',items:plannedItems(r)
  }));
}
function option(opts,key,title,hint='',disabled=false){
  return '<label class="pdf-option"><input type="checkbox" data-pref="'+key+'"'+
    (opts[key]&&!disabled?' checked':'')+(disabled?' disabled':'')+'><span>'+title+
    (hint?'<small>'+hint+'</small>':'')+'</span></label>';
}

export function openPrint(){
  if(panel.open)return;
  let all=currentEntries();
  const prefs={...routePrefs};
  panel.dataset.mode='setup';
  panel.classList.toggle('pdf-blank',!all.length);
  if(!all.length){
    panel.innerHTML=head+'<div class="pdf-empty">'+icon('heart')+'<h3>还没有收藏摊位</h3><p>先点爱心收藏摊位，选购的本届商品也会加入购买单。</p><button class="primary" data-section="tags">去找摊位</button></div>';
    panel.onclick=e=>{if(e.target.closest('button'))panel.close()};
    panel.showModal();return;
  }
  const opts={list:true,maps:true,buy:true,author:true,transfers:true,notes:false,heat:false,write:true,mono:false,merge:false};
  const storage=read(settingsKey),past=read(historyKey);
  const linksKey='C109.D3.print.links.1',links=read(linksKey);
  opts.lines=links.show!==false;
  opts.hiddenLinks=new Set(Array.isArray(links.hidden)?links.hidden.filter(v=>typeof v==='string'&&v.length<180):[]);
  const savedOptions=['list','maps','buy','author','transfers','heat','write','mono','merge'];
  for(const key of savedOptions)if(typeof storage[key]==='boolean')opts[key]=storage[key];
  const {count}=totals(all);
  if(!opts.list&&!opts.maps&&!(opts.buy&&count))opts.list=true;
  let pages=[],current=0,version=0,building=false,stamp=shortDate(),fileUrl='';
  let chosen=new Set(),selection='all',seenBefore=false,obsolete=[];
  const manual=new Map();
  const diff=p=>past[p.code]!==p.hash;
  function selectPages(){
    chosen=new Set(pages.filter(p=>manual.get(p.code)??(selection==='all'||selection==='changed'&&diff(p))).map(p=>p.code));
  }
  const controls=(...args)=>option(opts,...args);
  const doneCount=all.filter(e=>e.done).length,mustCount=all.filter(e=>e.must).length;
  panel.innerHTML=head+
    '<div class="pdf-switch"><button data-tab="setup" aria-pressed="true">导出设置</button><button data-tab="view" aria-pressed="false">预览与选页</button></div>'+
    '<div class="pdf-body"><div class="pdf-options">'+
      '<div class="pdf-block"><h3>带上哪些内容</h3>'+
        controls('list','收藏清单','保留重要程度、必去标记和路线编号')+
        controls('maps','分馆路线图','同馆多次到访共用底图，保留全程编号')+
        controls('buy','场贩购买单',count?'已选 '+count+' 件，按数量小计，自估价不计入已知总额':'在摊位详情选择本届商品后可用',!count)+
      '</div><div class="pdf-block" id="pdf-links">'+
        controls('lines','显示路线连线','关闭后只保留摊位编号和标记')+
        '<details class="pdf-edit"><summary id="pdf-lines-summary">分段编辑</summary><div id="pdf-link-list" class="pdf-editor-list pdf-leg-list"></div></details></div>'+
      '<div class="pdf-block"><details class="pdf-edit" id="pdf-priority"><summary id="pdf-priority-summary">重要程度与必去</summary>'+
        '<input type="search" aria-label="查找收藏摊位" placeholder="搜索摊号、社团或作者" id="pdf-priority-search">'+
        '<div class="pdf-editor-list" id="pdf-priority-list"></div></details></div>'+
      '<div class="pdf-block"><h3>摊位范围</h3>'+
        '<div class="pdf-range"><select aria-label="筛选收藏范围" id="pdf-scope"><option value="all">全部收藏 · '+all.length+'</option>'+
          '<option value="todo" '+(doneCount?'':'disabled')+'>只看待逛 · '+(all.length-doneCount)+'</option>'+
          '<option value="must" '+(mustCount?'':'disabled')+'>只看必去 · '+mustCount+'</option><option value="high">只看高重要度</option></select>'+
        '<select aria-label="筛选展馆" id="pdf-hall"><option value="">全部展馆</option>'+
          [...new Map(all.map(e=>[e.r.hall,e.r.area.name]))].map(([v,t])=>'<option value="'+html(v)+'">'+html(t)+'</option>').join('')+
        '</select></div><p>沿用「'+html(startText(prefs.start))+'」的全程编号，补印单馆时不重新排序。</p></div>'+
      '<div class="pdf-block" id="pdf-details"><h3>收藏清单细节</h3><div class="pdf-grid">'+
        controls('author','作者名')+controls('transfers','换馆提示')+controls('heat','热度分数')+controls('notes','私人笔记','',!all.some(e=>e.note))+
      '</div></div>'+
      '<div class="pdf-block"><h3>打印选项</h3><div class="pdf-grid">'+controls('write','手写留白')+controls('mono','黑白省墨')+
      '</div><div id="pdf-merge">'+controls('merge','将购买项合并到收藏清单')+'</div>'+
      '<p>建议选 A4、实际大小（100%）。四边已留约 12 mm。支持表单的阅读器可以勾选并保存，结果只留在 PDF 中。</p></div>'+
      '<p id="pdf-obsolete" hidden></p>'+
      '<details class="pdf-how"><summary>打印后想改计划？</summary><p>回到收藏修改摊位、笔记或选购商品，再选「只选变动页」。按页码替换旧页，已移除的展馆页请一并抽掉。换设备前，可用收藏底部的「导出」备份完整清单，再在新设备上导入。</p></details>'+
    '</div><section class="pdf-preview" aria-label="打印预览">'+
      '<div class="pdf-nav"><button data-pdf-step="-1" aria-label="上一页">'+icon('back')+'</button><select id="pdf-jump" aria-label="选择预览页"></select><button data-pdf-step="1" aria-label="下一页">'+icon('arrow')+'</button>'+
      '<button type="button" id="pdf-lines-button" hidden>删除全部连线</button><button data-zoom aria-label="放大预览" title="放大预览">'+icon('expand')+'</button></div>'+
      '<div id="pdf-paper"></div>'+
      '<div class="pdf-paging"><label><input type="checkbox" id="pdf-include">导出此页</label><button data-pages="all">全选</button><button data-pages="none">清空</button><button data-pages="changed">只选变动页</button></div>'+
    '</section></div>'+
    '<footer class="pdf-foot"><div><b id="pdf-summary"></b><small id="pdf-message" role="status"></small></div><button class="pdf-save" id="pdf-save">'+downloadIcon+'下载 PDF</button></footer>';
  panel.showModal();
  const paper=$('pdf-paper'),jump=$('pdf-jump'),include=$('pdf-include'),send=$('pdf-save'),msg=$('pdf-message');
  const query=s=>panel.querySelector(s);
  const pageButtons=query('.pdf-paging');
  const valid=()=>panel.open&&$('pdf-paper')===paper;
  const note=()=>{msg.textContent=seenBefore?'与此浏览器上次导出的同编号页比较。':'在本机生成。下次可只补印变动页。'};
  const rankList=$('pdf-priority-list'),rankQuery=$('pdf-priority-search');
  const linkList=$('pdf-link-list'),linesButton=$('pdf-lines-button');
  function syncPriorities(){
    const fields=[['must','只看必去',all.filter(e=>e.must).length],['high','只看高重要度',all.filter(e=>e.level===3).length]];
    const scope=$('pdf-scope');
    for(const [key,title,n] of fields){
      const opt=scope.querySelector('option[value="'+key+'"]');
      opt.textContent=title+' · '+n;
      if(!n&&scope.value===key)scope.value='all';
      opt.disabled=!n;
    }
    $('pdf-priority-summary').textContent='重要程度与必去 · '+fields[0][2]+' 个必去';
    const needle=rankQuery.value.normalize('NFKC').toLowerCase().trim(),top=rankList.scrollTop;
    const found=all.filter(({r})=>!needle||[r.label,r.area.name,r.name,r.author].join(' ').normalize('NFKC').toLowerCase().includes(needle));
    rankList.innerHTML=found.map(({r})=>'<div class="pdf-priority-row"><b>'+html(r.area.code+' '+r.label+' · '+r.name)+'</b>'+priorityTools(r)+'</div>').join('')||'<p>没有匹配的收藏。</p>';
    rankList.scrollTop=top;
  }
  rankQuery.oninput=syncPriorities;
  syncPriorities();
  function syncLines(){
    const legs=pages.flatMap(p=>p.legs||[]);
    const shown=legs.filter(l=>!l.hidden).length;
    $('pdf-lines-summary').textContent='分段编辑 · '+shown+' / '+legs.length+' 段';
    const top=linkList.scrollTop;
    linkList.innerHTML=legs.map(l=>'<div><span>'+html(l.label)+'</span><button type="button" data-leg="'+html(l.id)+'" aria-label="'+html(l.label)+(l.hidden?' 恢复连线':' 删除连线')+'">'+(l.hidden?'恢复':'删除')+'</button></div>').join('')||'<p>当前范围没有连续的同馆站点。</p>';
    linkList.scrollTop=top;
    const check=query('[data-pref="lines"]');
    check.checked=opts.lines&&(!legs.length||shown===legs.length);
    check.indeterminate=opts.lines&&shown>0&&shown<legs.length;
    check.disabled=!opts.maps||!legs.length;
    linesButton.textContent=shown?'删除全部连线':'恢复全部连线';
    linesButton.hidden=!legs.length;
    linesButton.setAttribute('aria-label',linesButton.textContent);
    $('pdf-links').hidden=!opts.maps;
  }
  function setLines(show){
    opts.lines=show;opts.hiddenLinks.clear();
    storeLines();configure();
  }
  function storeLines(){
    save(linksKey,{show:opts.lines,hidden:Array.from(opts.hiddenLinks)});
  }

  function updateSummary(){
    $('pdf-summary').textContent='已选 '+chosen.size+' / '+pages.length+' 页'+(seenBefore?'　·　'+pages.filter(diff).length+' 页有变动':'');
    include.checked=chosen.has(pages[current]?.code);
    send.disabled=!chosen.size||building;
    for(let i=0;i<pages.length;i++){
      const p=pages[i];
      jump.options[i].textContent=(chosen.has(p.code)?'✓  ':'')+p.code+'   '+p.title+(seenBefore&&diff(p)?' · 变动':'');
    }
    query('[data-pages="changed"]').disabled=!seenBefore||!pages.some(diff);
    if(!pages.length)msg.textContent='当前没有可打印的内容，请调整选项。';
    else if(!chosen.size)msg.textContent='请在预览中选择要导出的页面。';
    else note();
  }
  async function preview(){
    const id=++version,p=pages[current];
    jump.value=String(current);
    query('[data-pdf-step="-1"]').disabled=!current;
    query('[data-pdf-step="1"]').disabled=current>=pages.length-1;
    query('[data-zoom]').disabled=jump.disabled=!p;
    pageButtons.hidden=!p;
    include.checked=chosen.has(p?.code);
    paper.scrollTop=paper.scrollLeft=0;
    paper.textContent=p?'正在排版…':'请勾选内容，或换一个展馆';
    if(!p)return;
    const canvas=document.createElement('canvas');
    canvas.setAttribute('aria-label',p.title+' '+p.code+' 打印预览');
    try{
      await paintPage(canvas,p,stamp,true);
      if(id===version&&valid())paper.replaceChildren(canvas);
    }catch(error){if(id===version&&valid())paper.textContent=error.message}
  }
  function configure(){
    const scope=$('pdf-scope').value,hall=$('pdf-hall').value;
    const entries=all.filter(e=>(!hall||e.r.hall===hall)&&(scope==='todo'?!e.done:scope==='must'?e.must:scope==='high'?e.level===3:true));
    const code=pages[current]?.code;
    pages=makePages(entries,{...opts,hall,scope},prefs);
    syncLines();
    const codes=new Set(pages.map(p=>p.code));
    seenBefore=pages.some(p=>Object.hasOwn(past,p.code));
    const merged=opts.list&&opts.merge&&opts.buy&&count;
    obsolete=scope==='all'&&!hall?Object.keys(past).filter(id=>{
      if(codes.has(id)||!/^([EWS]\d|LIST|BUY|PLAN)-\d+$/.test(id))return false;
      if(id.startsWith('PLAN-'))return merged;
      if(id.startsWith('LIST-'))return opts.list&&!merged;
      if(id.startsWith('BUY-'))return opts.buy&&!merged;
      return opts.maps;
    }):[];
    $('pdf-obsolete').hidden=!obsolete.length;
    $('pdf-obsolete').textContent='以下旧页已不在本次计划内，可抽掉 '+obsolete.join('、');
    selectPages();
    current=Math.max(0,pages.findIndex(p=>p.code===code));
    jump.replaceChildren(...pages.map((_,i)=>new Option('',String(i))));
    $('pdf-details').hidden=!opts.list;
    $('pdf-merge').hidden=!(opts.list&&opts.buy&&entries.some(e=>e.items.length));
    updateSummary();preview();
    const countSelected=entries.some(e=>e.items.length);
    if(opts.buy&&count&&!countSelected&&pages.length)msg.textContent='当前范围没有商品，已略过购买单。';
  }
  const release=()=>{if(fileUrl){const url=fileUrl;setTimeout(()=>URL.revokeObjectURL(url),90000);fileUrl=''}};
  panel.onclose=()=>{version++;release();panel.replaceChildren();panel.onclick=panel.onchange=panel.onclose=null};
  function setBusy(value){
    building=value;
    query('.pdf-body').inert=value;
    query('.pdf-switch').inert=value;
    send.disabled=value||!chosen.size;
  }
  async function download(){
    if(building||!chosen.size)return;
    release();
    const writer=pdfWriter(),canvas=document.createElement('canvas');
    const pick=pages.filter(p=>chosen.has(p.code));
    setBusy(true);
    try{
      for(const [i,p] of pick.entries()){
        msg.textContent='生成中　'+(i+1)+' / '+pick.length+' 页';
        await new Promise(resolve=>setTimeout(resolve,12));
        if(!valid())return;
        await paintPage(canvas,p,stamp);
        await writer.addPage(canvas,p.checks);
      }
      if(!valid())return;
      const blob=writer.finish();
      fileUrl=URL.createObjectURL(blob);
      const a=document.createElement('a');
      a.href=fileUrl;a.download='C109-三日目-'+(pick.length===1?pick[0].code:'参展计划')+'-'+stamp.replace(/\D/g,'')+'.pdf';
      a.textContent='重新下载';
      msg.replaceChildren(a);a.click();
      const history={...read(historyKey)};
      for(const id of obsolete)delete history[id];
      for(const p of pick)history[p.code]=p.hash;
      const stored=save(historyKey,history);
      save(settingsKey,Object.fromEntries(savedOptions.map(k=>[k,opts[k]])));
      const view=document.createElement('a');view.href=fileUrl;view.target='_blank';view.rel='noopener';view.textContent='打开打印';
      msg.prepend('已生成　');msg.append('　',view);
      if(!stored)msg.append('　未记录补印历史');
      // Leave the displayed changes intact until the dialog is reopened.
    }catch(error){
      if(valid())msg.textContent=error.message||'导出失败，请分馆重试。';
    }finally{
      canvas.width=canvas.height=1;
      if(valid())setBusy(false);
    }
  }
  panel.onchange=e=>{
    const t=e.target;
    if(t===jump){current=+t.value;preview();return}
    if(t===include){
      const code=pages[current].code;
      manual.set(code,t.checked);
      selectPages();
      updateSummary();return;
    }
    if(t.dataset.pref==='lines')return setLines(t.checked);
    if(t.dataset.pref)opts[t.dataset.pref]=t.checked;
    configure();
  };
  panel.onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    const d=b.dataset;
    if('pclose' in d)return panel.close();
    if(building)return;
    if(b===linesButton)return setLines(!pages.some(p=>p.legs?.some(l=>!l.hidden)));
    if(d.leg){
      const legs=pages.flatMap(p=>p.legs||[]);
      const currentLeg=legs.find(l=>l.id===d.leg);
      if(!currentLeg)return;
      if(!opts.lines){
        for(const p of makePages(all,{...opts,maps:true,list:false,buy:false,hall:'',scope:'all'},prefs)){
          for(const l of p.legs||[])opts.hiddenLinks.add(l.id);
        }
        opts.lines=true;
      }
      if(currentLeg.hidden)opts.hiddenLinks.delete(d.leg);
      else opts.hiddenLinks.add(d.leg);
      const code=pages.find(p=>p.legs?.some(l=>l.id===d.leg))?.code;
      if(code)current=pages.findIndex(p=>p.code===code);
      storeLines();configure();
      linkList.querySelector('[data-leg="'+CSS.escape(d.leg)+'"]')?.focus({preventScroll:true});
      return;
    }
    if(b.closest('#pdf-priority-list')&&(d.favLevel||'favMust'in d)){
      const key=b.closest('[data-rank-key]').dataset.rankKey;
      if(editPriority(b)){
        all=currentEntries();syncPriorities();configure();
        const target=d.favLevel?'[data-fav-level="'+d.favLevel+'"]':'[data-fav-must]';
        rankList.querySelector('[data-rank-key="'+CSS.escape(key)+'"] '+target)?.focus({preventScroll:true});
      }
      return;
    }
    if(d.tab){
      panel.dataset.mode=d.tab;
      panel.querySelectorAll('[data-tab]').forEach(x=>x.setAttribute('aria-pressed',String(b===x)));
    }
    if(d.pdfStep){current+=Number(d.pdfStep);preview()}
    if('zoom'in d){
      const zoom=paper.classList.toggle('zoom');
      b.title=zoom?'适应页面':'放大预览';b.setAttribute('aria-label',b.title);
      b.innerHTML=icon(zoom?'minus':'expand');paper.scrollTop=paper.scrollLeft=0;
    }
    if(d.pages){
      selection=d.pages;manual.clear();selectPages();
      updateSummary();
      if(chosen.size){current=pages.findIndex(p=>chosen.has(p.code));preview()}
    }
    if(b===send)download();
  };
  configure();
}
