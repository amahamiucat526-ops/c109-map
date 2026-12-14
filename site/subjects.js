// Keep subject, franchise and merchandise as independent facets.
const subjects=new Set('交通 旅行 铁路 美食 摄影 动物 水坝 汽车 赛车 设计 科普 公共设施 赛马 地域文化 评论 创意 水族馆 纪实 职场 财经 Cosplay 历史 植物 架空世界 创作论 科幻 音乐剧 学习 语言 物流'.split(' '));
const rules=[
 ['校园',/学園|学园|学校|高等学|スクール|放課後|放学后|校园/],
 ['日常生活',/日常|ほのぼの|日々の暮らし|日々の生活/],['奇幻',/ファンタジー|幻想世界|奇幻|異世界|異界|异世界/],
 ['治愈',/癒[しす]|治愈/],['科幻',/\bSF\b|サイエンスフィクション|科幻|宇宙船/],
 ['喜剧',/コメディ|ギャグ|搞笑|喜剧/],['恋爱',/ラブコメ|恋人|恋愛|恋爱|ラブラブ|初恋|純愛/],
 ['百合',/百合漫画|百合本|百合向|ガールズラブ/],['魔法',/魔法|魔術師|魔術学校/],
 ['悬疑推理',/サスペンス|ミステリ|推理|探偵/],['恐怖怪谈',/ホラー|怪談|怪异|怪奇|怪異|恐怖/],
 ['美食',/グルメ|料理|レシピ|ラーメン|美食|食谱|食べ歩き/],['旅行',/旅行|旅の|紀行|游记|旅行記|旅行誌|ツーリング/],
 ['铁路',/鉄道|電車|铁道|铁路|新幹線|機関車|地下鉄/],['历史',/歴史|历史|時代劇|幕末|江戸時代/],
 ['职场',/会社員|オフィス|职场|社畜|サラリーマン/],['技术',/技術書|プログラミング|程序设计|入門書/],
 ['偶像',/アイドル|偶像/],['Cosplay',/コスプレ|cosplay/i],['虚拟主播',/VTuber|バーチャルYouTuber|虚拟主播/i],
 ['机甲',/ロボット|机甲|モビルスーツ|メカニック/],['巫女',/巫女/],['女仆',/メイド服|メイド喫茶|女仆/],
 ['和服',/浴衣|着物|和服|振袖/],['泳装',/水着|泳装/],['猫耳',/猫耳|ネコミミ/],
 ['ASMR',/ASMR|バイノーラル|ダミーヘッド/i],['桌上角色扮演',/TRPG|テーブルトークRPG/i],
 ['合集',/総集編|アンソロジー|总集篇/]
];
const franchiseRules=[
 ['偶像',/アイドルマスター|ラブライブ/],['虚拟主播',/ホロライブ|にじさんじ|ぶいすぽっ|ReGLOSS|あおぎり高校/],
 ['机甲',/ガンダム|マクロス|エヴァンゲリオン|パトレイバー|ARMORED CORE/],['桌上角色扮演',/TRPG|シノビガミ/],
 ['魔法',/魔法少女|プリキュア/],['乐队',/ガールズバンドクライ|BanG Dream|MyGO!!!!!|Ave Mujica|ぼっち・ざ・ろっく/],
 ['校园',/ブルーアーカイブ|学園アイドルマスター|ラブライブ/],['铁路',/鉄道むすめ|青春鉄道/],
 ['赛马',/ウマ娘/],['舰船',/艦隊これくしょん|アズールレーン/],['虚拟歌手',/VOCALOID|初音ミク/]
];
export function classify(r,base,titles,verified=[]){
  const info=new Map();
  const add=(theme,basis,url)=>{if(!info.has(theme))info.set(theme,{theme,basis,url})};
  add(base,r.enterprise?'展位分类':'场刊分区');
  verified.forEach(s=>add(s.theme,s.basis,s.url));
  r.tags=r.tags.filter(t=>{if(!subjects.has(t))return true;add(t,'已收录的作品或品书分类');return false});
  const older=[r.best?.title,...(r.examples||[]).map(([n])=>n)].filter(Boolean);
  for(const [theme,re] of rules){
    const title=titles.find(t=>re.test(t));
    if(title)add(theme,'本届品名或公告关键词');
    else if(older.some(t=>re.test(t)))add(theme,'过往作品标题关键词');
  }
  for(const [theme,re] of franchiseRules)if(r.ips.some(ip=>re.test(ip)))add(theme,'关联 IP 题材');
  r.themeInfo=Array.from(info.values());
  r.themes=[...info.keys()];
}
export function brandIPs(r,origins,ipName,text){
  const norm=v=>v.normalize('NFKC').replace(/[\s:・!！\-]/g,'').toLowerCase();
  const source=norm([r.name,...text].join(' '));
  return origins.filter(k=>[k,ipName(k)].some(n=>norm(n).length>=2&&n!=='Key'&&source.includes(norm(n))));
}
export const emptyFacets=()=>({ips:[],themes:[],tags:[]});
export const groups=[['ips','IP'],['themes','题材'],['tags','商品标签']];
export const countChoices=f=>groups.reduce((n,[k])=>n+f[k].length,0);
export function facetMatch(r,f,skip='',all=false){
  for(const [k] of groups){
    if(k===skip||!f[k].length)continue;
    if(all?!f[k].every(t=>r[k].includes(t)):!f[k].some(t=>r[k].includes(t)))return false;
  }
  return true;
}

