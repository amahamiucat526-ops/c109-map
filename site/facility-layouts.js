// Markers refer to the cropped plan, measured from its top left.
const catalog = 'https://www.comiket.co.jp/info-a/C109/C109CtlgNotes.pdf';
const cosplay = 'https://www.comiket.co.jp/info-p/C109/images/C109Sight4Web.pdf#page=1';
const visitor = 'https://www.bigsight.jp/visitor/floormap/';
const overview = 'https://www.comiket.co.jp/info-a/TAFO/C109TAFO/C109_InternationalMap.pdf#page=1';
const beginner = 'https://harenohi.comiket.co.jp/index.php/beginnersguide/generals/guideonsite/';
const tft = 'https://www.bigsight.jp/organizer/buildings/tft/facilities/pdf/hall.pdf#page=1';

function mark(label, x, y) {
  return { label, x, y };
}

function layout(id, source, note, markers, hasPhoto = false) {
  const base = './interiors/' + id;
  return {
    image: base + '.png', source, note, markers,
    ...(hasPhoto ? { photo: base + '.jpg', photoSource: visitor } : {})
  };
}

export const FACILITY_LAYOUTS = {
  e8: layout('e8', catalog + '#page=12',
    '东 8 馆内外为 Cosplay 区，图下方的连接空间通往东 7 馆。第三日 10:30–16:00 开放。', [
      mark('东 8 馆 Cosplay 区', 0.56, 0.53),
      mark('连接东 7 馆', 0.38, 0.865)
    ]),
  'east7-outside': layout('east7-outside', cosplay,
    '星标是东 7 馆外的天线场地（アンテナサイト），第三日 13:00–16:00 开放。', [
      mark('东 7 馆外摄影区', 0.51, 0.79),
      mark('东 7 馆', 0.84, 0.29)
    ]),
  rooftop: layout('rooftop', beginner,
    '浅蓝色区域是屋顶 Cosplay 区。提前入场队伍散去后开放，第三日预计为 12:00–16:00。', [
      mark('屋顶 Cosplay 区', 0.75, 0.727),
      mark('西 4 馆', 0.328, 0.567),
      mark('西 3 馆', 0.225, 0.774)
    ]),
  garden: layout('garden', cosplay,
    '会议栋北侧的室外庭园。星标是 Cosplay 区，第三日 10:30–16:00 开放。', [
      mark('庭园 Cosplay 区', 0.425, 0.435),
      mark('会议栋接待大厅', 0.496, 0.213)
    ]),
  entrance: layout('entrance', catalog + '#page=16',
    '入口广场连接室内入口大厅。进馆后可由北侧通道去东馆，由南侧通道去西馆。', [
      mark('入口大厅', 0.464, 0.453),
      mark('入口广场', 0.685, 0.722),
      mark('东馆方向', 0.327, 0.678)
    ], true),
  'east-bridge': layout('east-bridge', cosplay,
    '从入口大厅经北通道和连接桥到东展示栋。照片为北通道实景。', [
      mark('东馆连接桥', 0.487, 0.545),
      mark('东馆中央通廊', 0.30, 0.407),
      mark('入口广场', 0.737, 0.606)
    ], true),
  'south-bridge': layout('south-bridge', overview,
    '从活动广场（イベントプラザ）出发，经西 2 馆一侧的连廊前往南展示栋。图中括号标示下层展馆的位置。', [
      mark('南馆通道', 0.87, 0.305),
      mark('通向会合广场', 0.839, 0.885),
    ], true),
};
