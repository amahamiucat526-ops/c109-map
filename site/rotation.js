// Degree controls for both plan viewers. Positive angles rotate clockwise.
export function dial(id,onChange){
  const el=document.getElementById(id),where=id==='plan-angle'?'馆内图':'地图';
  el.className='angle-control';
  const arrow='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4v6h6M3.5 10A9 9 0 1 1 4 17"/></svg>';
  el.innerHTML='<button type="button" aria-label="'+where+'逆时针旋转 15 度">'+arrow+'</button>'+
    '<button type="button" aria-expanded="false" aria-label="调整'+where+'角度" title="调整角度">0°</button>'+
    '<button type="button" aria-label="'+where+'顺时针旋转 15 度">'+arrow+'</button>'+
    '<div hidden><input type="range" min="0" max="359" step="1" value="0" aria-label="'+where+'旋转角度">'+
    '<button type="button">复位</button></div>';
  const [minus,value,plus,reset]=el.querySelectorAll('button'),menu=el.querySelector('div'),range=el.querySelector('input');
  function set(d){
    const degrees=((Math.round(d)%360)+360)%360;
    value.textContent=degrees+'°';range.value=String(degrees);
    el.classList.toggle('angled',degrees!==0);
  }
  function update(d){set(d);onChange(+range.value)}
  function expand(show){menu.hidden=!show;value.setAttribute('aria-expanded',String(show))}
  minus.onclick=()=>update(+range.value-15);plus.onclick=()=>update(+range.value+15);
  reset.onclick=()=>{update(0);expand(false)};
  value.onclick=()=>expand(menu.hidden);
  range.oninput=()=>update(+range.value);
  document.addEventListener('pointerdown',e=>{if(!el.contains(e.target))expand(false)});
  el.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){e.preventDefault();expand(false);value.focus()}});
  return {set,hide(flag){el.hidden=flag;if(flag)expand(false)}};
}
