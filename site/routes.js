const COMIKET = 'https://www.comiket.co.jp';
const CATALOG = `${COMIKET}/info-a/C109/C109CtlgNotes.pdf`;

const officialAdmission = { label: '官方入场时间表', url: `${COMIKET}/info-a/C109/C109EntryTicket2.html` };
const officialQueues = { label: '官方票种与待机区说明', url: `${CATALOG}#page=18` };
const eastQueueMap = { label: '官方东区与西南区诱导图', url: `${CATALOG}#page=19` };
const internationalMap = { label: '官方多语会场总图', url: `${COMIKET}/info-a/TAFO/C109TAFO/C109_InternationalMap.pdf#page=1` };
const foreignTickets = { label: '国际部中文票务指南', url: `${COMIKET}/info-a/TAFO/C109TAFO/ticket_tc.html` };
const eastExitMap = { label: '官方东区临时出口图', url: `${COMIKET}/info-c/C109/C109AppealEnclosure.pdf#page=2` };
const venueAccess = { label: '场馆官方交通指南', url: 'https://www.bigsight.jp/english/visitor/access/' };

const RINKAI = [-65, 60, '1'];
const ARIAKE = [-86, 48, '1'];
const BIG_SIGHT = [-19, 60, '2'];
const PROMENADE = [-36, 46, '1'];
const PLAZA = [-5, 33, '2'];
const WEST_ENTRY = [2, 27, '2'];
const EAST_QUEUE = [-106, 12, '1'];
const EAST_ENTRY = [-96, 4, '1'];
const EAST_TEMPORARY_EXIT = [-96, 17, '1'];
function marker([x, z, floor], label, kind, align = 'above') {
  return { x, z, floor, label, kind, align };
}

const eastWalk = [
  RINKAI, [-76, 58, '1'], [-89, 43, '1'], [-103, 38, '1'],
  [-108, 27, '1'], EAST_QUEUE, [-104, 5, '1'], EAST_ENTRY,
];
const westWalk = [
  RINKAI, [-52, 57, '1'], [-43, 51, '1'], PROMENADE,
  [-27, 43, '1'], [-17, 42, '1'], [-14, 40, '2'], PLAZA, WEST_ENTRY,
];
const rinkaiMarker = marker(RINKAI, '国际展示场站', 'station', 'bottom');
const westEntryMarker = marker(WEST_ENTRY, '西南入口', 'entry', 'right');
const eastEntryMarker = marker(EAST_ENTRY, '东区入口', 'entry', 'right');
const promenadeMarker = marker(PROMENADE, 'Promenade 公园', 'queue', 'left');
const exitMarker = marker(PLAZA, '2F 入口广场', 'exit', 'right');

export const ROUTE_GROUPS = [
  { id: 'early', label: 'Early 提前入场' },
  { id: 'am', label: 'AM 上午入场' },
  { id: 'pm', label: 'PM 下午入场' },
  { id: 'walk', label: '车站步行' },
  { id: 'exit', label: '离场返程' },
];

