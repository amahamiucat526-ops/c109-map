// Published participation rules and past observations remain independent of the forecast.
export const levels=['资料不足','仅供参考','可能排队','重点留意'];
export const slots={
  '112':[['13:00','暂停普通合影'],['14:00','限定摄影会']],
  '1123':[['10:30','合影券 · 限 50 张'],['14:00','合影第一场'],['14:30','合影第二场']],
  '1322':[['10:30','发优先观览券'],['13:15','开始排队'],['13:30','座谈开始']],
  '1333':[['场前 5 分钟','试玩发券 · 每场 3 人']],
  '1422':[['12:00','摄影会'],['12:30','舞台'],['14:00','摄影会'],['14:30','舞台']],
  '2333':[['13:30','化妆演示']],
  '2541':[['11:00','展位节目'],['14:00','舞台第二部']],
  '2913':[['13:00','MoeMi 到场']]
};
export function forecast(r,facts=[]){
  const now=facts.filter(f=>f.event==='C109'),past=facts.filter(f=>f.event!=='C109');
  const schedule=now.length?slots[r.label]||[]:[];
  if(r.enterprise)return {schedule,now,past:[],level:0,listed:false,kind:'none',title:'',basis:'',signals:[],order:0,observed:false,sold:false};
  const fans=r.audience?.followers>500000;
  const entry=now.some(f=>f.type==='tickets');
  const rule=now.some(f=>f.type==='line');
  const recent=past.filter(f=>['C107','C108'].includes(f.event));
  const long=recent.some(f=>f.signal==='long');
  const observed=long||recent.some(f=>f.signal==='observed');
  past.sort((a,b)=>Number(b.signal==='long')-Number(a.signal==='long')||Number(b.signal==='observed')-Number(a.signal==='observed'));
  const sold=recent.some(f=>f.type==='soldout');
  const latest=r.metrics?.latest||0;
  const hot=!!(r.metrics&&!r.metrics.shared&&r.score>=85&&latest>=20260101&&r.metrics.titles>=1);
  const repeat=r.history?.last>=107&&r.history?.walls>=3;
  const hasCurrent=r.hasMenu||r.products.some(p=>p.event==='C109');
  const signals=[];
  if(r.wall)signals.push('本届壁位');
  else if(r.corner)signals.push('本届岛角');
  if(repeat)signals.push('曾有 '+r.history.walls+' 次壁位');
  if(hot)signals.push('今年有发行 · 热度 '+r.score);
  if(sold)signals.push('近两届有售罄记录');
  if(hasCurrent)signals.push('有本届商品资料');
  // A sellout, event window or entry restriction is not a measurement of line length.
  let level=0;
  if(long)level=3;
  else if(observed)level=2;
  else {
    if(r.wall&&(repeat||hot||sold))level=2;
    else if(hot&&r.score>=95&&(repeat||r.corner||hasCurrent))level=2;
    else if((r.wall&&hasCurrent)||hot||repeat||sold)level=1;
  }
  if(fans&&level===0)level=1;
  const archival=past.length&&!recent.some(f=>f.signal!=='other');
  const info=entry?'参与条件':rule?'排队规则':now.length?'本届公告':sold?'往届售罄':past.length?'历史资料':'';
  const kind=level>=3?'high':level===2?'mid':entry||rule?'rule':fans?'fans':facts.length?'note':'none';
  const title=level>=2?levels[level]:info||(fans?'50 万+ 关注':levels[level]);
  const basis=observed?'往届有现场记录':level===2?'多项线索推测':sold?'售罄不代表有长队':entry||rule?'按公告参与':now.length?'仅有公告':past.length?'早期资料未计入预测':fans?'粉丝量提醒':'缺少现场记录';
  const order=(level===3?600:entry&&schedule.length?530:observed?500:rule||entry?430:level===2?350:fans?250:facts.length?200:0)
     +(now.length?20:0)+(r.wall?5:0)+(hot?3:0)+(repeat?2:0)+(r.score||0)/100;
  return {fans,archival,level,title,kind,basis,signals,info,schedule,now,past,observed,sold,entry,rule,order,listed:fans||level>=2||facts.length>0};
}
export const queueOrder=(a,b)=>b.queue.order-a.queue.order||a.label.localeCompare(b.label);
export const how='仅收录第三日社团。红色代表 C107 或 C108 有长队或馆外等候记录，橙色代表有客流记录或多项线索吻合，紫色提醒 X 粉丝超过 50 万。粉丝数不参与队长和等待时间估算。';
export const model='推测条件为本届壁位，并有近两届参展且累计至少 3 次壁位、今年仍发行且数字热度 ≥ 85、往届售罄之一。另一种情况是今年发行且热度 ≥ 95，同时有上述壁位历史、岛角或本届商品线索。合并统计不作为热度证据。仅有售罄或发券公告不推断长队。';


// Conditional wait for a single queue. A zero-speed sample has no finite upper bound.
export function estimate(ahead,first,second){
  if([ahead,first].includes(''))return '';
  const counts=[ahead,first,second].filter(n=>n!=='').map(Number);
  if(counts.some(n=>!Number.isInteger(n)||n<0||n>99999))return '请输入 0 到 99999 之间的整数。';
  if(counts[0]===0)return '前方无人，仍需确认是否开放排队。';
  const fast=Math.max(...counts.slice(1)),slow=Math.min(...counts.slice(1));
  if(!slow)return '有一分钟没有前进，暂时不能估时。请确认是否停排。';
  const from=Math.ceil(counts[0]/fast),to=Math.ceil(counts[0]/slow);
  return '按观察速度约 '+(from===to?from:from+'–'+to)+' 分钟';
}
