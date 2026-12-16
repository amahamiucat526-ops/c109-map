import {aliases} from './search-aliases.js';

// A descriptor has one label and multiple input/tag spellings. Title matches
// are narrower than tag matches, particularly for age, fashion and short names.
const groups=[
 ['NTR 牛头人 牛頭人 绿帽 綠帽 寝取られ 寝とられ 寝取り 寝取 ネトラレ ねとられ netorare',/(?<![a-z])ntr(?![a-z])|寝[取と]られ|ネトラレ|ねとられ/i],
 ['纯爱 純愛 甜宠 甜寵 ピュアラブ',/純愛|纯爱|ピュアラブ/],
 ['青梅竹马 青梅竹馬 幼驯染 幼馴染 幼なじみ 幼馴染み 幼な馴染 发小',/幼馴染|幼なじみ|幼な馴染|青梅竹[马馬]/],
 ['恋爱喜剧 戀愛喜劇 恋爱搞笑 ラブコメ romcom',/ラブコメ|恋爱喜剧/],
 ['恋爱 戀愛 恋愛 初恋 爱情 ラブラブ romance',/恋愛|恋爱|ラブラブ|初恋/],
 ['暗恋 單戀 暗戀 单恋 片思い 片想い',/片思い|片想い|暗恋/],
 ['百合 百合向 百合本 ガールズラブ yuri',/百合(?:漫画|本|向|短編|合同|アンソロ)|ガールズラブ/],
 ['日常 日常系 日常生活 ほのぼの まったり 生活向',/日常|ほのぼの|日々の暮らし/],
 ['治愈 治癒 癒し 療癒 疗愈 癒やし',/癒[しやす]|治愈|治癒/],
 ['搞笑 喜剧 喜劇 ギャグ コメディ 沙雕 欢乐向',/ギャグ|コメディ|搞笑|喜剧/],
 ['悬疑 懸疑 推理 悬疑推理 侦探 探偵 ミステリー ミステリ サスペンス',/ミステリ|推理|探偵|サスペンス|悬疑/],
 ['恐怖 怪谈 怪談 恐怖怪谈 ホラー 惊悚 怪異 灵异',/怪談|怪異|ホラー|恐怖/],
 ['异世界 異世界 异界 異界 穿越',/異世界|异世界|異界/],
 ['奇幻 幻想世界 ファンタジー fantasy 魔幻',/ファンタジー|奇幻|幻想世界/],
 ['科幻 サイエンスフィクション SF sci-fi',/科幻|サイエンスフィクション|\bSF\b/],
 ['冒险 冒險 冒険 アドベンチャー',/冒険|冒险/],
 ['战斗 戰鬥 戦闘 バトル',/バトル|戦闘|战斗/],
 ['校园 校園 校园生活 学校 学园 学園 スクール 学園もの 放課後',/学園|学校|放課後|校园|校園/],
 ['职场 職場 オフィス 会社員 社会人 上班族 社畜 OL',/オフィス|会社員|職場|职场|社畜/],
 ['美食 料理 グルメ 食谱 食譜 レシピ 拉面 ラーメン',/美食|レシピ|グルメ|ラーメン|食べ歩き|料理/],
 ['旅行 旅游 旅遊 游记 旅拍 旅行記 紀行 旅遊記',/旅行|紀行|旅の|旅日記|游记/],
 ['铁路 鐵路 鉄道 电车 電車 火车 新幹線 新干线',/鉄道|電車|新幹線|铁路|铁道/],
 ['机甲 機甲 机器人 機器人 メカ ロボット 机械人 机战',/ロボット|机甲|モビルスーツ|メカニック/],
 ['白发 白毛 白髮 白髪 白色头发 白色頭髮 白头发 白頭髮 ホワイトヘア white_hair white-haired',/白髪|白发|白髮/],
 ['银发 银毛 銀毛 銀髮 銀髪 银色头发 silver_hair',/銀髪|银发|銀髮/],
 ['黑发 黑毛 黒髪 黑髮 黑髪 黑色头发 black_hair',/黒髪|黑发|黑髮/],
 ['金发 金毛 黄毛 金髮 金髪 黃毛 金色头发 blonde blond_hair',/金髪|金发|金髮/],
 ['粉发 粉毛 粉髮 粉色头发 ピンク髪 桃髪 桜色の髪 pink_hair',/ピンク髪|桃髪|粉发/],
 ['蓝发 蓝毛 藍髮 藍毛 青髪 青い髪 水色髪 blue_hair',/青髪|水色髪|蓝发/],
 ['红发 红毛 紅毛 紅髮 赤髪 red_hair',/赤髪|红发/],
 ['紫发 紫毛 紫髮 紫髪 purple_hair',/紫髪|紫发/],
 ['绿发 绿毛 綠毛 緑髪 綠髮 green_hair',/緑髪|绿发/],
 ['棕发 棕毛 茶色头发 茶髪 茶发 栗发 茶髮 brown_hair',/茶髪|棕发/],
 ['长发 長髮 長髪 长头发 长直发 ロングヘア ロングヘアー long_hair',/長髪|长发|ロングヘア/],
 ['短发 短髮 短髪 短头发 ショートヘア ショートカット short_hair',/短髪|短发|ショートヘア/],
 ['双马尾 雙馬尾 ツインテール twintails 双辫子',/ツインテール|双马尾/],
 ['马尾 馬尾 单马尾 高马尾 ポニーテール ポニテ ponytail',/ポニーテール|(?<!双)马尾/],
 ['麻花辫 三つ編み 三つ編 麻花辮 辫子',/三つ編み|麻花辫/],
 ['红瞳 红眼 紅瞳 赤瞳 赤目 紅眼 赤眼 赤い目 赤い瞳 紅い瞳 红色眼睛 red_eyes',/赤い瞳|紅い瞳|红瞳/],
 ['蓝瞳 蓝眼 藍眼 蓝色眼睛 蓝眼睛 碧眼 青い目 青い瞳 青眼 藍瞳 blue_eyes',/碧眼|青い瞳|蓝瞳/],
 ['金瞳 金眼 金色眼睛 金の瞳 金目 黄色い瞳',/金の瞳|金瞳/],
 ['异瞳 異瞳 异色瞳 異色瞳 オッドアイ heterochromia',/オッドアイ|异色瞳/],
 ['眼镜 眼鏡 眼镜娘 眼鏡娘 眼鏡っ娘 メガネ めがね glasses',/眼鏡|メガネ|眼镜/],
 ['猫耳 貓耳 猫娘 貓娘 ネコミミ ねこみみ 猫耳娘 猫ミミ cat_ears',/猫耳|ネコミミ|ねこみみ|猫ミミ/],
 ['狐耳 狐狸耳朵 キツネ耳 狐娘 きつねみみ fox_ears',/狐耳|キツネ耳|きつねみみ/],
 ['兔耳 兔子耳朵 うさ耳 ウサ耳 兎耳 うさみみ ウサミミ',/うさ耳|ウサ耳|兎耳|うさみみ|ウサミミ/],
 ['兽耳 獸耳 獣耳 ケモミミ けもみみ 兽娘 兽耳娘',/獣耳|ケモミミ|けもみみ|兽耳/],
 ['女仆 女僕 女仆装 メイド メイド服 メイドさん めいど maid',/(?<!マー|ハンド)メイド(?!イン)|女仆/],
 ['巫女 巫女服 みこ miko',/巫女/],
 ['和服 和装 和風 和风 着物 浴衣 振袖 kimono',/和服|浴衣|着物|振袖|和装/],
 ['制服 校服 学生服 水手服 セーラー服 セーラー 制服姿 制服女子',/制服|セーラー服|校服/],
 ['哥特 哥德 ゴシック ゴスロリ gothic',/ゴシック|ゴスロリ|哥特/],
 ['洛丽塔 洛麗塔 ロリータファッション ロリィタ lolita_fashion ロリィタファッション',/ロリィタ|ロリータファッション/],
 ['萝莉 蘿莉 ロリ ろり loli 幼女',null],
 ['Q版 q萌 ちびキャラ ミニキャラ デフォルメ chibi SDキャラ',/ちびキャラ|ミニキャラ|デフォルメ|Q版/],
 ['傲娇 傲嬌 ツンデレ tsundere',/ツンデレ|傲娇/],
 ['病娇 病嬌 ヤンデレ yandere',/ヤンデレ|病娇/],
 ['御姐 姐姐系 お姉さん おねえさん 大姐姐',/お姉さん|御姐/],
 ['天使 エンジェル angel',/天使/],
 ['精灵 精靈 エルフ 妖精 elf',/エルフ|妖精|精灵/],
 ['魔女 魔法使い witch',/魔女/],
 ['魔法少女 魔法女孩 魔法美少女',/魔法少女/],
 ['偶像 アイドル idol',/アイドル(?!マスター)|偶像/],
 ['乐队 樂隊 バンド 女子乐队 ガールズバンド',/ガールズバンド|乐队/],
 ['画集 畫集 画册 插画集 插画本 插畫集 イラスト本 イラスト集 artbook',/イラスト(?:本|集)|画集|插画本/],
 ['漫画 漫畫 マンガ まんが 漫画本 manga',/漫画|まんが|マンガ/],
 ['小说 小說 小説 ノベル 轻小说',/小説|小说|ノベル/],
 ['四格 四格漫画 4格漫画 4コマ 4コマ漫画 四コマ',/4コマ|四コマ|四格/],
 ['合集 总集篇 总集编 總集篇 総集編 アンソロジー 合同志 合同本 合本 合刊',/総集編|合同誌|合同本|アンソロジー|合集|总集/],
 ['原创 原創 オリジナル 創作 一次創作 original',/オリジナル|一次創作|原创/]
];
const fold=s=>String(s||'').normalize('NFKC').trim().toLowerCase();
const dictionary=new Map();
for(const [group] of groups)for(const word of group.split(' '))dictionary.set(fold(word.replaceAll('_',' ')),group.split(' ')[0]);
export const bookTerms=new Set(dictionary.values());
export function traitsFor(title,tags=[]){
  const flags=new Set(tags.map(t=>dictionary.get(fold(t))).filter(Boolean));
  const text=String(title||'').normalize('NFKC');
  for(const [group,pat] of groups)if(pat?.test(text))flags.add(group.split(' ')[0]);
  if(/(?:非|反|逆|脱|no\s*)NTR|(?:NTR|寝取られ)(?:ではな|じゃな|な[いし]|無し|要素なし)/i.test(text))flags.delete('NTR');
  if(flags.has('四格'))flags.add('漫画');
  if(flags.has('恋爱喜剧')||flags.has('纯爱'))flags.add('恋爱');
  if(['狐耳','猫耳','兔耳'].some(k=>flags.has(k)))flags.add('兽耳');
  return [...flags];
}