export const ROUTES = [
  {
    id: 'early-east', group: 'early', label: '东区提前入场', color: '#4b58e5', floor: '1',
    points: eastWalk,
    markers: [rinkaiMarker, marker(EAST_QUEUE, '东停车场换手环／排队', 'exchange', 'right'), eastEntryMarker],
    description: '适用于票面指定东区的提前入场券。东停车场办理签到和换手环，开场前在同一带等候。',
    time: '08:00 开始签到 · 10:30 起入场',
    steps: [
      '从国际展示场站出站，按工作人员指引沿东区路线走。官方图还标有 09:00 后的绕行线。',
      '持票按票面时间前往东停车场换手环，再进入东区待机列。',
      '10:30 起按引导进入东区。12:00 后，即使持东区提前票，也应从西南区入场。',
    ],
    links: [officialQueues, eastQueueMap, officialAdmission],
  },
  {
    id: 'early-west', group: 'early', label: '西／南区提前入场', color: '#088a81', floor: '2',
    points: [...westWalk.slice(0, -1), [-1, 31, '2'], [6, 34, '2'], [11, 36, '4'], [26, 34, '4'], [31, 26, '4']],
    markers: [
      rinkaiMarker,
      marker(PLAZA, '入口广场 2F 换手环', 'exchange', 'left'),
      marker([26, 34, '4'], '屋顶展示场排队', 'queue', 'bottom'),
      marker([31, 26, '4'], '西南提前入场', 'entry', 'right'),
    ],
    description: '适用于票面指定西南区的提前入场券。签到和开场前排队位于不同楼层。',
    time: '08:00 开始签到 · 10:30 起入场',
    steps: [
      '按票面时间抵达入口广场 2F，在 Tully’s Coffee 附近签到换手环。',
      '按指引上到 4F 屋顶展示场排队。',
      '10:30 起依现场指引进入西／南展区。',
    ],
    links: [officialQueues, officialAdmission, internationalMap],
  },
  {
    id: 'am-east', group: 'am', label: '东区上午入场', color: '#4b58e5', floor: '1',
    points: eastWalk,
    markers: [rinkaiMarker, marker(EAST_QUEUE, '东停车场排队', 'queue', 'right'), eastEntryMarker],
    description: '已戴好上午手环的参观者可选择东停车场待机列，到场后直接跟队。',
    time: '11:00 起入场（预计）',
    steps: [
      '在国际展示场站出站后按工作人员引导往东停车场。09:00 后的绕行见官方图。',
      '已持上午手环可直接进入待机队列。国际 eplus 电子票需先换手环，再前往队列。',
      '东区待机区容量用尽时，可能改为仅从另一侧排队。以现场引导为准。',
    ],
    links: [officialQueues, eastQueueMap, foreignTickets],
  },
  {
    id: 'am-west', group: 'am', label: '西／南区上午入场', color: '#088a81', floor: '2',
    points: westWalk,
    markers: [rinkaiMarker, promenadeMarker, westEntryMarker],
    description: '已戴好上午手环的参观者可选择西南方向，在 Promenade 公园待机。',
    time: '11:00 起入场（预计）',
    steps: [
      '从国际展示场站出站，跟随西南区指示前往 Promenade 公园（プロムナード公園）。',
      '已持上午手环可直接排队。持国际 eplus 电子票者须先在临海线车站附近换手环。',
      '待工作人员引导，前往西南入口。排队满员时可能引导至另一侧。',
    ],
    links: [officialQueues, eastQueueMap, foreignTickets],
  },
  {
    id: 'pm-west', group: 'pm', label: '西／南区下午入场', color: '#bb620a', floor: '2',
    points: westWalk,
    markers: [rinkaiMarker, promenadeMarker, marker(PLAZA, '2F 大屏附近售票', 'exchange', 'bottom'), westEntryMarker],
    description: '下午手环统一由西侧入场。需要现场购买时，仍应先进入待机列。',
    time: '约 12:30 起入场',
    steps: [
      '前往 Promenade 公园的下午待机列。上午进场完成后，下午队列开始入场。',
      '如需购买当日下午手环，排队过程中由工作人员带往入口广场 2F 大屏附近售票点。',
      '从西侧入口进场，再按馆内指引前往东、西或南展馆。',
    ],
    links: [officialQueues, eastQueueMap, officialAdmission],
  },
  {
    id: 'walk-rinkai', group: 'walk', label: '国际展示场站步行', color: '#346d9c', floor: '1',
    points: westWalk.slice(0, -1),
    markers: [rinkaiMarker, marker([-60, 57, '1'], 'eplus 当日 QR 换手环', 'exchange', 'left'), marker(PLAZA, '入口广场 2F', 'entry', 'right')],
    description: '临海线国际展示场站（R03）是官方推荐的来场车站。这里展示通往主入口广场的步行方向。',
    time: '场馆参考约 7 分钟 · 活动排队另计',
    steps: [
      '从国际展示场站出站，沿步行通道向入口广场方向走。早上按当天票种的引导分流。',
      '持 eplus 当日上午电子票者，8:00 后在临海线站旁指定点兑换手环；12:30 后到场按国际部指引前往入口广场兑换。',
      '如走东区，选看对应的东区提前或上午路线。',
    ],
    links: [venueAccess, internationalMap, foreignTickets],
  },
  {
    id: 'walk-bigsight', group: 'walk', label: '东京 Big Sight 站步行', color: '#346d9c', floor: '2',
    points: [BIG_SIGHT, [-17, 53, '2'], [-16, 45, '2'], [-12, 39, '2'], PLAZA],
    markers: [marker(BIG_SIGHT, '东京 Big Sight 站', 'station', 'bottom'), marker(PLAZA, '入口广场 2F', 'entry', 'right')],
    description: '百合鸥线东京 Big Sight 站（U11）可经步行平台到主入口广场。活动早晨可能因管制大幅绕行。',
    time: '场馆参考约 3 分钟 · 现场分流另计',
    steps: [
      '出站后按 Tokyo Big Sight 的步行平台标识前往入口广场。',
      '早上持 eplus 上午电子票者，官方建议乘百合鸥线在有明站下车，以便前往临海线站旁的兑换点。',
      '抵达入口广场后仍须按票种加入指定队列。',
    ],
    links: [venueAccess, internationalMap, foreignTickets],
  },
  {
    id: 'walk-ariake', group: 'walk', label: '有明站步行', color: '#346d9c', floor: '1',
    points: [ARIAKE, [-79, 51, '1'], [-69, 56, '1'], RINKAI, ...westWalk.slice(1, -1)],
    markers: [marker(ARIAKE, '有明站', 'station', 'left'), rinkaiMarker, marker(PLAZA, '入口广场 2F', 'entry', 'right')],
    description: '百合鸥线有明站（U12）可步行至临海线国际展示场站，再按票种前往 C109 队列。',
    time: '依票种分流 · 以当天诱导为准',
    steps: [
      '出有明站后，跟随国际展示场站／Tokyo Big Sight 的步行标识。',
      '持国际 eplus 上午电子票者，先在临海线站旁指定点换手环。',
      '按当天入口安排前往东区或西南区。路线中虚拟定位均为示意。',
    ],
    links: [internationalMap, foreignTickets, eastQueueMap],
  },
  {
    id: 'exit-rinkai', group: 'exit', label: '离场前往国际展示场站', color: '#a83d62', floor: '2', dashed: true,
    points: [...westWalk.slice(0, -1)].reverse(),
    markers: [exitMarker, rinkaiMarker],
    description: '从主入口广场一带返回临海线车站的步行示意。馆内实际开放的出口与人流方向依现场控制。',
    time: '适用于从主入口广场方向离场',
    steps: [
      '从工作人员指定的出口离场。地图以主入口广场为返程示意起点。',
      '沿国际展示场站（国際展示場駅）标识走，注意活动期间的临时单向步行道。',
      '抵达临海线国际展示场站（R03）。',
    ],
    links: [venueAccess, internationalMap],
  },
  {
    id: 'exit-bigsight', group: 'exit', label: '离场前往东京 Big Sight 站', color: '#a83d62', floor: '2', dashed: true,
    points: [PLAZA, [-12, 39, '2'], [-16, 45, '2'], [-17, 53, '2'], BIG_SIGHT],
    markers: [exitMarker, marker(BIG_SIGHT, '东京 Big Sight 站', 'station', 'bottom')],
    description: '从主入口广场一带沿步行平台前往百合鸥线车站。实际出口、回程通道和车站限流依现场指引。',
    time: '适用于从主入口广场方向离场',
    steps: [
      '从工作人员指定的出口离场，再循 Tokyo Big Sight 站／百合鸥线标识。',
      '沿步行平台前往东京 Big Sight 站（U11）。',
      '若平台启动分流，按工作人员指示改走指定方向。',
    ],
    links: [venueAccess, internationalMap],
  },
  {
    id: 'exit-east', group: 'exit', label: '东区临时出口', color: '#a83d62', floor: '1', dashed: true,
    points: [EAST_TEMPORARY_EXIT, [-98, 23, '1'], [-92, 29, '1'], [-73, 31, '1'], [-54, 36, '1'], [-50, 49, '1'], RINKAI],
    markers: [marker(EAST_TEMPORARY_EXIT, '东 7 馆南侧临时出口', 'exit', 'left'), rinkaiMarker],
    description: 'C109 主办方的场地图在东 7 馆南侧标出临时出口。地图虚线示意从该出口前往国际展示场站的方向。',
    time: '官方场地图标注 12:00–17:00 · 开放以现场为准',
    steps: [
      '从东 7 馆南侧找「臨時出口」标识，在工作人员开放并指引时使用。',
      '离场后沿指定步行通道前往临海线国际展示场站。遇到单向管制时，按现场指示绕行。',
    ],
    links: [eastExitMap, venueAccess],
  },
];
