// Keep event notices, past observations and social metrics separate.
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
export function queueRecord(r,facts=[]){
  const now=facts.filter(f=>f.event==='C109');
  const schedule=now.length?slots[r.label]||[]:[];
  const past=r.enterprise?[]:facts.filter(f=>f.event!=='C109')
    .sort((a,b)=>Number(b.event.slice(1))-Number(a.event.slice(1)));
  const line=past.find(f=>f.type==='line');
  const sold=past.find(f=>f.type==='soldout');
  const fans=!r.enterprise&&r.audience?.followers>500000;
  const listed=!r.enterprise&&!!(now.length||past.length);
  const kind=now.length?'rule':line?'history':past.length?'note':'none';
  const title=now.length?'本届公告':line?line.event+' 排队':sold?sold.event+' 售罄':past.length?'往届公告':'';
  return {now,past,schedule,line,sold,fans,listed,kind,title};
}
export const queueOrder=(a,b)=>Number(!!b.queue.now.length)-Number(!!a.queue.now.length)||
  Number(!!b.queue.line)-Number(!!a.queue.line)||
  Number(b.queue.past[0]?.event.slice(1)||0)-Number(a.queue.past[0]?.event.slice(1)||0)||
  a.label.localeCompare(b.label);
