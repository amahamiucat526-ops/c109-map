const event = 'https://www.comiket.co.jp';
const venue = 'https://www.bigsight.jp';
const guide = event + '/info-a/C109/C109CtlgNotes.pdf';
const circles = event + '/info-c/C109/C109AppealEnclosure.pdf';
const companies = event + '/info-a/C109/C109kigyou/C109_Kigyou_Booth_Pamphlet.pdf';
const cosplay = event + '/info-p/index.html';
const page = (url, n) => url + '#page=' + n;
const link = (label, url) => ({label, url});
const officialPlan = n => link('官方场刊平面图', page(guide, n));
const cosplayPlan = link('Cosplay 活动区域图', event + '/info-p/C109/images/C109Sight4Web.pdf#page=1');
const facilityPlan = link('场馆分层图', venue + '/english/download/pdf/bigsight_map_color_e.pdf');

export const SOURCES = [
  link('C109 中文指南和每日主题', event + '/info-a/TAFO/C109TAFO/index_sc.html'),
  link('会场总图与入场口', event + '/info-a/TAFO/C109TAFO/C109_InternationalMap.pdf#page=1'),
  link('社团区域与摊位配置', page(circles, 3)),
  link('企业展位配置与索引', page(companies, 10)),
  link('企业展位订正公告', event + '/info-a/C109/C109kigyou/'),
  link('Cosplay 摄影区域', cosplay), facilityPlan,
];

export const CATEGORIES = {
  circle: {label:'社团摊位', color:'#375fea'},
  corporate: {label:'企业展位', color:'#e67d20'},
  cosplay: {label:'Cosplay', color:'#e05192'},
  food: {label:'餐饮', color:'#0c8969'},
  station: {label:'周边车站', color:'#247cac'},
  passage: {label:'出入口与连廊', color:'#607c9b'},
};

export const isCity=a=>a.category==='food'||a.category==='station';
export const FLOORS = [
  {id:'all', label:'全场'}, {id:'1', label:'1F'}, {id:'2', label:'2F'},
  {id:'4', label:'4F'},
];

function hall(id, x, z, theme, description, extra = {}) {
  const [block, number] = id;
  const district = { e:'东', w:'西', s:'南' }[block];
  const corporate = block !== 'e' && Number(number) > 2;
  const [w,d] = {e:[19,27],w:[21,24],s:[27,23]}[block];
  const mapping = block === 'e' ? (number === '7' ? 4 : 3) : 5;
  const file = corporate ? companies : circles;
  const mapPage = corporate ? (block === 'w' ? 10 : 12) : mapping;
  const links = [
    link(corporate ? '官方企业展位图' : '官方社团摊位图', page(file, mapPage)),
    officialPlan(corporate ? 15 : block === 'e' ? 12 : 14),
  ];
  if (!corporate) {
    const map = {e:number === '7' ? 'east7' : 'east123', w:'west12', s:'south12'}[block];
    links.push(link('三日目社团查询 · コミケラボ', 'https://comicmarket-labo.com/c109/map/' + map + '/day3/'));
  }
  return {
    id, code:id.toUpperCase(), name:district + number + '馆',
    japanese:(block === 'e' ? '東' : district) + number + 'ホール',
    category:corporate ? 'corporate' : 'circle', floor:corporate ? '4' : '1',
    theme, description, hours:'10:30–16:00', x,z,w,d,links,...extra,
  };
}

function facility(id, code, name, category, floor, box, theme, description, hours, links, extra = {}) {
  const [x,z,w,d] = box;
  return {id,code,name,category,floor,x,z,w,d,theme,description,hours,links,...extra};
}

