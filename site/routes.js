import { googlePlace, model, stationPixels } from './location.js';

const COMIKET = 'https://www.comiket.co.jp';
const CATALOG = `${COMIKET}/info-a/C109/C109CtlgNotes.pdf`;

const officialAdmission = { label: '官方入场时间表', url: `${COMIKET}/info-a/C109/C109EntryTicket2.html` };
const officialQueues = { label: '官方票种与待机区说明', url: `${CATALOG}#page=18` };
const eastQueueMap = { label: '官方东区与西南区诱导图', url: `${CATALOG}#page=19` };
const internationalMap = { label: '官方多语会场总图', url: `${COMIKET}/info-a/TAFO/C109TAFO/C109_InternationalMap.pdf#page=1` };
const foreignTickets = { label: '国际部中文票务指南', url: `${COMIKET}/info-a/TAFO/C109TAFO/ticket_sc.html` };
const eastExitMap = { label: '官方东区临时出口图', url: `${COMIKET}/info-c/C109/C109AppealEnclosure.pdf#page=2` };
const venueAccess = { label: '场馆官方交通指南', url: 'https://www.bigsight.jp/english/visitor/access/' };

export const ROUTE_GROUPS = [
  { id: 'early', label: 'Early 提前入场' },
  { id: 'am', label: 'AM 上午入场' },
  { id: 'pm', label: 'PM 下午入场' },
  { id: 'walk', label: '车站步行' },
  { id: 'exit', label: '离场返程' },
];

// Geometry is in the same local GSI pixels as location.js. Convert it only
// when returning a route, so switching stations never transforms it twice.
const R03 = 'walk-rinkai', U11 = 'walk-bigsight', U12 = 'walk-ariake';
const stations = {
  [R03]: { id: 'sta-rinkai', code: 'R03', name: '国际展示场站', floor: '1' },
  [U11]: { id: 'sta-sight', code: 'U11', name: '东京 Big Sight 站', floor: '2' },
  [U12]: { id: 'sta-ariake', code: 'U12', name: '有明站', floor: '1' },
};
function stationPoint(station) {
  const { id, floor } = stations[station];
  return [...stationPixels[id], floor];
}
function mark(point, label, kind, align = 'above') {
  const [x, z, floor] = model(point);
  return { x, z, floor, label, kind, align };
}
function finish(route) {
  const { code, name, id } = stations[route.station];
  const start = stationPoint(route.station);
  const stationMarker = mark(start, code + ' ' + name, 'station', route.station === U11 ? 'bottom' : 'above');
  return {
    ...route,
    points: route.points.map(model),
    markers: [stationMarker, ...route.markers],
    links: [{ label: 'Google 地图 · ' + code, url: googlePlace(id) }, ...route.links],
  };
}

// C109 catalogue pp. 18–19 and international map. These are pedestrian
// corridors and waiting areas, not exact positions of a changing queue.
const RINKAI_EXIT = [84, 41, '1'];
const ARIAKE_JUNCTION = [165, 40, '1'];
const RINKAI_JUNCTION = [108, 75, '1'];
const PARK = [96, 151, '1'];
const PLAZA = [159, 260, '2'];
const WEST_ENTRY = [174, 250, '2'];
const ROOF = [200, 375, '4'];
const PARKING = [480, 82, '1'];
// Approximate release sides on the international map. Both groups use
// the East parking area, with separate waiting areas along its edge.
const EAST_EARLY = [464, 139, '1'];
const EAST_AM = [457, 99, '1'];
const TEMP_EXIT = [426, 62, '1'];
const DETOUR = [446, -12, '1'];
const eastRoad = [[265, 142, '1'], [380, 68, '1'], [414, 45, '1']];
const fromAriake = [ARIAKE_JUNCTION, [206, 105, '1'], [238, 155, '1']];
const fromRinkai = [RINKAI_EXIT, RINKAI_JUNCTION, ...fromAriake];
const sightDeck = [[112, 244, '2'], [137, 237, '2']];
const promenade = [[53, 65, '1'], PARK, [128, 207, '1'], [143, 233, '2'], PLAZA];