// Longest form wins (双马尾 is not two independent attributes). Unknown
// words are retained so that an IP or a title can narrow the same search.
const terms=[...dictionary.keys(),'黑长直','黑長直'].sort((a,b)=>b.length-a.length);
const matcher=new RegExp(terms.map(t=>/^[a-z]/.test(t)?'(?<![a-z])'+t+'(?![a-z])':t).join('|'),'gu');
const fillers=/求推荐|求推|找点|推荐点|什么|哪些|类似于|请问|一点|几部|来点|来几本|哪种|女孩子|女孩|少女|妹子|那类|符合|可以|帮忙|求|点|有没有|有沒有|帮我|幫我|给我|能不能|想找|想看|想要|找一下|找找|搜一下|搜索|检索|推荐|推薦|一些|几本|有關|有关|关于|那种|带有|这种|类似|一部|一本|还有|以及|加上|并且|带点|比较|类型|风格|主题|相关|剧情向|剧情|题材|角色|属性|一个|本子|同人志|作品|同人本|[我请要有带的看找搜是和跟加且偏类本向系吗呢吧啊呀了がのなと]/gu;
const negative=/(?:不要|不含|不想看|去掉|排除|不带|不看|拒绝|除外|なし|無し|[-−])\s*$/u;
// Keep multi-word IP aliases such as 学园偶像大师 intact even though they
// contain other descriptors. Only mask names which collide with the dictionary.
const franchises=[...new Set(aliases.flat().map(fold))].filter(t=>{
  matcher.lastIndex=0;
  return matcher.test(t);
}).sort((a,b)=>b.length-a.length);
matcher.lastIndex=0;
export function parseTraits(query){
  let text=fold(query).slice(0,120);
  if(!text||/^(@|https?:\/\/)/i.test(text))return null;
  const include=new Set(),exclude=new Set(),rest=[];
  for(const ip of franchises)if(text.includes(ip)){
    rest.push(ip);
    text=text.replaceAll(ip,' ');
  }
  const thisEvent=/c109|本届|本次|这次|新刊|本屆|新书|场贩/.test(text);
  text=text.replace(/c109|本届|本次|这次|新刊|本屆|新书|场贩/g,' ');
  let last=0;
  const clean=part=>{
    for(let piece of part.split(/[\s,，、+。!！?？：:·/「」【】#]+/u)){
      piece=piece.replace(/^(?:我想看看|想看看|我想找|想找|想看|请帮我找|帮我找|找一下|推荐一下|有没有|给我推荐|我想看|我想要)/u,'').replace(/(?:里面|里的|中的|相关的|的|里)$/u,'');
      if(piece.replace(fillers,''))rest.push(piece);
    }
  };
  for(const m of text.matchAll(matcher)){
    const word=m[0],before=text.slice(last,m.index);
    if(word==='ロリ'&&/^(?:ィタ|ータ|ポップ|コン)/.test(text.slice(m.index+word.length)))continue;
    const target=negative.test(before)?exclude:include;
    clean(before.replace(negative,''));
    if(word==='黑长直'||word==='黑長直'){target.add('黑发');target.add('长发')}
    else target.add(dictionary.get(word));
    last=m.index+word.length;
  }
  if(!include.size)return null;
  clean(text.slice(last));
  return {include:[...include],exclude:[...exclude],rest:[...new Set(rest)],thisEvent};
}