const visitorGuide = link('Cosplay 活动指南', cosplay);
const tableHours=link('餐饮营业日历',venue+'/visitor/shop/pdf/shops_openhours.pdf');
const trains=link('车站步行地图',venue+'/download/pdf/moyorimap.pdf');
export const AREAS = [
  hall('e1', -24,-31, '男性向原创、同人', '男性向作品集中区，与东2馆相连。'),
  hall('e2', -45,-31, '男性向、铁路旅行、机械军事', '男性向社团与铁路、旅行、机械及军事题材社团共同参展。'),
  hall('e3', -66,-31, '铁路、旅行、机械与军事', '铁路与交通、旅行记录、机械及军事题材的同人志。'),
  hall('e7', -86,-2, '男性向原创、同人', '男性向作品集中区，位于东8馆与室外摄影区之间。', {
    polygon:[[-95,-16],[-83,-18],[-77,-10],[-77,13],[-95,13]],
  }),
  hall('w1', 15,15, '原创少女漫画、少年漫画', '原创漫画社团，题材涵盖少女漫画和少年漫画。'),
  hall('w2', 39,15, '原创少年漫画、学漫、恋爱游戏', '原创少年漫画、学校漫画社及美少女恋爱游戏相关社团。'),
  hall('s1', 78,13, '历史、文学与小说、评论', '历史、原创文学、小说及评论资讯类社团。'),
  hall('s2', 78,-12, '评论与资讯', '专题评论及资讯类社团，馆内设问讯处。'),
  hall('w3', 15,15, '企业展位与周边销售', '西展示栋的企业展区，与西4馆相连。'),
  hall('w4', 39,15, '企业展位与问讯处', '企业宣传及周边销售，设有企业区问讯处。'),
  hall('s3', 78,13, '企业展位与问讯处', '南展示栋企业展区，设有企业区问讯处。'),
  hall('s4', 78,-12, '企业展位与周边销售', '南展示栋的企业展区，与南3馆相连。'),
  facility('e8','E8','东8馆','cosplay','1',[-87,-33,16,21], '室内及馆外摄影', '东8馆内外的 Cosplay 交流与拍摄区。','10:30–16:00',[cosplayPlan,officialPlan(12)],{
    japanese:'東8ホール', polygon:[[-95,-41],[-80,-44],[-79,-22],[-94,-22]],
  }),
  facility('east7-outside','E7 外','东7馆外','cosplay','1',[-84,21,21,10], '室外摄影 · 天线广场', '东7馆外的天线广场，下午开放。','13:00–16:00',[cosplayPlan,visitorGuide],{height:1}),
  facility('rooftop','屋顶','西馆屋顶展示场','cosplay','4',[29,34,42,12], '室外摄影 · 中午开放', '上午供西南区提前入场者等候，中午起用作 Cosplay 摄影区。','12:00–16:00',[cosplayPlan,officialPlan(15)]),
  facility('garden','庭园','会议栋庭园','cosplay','1',[-11,38,13,10], '室外摄影与交流', '会议栋北侧庭园，拍摄前请先征得对方同意。','10:30–16:00',[cosplayPlan,officialPlan(16)],{height:1}),
  facility('entrance','入口','主入口大厅','passage','2',[-5,24,16,14], '西南入场与馆间通行', '从入口大厅可前往东、西、南展示栋。请按当日票种选择入场队列。','',[SOURCES[1],officialPlan(16)]),
  facility('east-bridge','东连廊','东展示栋连廊','passage','2',[-14,4,9,27], '连接东馆与主入口', '从 2F 主入口大厅通往东展示栋，现场可能实行单向通行。','',[SOURCES[1],facilityPlan],{
    polygon:[[-21,-12],[-14,-14],[-5,18],[-13,20]],
  }),
  facility('south-bridge','南连廊','南展示栋连廊','passage','2',[54,30,35,8], '连接南馆与中央区域', '通往南展示栋 2F 入口，接南馆各层。','',[officialPlan(15),facilityPlan],{
    polygon:[[35,32],[65,23],[74,26],[70,30],[37,37]],
  }),
  facility('meals-east','东餐','东馆餐饮','food','2',[-50,-9,32,4],'日式定食 · 中餐 · 东馆中央通道','靠近东馆中央通道。部分餐厅临时停业。','',[tableHours],{height:1.6}),
  facility('meals-lane','食街','餐厅街','food','1',[-25,22,15,8],'乌冬 · 洋食 · Starbucks','由入口广场或会议栋前往餐厅街。','',[tableHours],{height:2.6}),
  facility('meals-main','本馆餐','会议栋餐饮','food','2',[4,46,12,9],'Eat iT! · 咖啡 · 便利店','会议栋和入口大厅的餐饮。','',[tableHours],{height:2.6}),
  facility('meals-west','西餐','西馆餐饮','food','2',[20,30,8,4],'Café Terrace Royal','西馆通道附近咖啡轻食。','',[tableHours],{height:2}),
  facility('meals-south','南餐','南馆餐饮','food','2',[59,15,5,13],'FOOD SQUARE · LAWSON','南馆企业展位附近的餐饮。','',[tableHours],{height:2}),
  facility('sta-rinkai','R03','国际展示场站','station','1',[-65,60,17,7],'临海线 · 通常步行约 7 分钟','沿步行道至入口广场，参加活动请按票种分流。','',[trains],{height:4}),
  facility('sta-sight','U11','东京 Big Sight 站','station','2',[-19,60,17,6],'百合鸥线 · 通常步行约 3 分钟','沿步行平台前往入口广场。','',[trains],{height:3}),
  facility('sta-ariake','U12','有明站','station','1',[-86,48,8,16],'百合鸥线 · 近国际展示场站','沿国际展示场站方向步行到达分流点。','',[trains],{height:4}),
].map(area => ({...area, color:CATEGORIES[area.category].color}));