function toEast(station, detour) {
  // The U11 approach follows the public walkway beside the Yurikamome line.
  const approach = station === U11
    ? [...sightDeck, [154, 221, '1'], [211, 185, '1'], [239, 161, '1']]
    : station === U12 ? fromAriake : fromRinkai;
  const turn = detour
    ? [[449, 29, '1'], DETOUR, [472, -18, '1'], [478, 31, '1']]
    : [[449, 29, '1'], [462, 42, '1']];
  return [stationPoint(station), ...approach, ...eastRoad, ...turn, PARKING];
}

function toPlaza(station, viaPark) {
  let approach;
  if (station === U11) {
    // AM and PM wristband holders must join the promenade line before entry.
    approach = viaPark
      ? [[110, 243, '2'], [126, 230, '2'], [119, 215, '1'], [88, 164, '1'], ...promenade.slice(1)]
      : [...sightDeck, PLAZA];
  } else {
    const fromStation = station === U12
      ? [ARIAKE_JUNCTION, RINKAI_JUNCTION, RINKAI_EXIT]
      : [RINKAI_EXIT];
    approach = [...fromStation, ...promenade];
  }
  return [stationPoint(station), ...approach];
}

function firstStep(station, east, viaPark) {
  if (east) {
    if (station === U11) return '从东京 Big Sight 站出站，沿百合鸥线旁的步行通道往有明站方向走，在路口按「東地区」指示转向东停车场。';
    if (station === U12) return '从有明站沿百合鸥线往东京 Big Sight 方向走，到大路口按「東地区」指示转向东停车场。';
    return '出国际展示场站，沿「東地区」指示往有明站一侧走。在百合鸥线旁转向会场，到大路口再转往东停车场。';
  }
  if (station === U11) return viaPark
    ? '从东京 Big Sight 站出站，按「西南地区」待机列标识下到 Promenade 公园，先找对应票种的队尾。'
    : '从东京 Big Sight 站沿步行平台前往 2F 入口广场。';
  const begin = station === U12 ? '从有明站步行至国际展示场站一侧' : '出国际展示场站';
  return begin + (viaPark
    ? '，沿「西南地区」指示到 Promenade 公园，先找对应票种的队尾。'
    : '，沿 Promenade 公园的步行道前往 2F 入口广场。');
}

const qrExchange = '持 eplus 上午二维码须先换手环。08:00–12:30 在国际展示场站（R03）旁兑换，12:30 后改到 2F 入口广场。';
const gateNames = { east: '东区', west: '西／南区' };

