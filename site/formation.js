import {html,icon} from './ui.js';

// Activity names come from booth announcements. Coordinates in the graphic are schematic.
const lanes={
  sale:['物贩','#2265cb'],visit:['参观','#2068be'],demo:['体验','#008273'],gift:['领赠品','#008273'],
  show:['舞台','#7552bd'],ticket:['领券','#b4620b'],photo:['摄影','#aa4280'],sign:['签名','#8050ba'],
  trade:['购买','#2265cb'],meet:['合影','#aa4280'],card:['明信片','#ae5512'],bag:['邦布袋','#008273']
};
const custom={
  112:['sale','meet','photo'],1123:['sale','ticket','meet'],1241:['sale','gift'],
  1422:['photo','show'],2511:['sale'],2522:['sale','gift','demo'],2523:['sale'],
  2541:['sale','ticket','show'],2621:['bag','card','show'],2641:['sale','visit']
};
const tips={
  2621:'舞台区领取邦布袋，按要求发帖可领明信片。周边请另到 2511。',
  2511:'这里是物贩区。舞台和赠品请另到 2621。',
  2541:'舞台观览整理券要求游戏成就等级达到 40。发券时刻待公布。',
  1123:'先消费满 ¥5,000 领合影券，再按券面场次回来合影。',
  1241:'仅支持无现金支付。扇子与发帖赠品的领取条件不同。',
  2523:'先核对商品是否标有「会場販売無し」。该标记表示仅限网购。'
};
export function activityKeys(r){
  if(!r.enterprise)return ['trade'];
  if(custom[r.label])return custom[r.label];
  const notes=(r.experiences||[]).join(' ');
  const goods=(r.offerings||[]).join(' ');
  const a=[];
  if(r.items?.length||r.prices?.length||/销售|物贩|套装|周边|挂画|书籍|手办|食品|点心|立牌|商品|制品|专辑|玩具|果干|音乐|画集|纪念册|杂货/.test(goods))a.push('sale');
  if(/整理券|领券|发券|优先观览券/.test(notes))a.push('ticket');
  if(/试玩|体验区|游戏体验|试用|小游戏/.test(notes+' '+goods))a.push('demo');
  if(/签名会/.test(notes))a.push('sign');
  if(/摄影会|合影会/.test(notes))a.push('photo');
  if(/舞台|演唱会|座谈/.test(notes))a.push('show');
  if(/派发|领取|赠品发放/.test(notes))a.push('gift');
  return a.length?a.slice(0,3):['visit'];
}
export const purposes=r=>activityKeys(r).map(k=>lanes[k][0]).join(' / ');
const person=(x,y,c)=>'<g transform="translate('+x+' '+y+')" fill="'+c+'" stroke="white" stroke-width="1.2"><path d="M-7 5Q-7 -1 0 -1T7 5V7H-7Z"/><circle cy="-3" r="4.3"/></g>';
const arrow=(x,y,c,dir=1)=>'<path transform="translate('+x+' '+y+') scale('+dir+' 1)" d="M-3 -4L2 0L-3 4" fill="none" stroke="'+c+'" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>';
const label=(x,y,s,c='#334864')=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" text-anchor="middle" font-size="11.5" font-weight="700">'+html(s)+'</text>';
export function shapeFor(r){
  if(r.enterprise)return activityKeys(r).length>1?'按目的分流':'折返候场';
  return r.queue.level===3?'分段候场':r.queue.level===2?'折返候场':'单列候场';
}
export function diagramHeight(r){
  return ['分段候场','折返候场'].includes(shapeFor(r))?88:activityKeys(r).length*30+6;
}
export function sketch(r){
  const keys=activityKeys(r),shape=shapeFor(r);
  const split=shape==='分段候场',turn=shape==='折返候场'||split;
  const height=diagramHeight(r);
  let marks='';
  keys.forEach((k,i)=>{
    const [name,c]=lanes[k],y=18+i*30,end=turn?70:y;
    const path=turn?'M39 18H194Q206 18 206 31T194 44H72Q60 44 60 57T72 70H230':'M39 '+y+'H230';
    marks+='<path d="'+path+'" stroke="'+c+'" stroke-opacity=".13" fill="none" stroke-width="18" stroke-linecap="round"/>'+
      '<path d="'+path+'" stroke="'+c+'" stroke-opacity=".62" stroke-width="1.4" fill="none" stroke-dasharray="3 3"/>'+
      label(17,y+4,'队尾',c)+[48,70,109,131,172,193].map(x=>person(x,y,c)).join('')+arrow(89,y,c)+arrow(151,y,c);
    if(turn){
      marks+=[81,107,160,186].map(x=>person(x,44,c)).join('')+arrow(134,44,c,-1)+[79,100,142,164,202].map(x=>person(x,end,c)).join('')+arrow(121,end,c)+arrow(184,end,c);
      if(split)marks+='<rect x="95" y="32" width="79" height="23" rx="6" fill="white" stroke="'+c+'" stroke-dasharray="3 2"/>'+label(134,48,'分批放行',c);
    }
    marks+=arrow(222,end,c)+'<rect x="233" y="'+(end-11)+'" width="51" height="22" rx="6" fill="'+c+'"/>'+label(258,end+4,name,'white');
  });
  return '<svg class="formation" viewBox="0 0 288 '+height+'" role="img" aria-label="'+html(r.label+' · '+shape+' · 队尾至'+purposes(r))+'">'+marks+'</svg>';
}
export function formation(r){
  const other=r.label==='2621'?'2511':r.label==='2511'?'2621':'';
  return '<section class="flow-box"><header><b>'+icon('queue')+shapeFor(r)+'</b><small>队形示意</small></header>'+sketch(r)+
    (tips[r.label]?'<p>'+html(tips[r.label])+'</p>':'')+
    '<small>按'+(r.enterprise?'活动用途':'线索强弱')+'示意，图标不代表实际人数。分队、方向和队尾以现场「最後尾」牌为准。</small>'+
    '<footer><button data-flow="'+html(r.key)+'">在地图上看 '+icon('map')+'</button>'+
    (other?'<button data-flow-label="'+other+'">查看 '+other+icon('arrow')+'</button>':'')+'</footer></section>';
}
export function miniLine(r){
  const count=activityKeys(r).length;
  const paths=count>1?'<path d="M1 2H19L31 9H54M1 16H19L31 9"/>'+(count===3?'<path d="M1 9H31"/>':'') :
    shapeFor(r)==='单列候场'?'<path d="M1 9H54"/>':'<path d="M1 2H31Q39 2 39 6T31 10H14Q8 10 8 14T14 17H54"/>';
  return '<svg class="mini-queue" viewBox="0 0 62 20" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="1 5" stroke-linecap="round">'+paths+'</g><path fill="currentColor" d="M53 -4L61 0L53 4Z" transform="translate(0 '+(count===1&&shapeFor(r)!=='单列候场'?16:9)+')"/></svg>';
}