function arrival(group, station, gate, detour) {
  const east = gate === 'east';
  const early = group === 'early', am = group === 'am', pm = group === 'pm';
  const viaPark = !east && (am || pm);
  const points = east ? toEast(station, detour) : toPlaza(station, viaPark);
  const markers = [];
  const steps = [firstStep(station, east, viaPark)];
  if(!east&&station!==U11){
    steps.push('从站前广场转入有顶步道，沿途经过华盛顿酒店和石与光广场。走上やぐら桥后，正前方的四座倒金字塔就是会议塔。');
    markers.push(mark([61,78,'1'],'有顶步道','landmark','left'),mark([143,233,'2'],'やぐら桥','landmark','left'));
  }
  if(east&&station!==U11)steps.push('沿有明站高架旁的人行道南行，过路口后转向东馆外侧。沿途可看到东 4–6 馆外墙，继续前往东停车场。');
  if(!east&&station===U11&&!viaPark)steps.push('从车站二层沿连桥斜向会议塔，抵达入口广场。不需要先下到地面。');
  let description, time, links;
  if (early) {
    time = '08:00–10:00 到场换手环 · 10:30 起入场';
    description = east
      ? '限票面指定东区的提前入场券。12:00 后改从西／南区入场。'
      : '按票面指定入口签到。西／南区在 2F 换手环，4F 屋顶展示场等候。';
    links = [officialQueues, eastQueueMap, internationalMap, foreignTickets];
    steps.unshift('带好纸质提前入场券和与票面姓名一致的证件原件，如护照。更衣室提前券请前往 TFT 西翼 2F。');
  } else if (am) {
    time = '预计 11:00 起入场';
    description = '本线适用于已戴好上午手环的访客。' + qrExchange;
    if (station !== R03) steps.unshift('如需上午兑换，官方建议坐百合鸥线到有明站（U12），先步行至 R03 换手环，再选择从 R03 出发。');
    links = [internationalMap, foreignTickets, eastQueueMap];
  } else if (pm) {
    time = '约 12:30 起 · 上午入场结束后';
    description = '下午仅从西侧入场。无论是否已购手环，都先排下午队。入场后可前往东、西、南馆。';
    links = [officialQueues, eastQueueMap, officialAdmission];
  } else {
    time = !east && station !== U12
      ? '平日到主入口约 ' + (station === U11 ? '3' : '7') + ' 分钟 · 绕行和排队另计'
      : '步行示意 · 请按现场标识分流';
    description = east
      ? '东停车场仅供东区提前票和上午手环入场。下午请改走西侧。'
      : '路线终点为 2F 入口广场。活动当天请按票种前往指定待机区。';
    links = [venueAccess, internationalMap, eastQueueMap, foreignTickets];
  }

  if ((am || group === 'walk') && points.includes(RINKAI_EXIT)) {
    markers.push(mark(RINKAI_EXIT, 'eplus 换手环', 'exchange', 'bottom'));
  }
  if (east) {
    markers.push(mark(eastRoad[0], '转往东停车场', 'turn'));
    if (detour) markers.push(mark(DETOUR, '09:00 后绕行', 'turn', 'left'));
    steps.push(detour
      ? '09:00 后按官方图的虚线绕往停车场外围，再随工作人员指引进入待机区。'
      : '图中为 09:00 前的路线。09:00 后请切换绕行路线，按现场引导走。');
    markers.push(mark(PARKING, early ? '东停车场换手环' : '东停车场待机', early ? 'exchange' : 'queue', 'left'));
    if (early || am) {
      const side=early?EAST_EARLY:EAST_AM;
      points.push(side);
      markers.push(mark(side, early?'提前入场 · 东8侧':'上午入场 · 东7侧', 'entry', 'bottom'));
      steps.push(early
        ? '在东停车场签到换手环，前往靠东8馆一侧的提前入场待机区。10:30 起随队入场。'
        : '在东停车场找靠东7馆一侧的上午入场队列，约 11:00 起随队入场。');
    }
  } else if (early) {
    points.push([160, 287, '2'], [164, 319, '2'], [180, 343, '4'], ROOF);
    markers.push(mark(PLAZA, '2F 签到换手环', 'exchange', 'right'), mark(ROOF, '4F 屋顶待机', 'queue', 'bottom'));
    steps.push('在 2F 入口广场 Tully’s Coffee 旁签到换手环。', '跟随工作人员上到 4F 屋顶展示场等候，10:30 起按引导入场。');
  } else if (viaPark) {
    points.push(WEST_ENTRY);
    markers.push(mark(PARK, 'Promenade 公园', 'queue', 'left'));
    if (pm) {
      markers.push(mark(PLAZA, '2F 现场售票', 'exchange', 'bottom'));
      steps.push('现场购票者在队伍行进途中，由工作人员带往 2F 入口广场大屏附近购买下午手环。');
    }
    markers.push(mark(WEST_ENTRY, '西南入口', 'entry', 'right'));
    steps.push('戴好手环，随队从西侧入口进场。');
  } else {
    markers.push(mark(PLAZA, '2F 入口广场', 'entry', 'right'));
  }

  if (am) steps.push('若一侧待机区已满，工作人员可能引导至另一侧。');
  if (group === 'walk') {
    steps.push(qrExchange);
    if (station !== R03) steps.push('上午需要兑换时，官方建议乘百合鸥线至有明站（U12），再步行到 R03。');
  }
  const label = group === 'walk'
    ? stations[station].name + ' → ' + gateNames[gate]
    : gateNames[gate] + (early ? '提前' : am ? '上午' : '下午') + '入场';
  return finish({
    id: group === 'walk' ? station : group + '-' + gate, group, label, gate, station, detour,
    color: east ? '#464fcb' : '#03796e',
    floor: points[0][2], points, markers, description, time, steps, links,
  });
}

function departure(id) {
  const east = id === 'exit-east';
  const station = id === 'exit-bigsight' ? U11 : R03;
  const { name } = stations[station];
  // The temporary exit connects to the road along the halls, before the
  // turn into the east waiting area.
  const points = east
    ? [stationPoint(R03), ...fromRinkai, ...eastRoad.slice(0, 2), TEMP_EXIT].reverse()
    : toPlaza(station, false).reverse();
  return finish({
    id, group: 'exit', gate: east ? 'east' : 'west', station, detour: false,
    label: east ? '东区临时出口' : '离场前往' + name,
    color: '#a83d62', floor: points[0][2], dashed: true, points,
    markers: [east ? mark(TEMP_EXIT, '东 7 馆临时出口', 'exit', 'left') : mark(PLAZA, '2F 入口广场', 'exit', 'right')],
    time: east ? '12:00–17:00 · 开放以现场为准' : '从 2F 入口广场离场',
    description: east
      ? '东 7 馆临时出口仅供离场。虚线示意返回临海线国际展示场站的方向。'
      : '虚线示意离场步行方向。遇到单向通行或车站限流，请按现场指示绕行。',
    steps: east
      ? ['在东 7 馆靠道路一侧找「臨時出口」标识，确认开放后出馆。', '沿东展馆外侧步道前往有明站方向，再按「国際展示場駅」标识返回 R03。']
      : ['从工作人员指定的出口离场，到达 2F 入口广场。', station === U11
        ? '沿百合鸥线标识走步行平台，抵达东京 Big Sight 站（U11）。'
        : '沿 Promenade 公园步行道，按「国際展示場駅」标识返回临海线国际展示场站（R03）。'],
    links: east ? [eastExitMap, venueAccess] : [internationalMap, venueAccess],
  });
}

export function routeVariant(route, gate = route.gate, station = route.station, detour = false) {
  if (route.group === 'exit') return route;
  const direction = gate === 'east' && route.group !== 'pm' ? 'east' : 'west';
  const origin = Object.hasOwn(stations, station) ? station : R03;
  return arrival(route.group, origin, direction, direction === 'east' && Boolean(detour));
}

export const ROUTES = [
  ...['early', 'am'].flatMap(group => ['east', 'west'].map(gate => arrival(group, R03, gate, false))),
  arrival('pm', R03, 'west', false),
  ...[R03, U11, U12].map(station => arrival('walk', station, 'west', false)),
  ...['exit-rinkai', 'exit-bigsight', 'exit-east'].map(departure),
];

// The last point of each station route is the start of the shopping plan.
// A waiting area is not an assigned door. Join the indoor corridor network
// without treating a temporary exit or a particular hall as a required stop.
const release={
  'early-east':['东停车场 · 东8侧','东区提前入场','east-access','从东停车场靠东8馆一侧随队进入东区。'],
  'early-west':['4F 屋顶展示场','西南提前入场','west-gate','在 2F 入口广场签到并上楼等候。放行后从 4F 屋顶展示场出发。'],
  'am-east':['东停车场 · 东7侧','东区上午入场','east-access','戴好上午手环，从东停车场靠东7馆一侧随队进入东区。'],
  'am-west':['2F 入口广场','西南上午入场','entrance','戴好上午手环，在 Promenade 公园等候，随队从 2F 西南入口入场。']
};
export const openings=new Map(ROUTES.filter(r=>release[r.id]).map(r=>{
  const [place,name,join,step]=release[r.id], [x,z,floor]=r.points.at(-1);
  return [r.id,{id:r.id,group:r.group,gate:r.gate,place,name,join,step,x,z,floor,links:[internationalMap,officialQueues,foreignTickets]}];
}));
