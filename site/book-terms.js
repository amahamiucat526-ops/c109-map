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
 ['白发 白毛 白髮 白髪 白色头发 白头发 ホワイトヘア white_hair white-haired',/白[髪发髮]/],
 ['银发 银毛 銀毛 銀髮 銀髪 シルバーヘア silver_hair silver-haired',/[銀银][髪发髮]/],
 ['黑发 黑毛 黒髪 黑髮 黑髪 black_hair black-haired',/[黑黒][髪发髮]/],
 ['金发 黄发 黄毛 金毛 金髮 金髪 黃毛 黃髮 黄髪 黄色い髪 金色の髪 ブロンド ブロンドヘア blonde blond blonde_hair blond_hair yellow_hair golden_hair',/[金黄黃][髪发髮]|黄色い髪|金色の髪|ブロンドヘア/],
 ['粉发 粉毛 粉髮 ピンク髪 桃髪 桜色の髪 pink_hair',/ピンク髪|桃髪|粉发/],
 ['蓝发 蓝毛 藍髮 藍毛 青髪 青い髪 水色髪 水色の髪 blue_hair',/青髪|水色髪|蓝发/],
 ['红发 红毛 紅毛 紅髮 赤髪 赤い髪 red_hair redhead',/赤髪|红发/],
 ['紫发 紫毛 紫髮 紫髪 purple_hair',/紫髪|紫发/],
 ['绿发 绿毛 綠毛 緑髪 綠髮 黄緑髪 green_hair',/緑髪|绿发/],
 ['棕发 棕毛 茶髪 茶发 栗发 茶髮 栗毛 栗色の髪 栗色髪 ブラウンヘア brunette brown_hair',/茶髪|栗色の髪|棕发/],
 ['橙发 橘发 橘毛 橙毛 橙髪 橙色の髪 橙色髪 オレンジ髪 オレンジ色の髪 orange_hair',/オレンジ髪|オレンジ色の髪|[橙橘]发/],
 ['灰发 灰毛 灰髪 グレー髪 灰色髪 灰色の髪 グレーの髪 gray_hair grey_hair',/灰色の?髪|グレー髪|灰发/],
 ['长发 長髮 長髪 长头发 长直发 长长的头发 及腰长发 披肩长发 超长发 ロングヘア ロングヘアー 超ロングヘア 超ロングヘアー long_hair',/長髪|长发|ロングヘア/],
 ['短发 短髮 短髪 短头发 齐耳短发 ショートヘア ショートヘアー ショートカット short_hair',/短髪|短发|ショートヘア/],
 ['双马尾 雙馬尾 ツインテール ツインテ ツインテ―ル twintail twintails twin_tails 双辫子 双马尾辫',/ツインテール|双马尾/],
 ['马尾 馬尾 单马尾 單馬尾 高马尾 低马尾 马尾辫 ポニーテール ポニテ ponytail',/ポニーテール|(?<!双)马尾/],
 ['麻花辫 三つ編み 三つ編 麻花辮 编发 辫子 braid braids',/三つ編み|麻花辫/],
 ['丸子头 丸子頭 包子头 双丸子头 お団子頭 お団子ヘア お団子ヘアー 双団子 hair_bun',/お団子(?:頭|ヘア)|丸子头/],
 ['侧马尾 側馬尾 侧单马尾 侧边马尾 サイドテール side_ponytail'],
 ['半双马尾 半雙馬尾 半扎双马尾 ハーフツイン ハーフツインテール ツーサイドアップ 双侧束发 双侧马尾 two_side_up'],
 ['双辫 雙辮 双麻花辫 おさげ 三つ編みツインテール'],
 ['波波头 波波頭 波波短发 bob头 bob_cut ボブ ボブカット'],
 ['呆毛 アホ毛 あほ毛 ahoge'],
 ['狼尾 狼尾头 ウルフカット'],
 ['红瞳 红眼 紅瞳 赤瞳 赤目 紅眼 赤眼 赤い目 赤い瞳 紅い瞳 red_eyes',/赤い瞳|紅い瞳|红瞳/],
 ['蓝瞳 蓝眼 藍眼 碧眼 青い目 青い瞳 青眼 藍瞳 blue_eyes',/碧眼|青い瞳|蓝瞳/],
 ['金瞳 金眼 金色眼睛 金の瞳 金目 黄色い瞳 黃瞳 黄瞳 黄眼 金色の瞳 黄目 黄色目 golden_eyes yellow_eyes',/金の瞳|金色の瞳|黄色い瞳|金瞳/],
 ['绿瞳 绿眼 綠眼 翠眼 翠瞳 翠目 緑目 緑眼 緑の瞳 green_eyes',/翠眼|緑の瞳|绿瞳/],
 ['紫瞳 紫眼 紫目 紫の瞳 violet_eyes purple_eyes',/紫の瞳|紫瞳/],
 ['黑瞳 黑眼 黒目 黒眼 黒い瞳 black_eyes',/黒い瞳|黑瞳/],
 ['棕瞳 棕眼 茶目 茶色の瞳 brown_eyes',/茶色の瞳|棕瞳/],
 ['粉瞳 粉眼 桃目 ピンク目 ピンクの瞳 pink_eyes',/ピンクの瞳|粉瞳/],
 ['异瞳 異瞳 异色瞳 異色瞳 异色双瞳 鸳鸯眼 一双异瞳 オッドアイ heterochromia',/オッドアイ|异色瞳/],
 ['眼罩 眼带 眼帯 眼帶 eyepatch'],
 ['泪痣 淚痣 泣きぼくろ 泣きボクロ 泣き黒子'],
 ['死鱼眼 死魚眼 ジト目 半眯眼'],
 ['遮一眼 单眼遮挡 片目隠れ'],
 ['虎牙 小虎牙 八重歯'],
 ['眼镜 眼鏡 眼镜娘 眼鏡娘 戴眼镜 戴眼鏡 戴着眼镜 戴著眼鏡 黑框眼镜 圆框眼镜 眼镜妹 眼鏡っ娘 メガネ めがね glasses',/眼鏡|メガネ|眼镜/],
 ['猫耳 貓耳 猫耳朵 貓耳朵 猫咪耳朵 猫猫耳 猫娘 貓娘 ネコミミ ねこみみ 猫耳娘 猫ミミ cat_ears',/猫耳|ネコミミ|ねこみみ|猫ミミ/],
 ['狐耳 狐耳朵 狐狸耳 狐狸耳朵 キツネ耳 狐娘 きつねみみ fox_ears',/狐耳|キツネ耳|きつねみみ/],
 ['兔耳 兔耳朵 兔子耳 兔子耳朵 うさ耳 ウサ耳 兎耳 うさみみ ウサミミ',/うさ耳|ウサ耳|兎耳|うさみみ|ウサミミ/],
 ['兽耳 獸耳 獣耳 ケモ耳 ケモミミ けもみみ 兽娘 兽耳娘',/獣耳|ケモミミ|けもみみ|兽耳/],
 ['狼耳 狼耳朵 狼娘 オオカミ耳 狼っ娘 wolf_ears'],
 ['犬耳 狗耳 狗耳朵 犬娘 狗狗耳 イヌ耳 いぬみみ dog_ears'],
 ['精灵耳 精靈耳 尖耳 尖耳朵 エルフ耳 elf_ears'],
 ['角娘 头上有角 长角 角っ娘 角っ子 horns'],
 ['尾巴 兽尾 しっぽ 尻尾'],
 ['蝴蝶结 蝴蝶結 缎带 丝带 リボン ribbon'],
 ['耳机 耳機 头戴耳机 ヘッドホン ヘッドフォン headphones'],
 ['发箍 髮箍 发带 カチューシャ ヘアバンド'],
 ['手套 长手套 手袋 長手袋 gloves'],
 ['围巾 圍巾 マフラー scarf'],
 ['帽子 草帽 麦わら帽子 魔女帽子'],
 ['荷叶边 荷葉邊 フリル frills'],
 ['礼服 禮服 洋装 晚礼服 ドレス パーティードレス'],
 ['婚纱 婚紗 新娘 花嫁 ウェディングドレス ウエディングドレス wedding_dress',/ウェディングドレス|ウエディングドレス|婚纱/],
 ['旗袍 汉式旗袍 チャイナドレス チャイナ服 チャイナ娘 qipao cheongsam',/チャイナドレス|チャイナ服|旗袍/],
 ['军装 軍裝 军服 軍服 军制服 military_uniform',/軍服|军装/],
 ['连衣裙 連衣裙 ワンピース服 サマードレス セーラーワンピース セーラーワンピ'],
 ['围裙 圍裙 エプロン エプロンドレス apron'],
 ['卫衣 衛衣 帽衫 连帽衫 连帽卫衣 パーカー フーディー hoodie'],
 ['毛衣 针织衫 セーター カーディガン sweater'],
 ['牛仔裤 牛仔褲 ジーンズ デニムパンツ jeans'],
 ['地雷系 地雷女 地雷系ファッション'],
 ['拟人化 擬人化 拟人 鉄道擬人化 駅擬人化 市町村擬人化 艦船擬人化 動物擬人化',/擬人化|拟人化/],
 ['机娘 機娘 メカ娘 メカ少女 ロボ娘 机械娘'],
 ['仿生人 人造人 アンドロイド android'],
 ['恶魔 惡魔 恶魔娘 悪魔 小悪魔 デビル demon'],
 ['吸血鬼 吸血姬 吸血姫 ヴァンパイア vampire',/吸血鬼|ヴァンパイア/],
 ['人鱼 人魚 美人鱼 美人魚 マーメイド mermaid'],
 ['龙娘 龍娘 竜娘 ドラゴン娘 ドラゴンガール'],
 ['风景 風景 风景画 风光 背景画 風景画 風景イラスト 背景 背景美術 アニメ背景 landscape scenery',/風景画|风景画|背景美術/],
 ['手绘 手繪 手绘画 アナログ アナログイラスト 手描き'],
 ['水彩 水彩画 透明水彩 水彩絵の具 透明水彩画 watercolor',/水彩画|透明水彩/],
 ['彩铅 彩鉛 彩色铅笔 色鉛筆 色鉛筆画'],
 ['像素画 像素风 像素 像素風 點陣圖 ドット絵 pixel_art',/ドット絵|像素画/],
 ['黑白 黑白画 黑白插画 黑白风 モノクロ 白黒 monochrome'],
 ['星空 星空背景 夜空 星夜 星景'],
 ['黄昏 黃昏 夕阳 日落 晚霞 夕暮れ 夕焼け 夕日 sunset'],
 ['樱花 櫻花 桜の花 さくらの花 cherry_blossoms'],
 ['海边 海邊 海景 海岸 海滩 海辺 浜辺 砂浜 beach'],
 ['下雪 雪景 飘雪 雪降り 雪景色'],
 ['圣诞 圣诞节 聖誕 クリスマス クリスマスイラスト christmas',/クリスマス|圣诞/],
 ['万圣节 万圣 萬聖節 ハロウィン ハロウィーン halloween',/ハロウィン|ハロウィーン|万圣节/],
 ['新年 过年 贺年 正月 お正月 年賀状 お年賀',/お正月|年賀状|新年/],
 ['红叶 紅葉 枫叶 楓葉 红枫'],
 ['女仆 女僕 女仆装 女僕裝 女佣 メイド メイド服 メイドさん めいど maid',/(?<!マー|ハンド)メイド(?!イン)|女仆/],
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
 ['画集 畫集 画册 插画册 插画集 插画本 插畫集 イラスト本 イラスト集 artbook',/イラスト(?:本|集)|画集|插画本/],
 ['漫画 漫畫 マンガ まんが 漫画本 漫画书 manga',/漫画|まんが|マンガ/],
 ['小说 小說 小説 ノベル 轻小说',/小説|小说|ノベル/],
 ['四格 四格漫画 4格漫画 4コマ 4コマ漫画 四コマ',/4コマ|四コマ|四格/],
 ['合集 总集篇 总集编 總集篇 総集編 アンソロジー 合同志 合同本 合本 合刊',/総集編|合同誌|合同本|アンソロジー|合集|总集/],
 ['原创 原創 オリジナル 創作 一次創作 original',/オリジナル|一次創作|原创/]
];
const fold=s=>String(s||'').normalize('NFKC').trim().toLowerCase().replaceAll('_',' ');
const dictionary=new Map();
for(const [group] of groups){
  const words=group.split(' ');
  for(const word of words)dictionary.set(fold(word),words[0]);
}
export const bookTerms=new Set(dictionary.values());
// Distinguish a standalone tag from a word inside a name (e.g. 海 in 海贼王).
const taggedOnly=new Map(Object.entries({
  '桜':'樱花','雪':'下雪','海':'海边','角':'角娘','ロボ':'机甲','獣娘':'兽耳',
  'エッセイ漫画':'漫画',
  'オリジナル漫画':'原创 漫画','創作漫画':'原创 漫画','レポ漫画':'漫画','旅行記漫画':'旅行 漫画',
  '創作百合':'原创 百合','鉄道擬人化':'铁路 拟人化','駅擬人化':'铁路 拟人化',
  '黒髪エルフ':'黑发 精灵','長髪男子':'长发','黒髪女子':'黑发',
  'ピンクツインテール':'粉发 双马尾','三つ編みツインテール':'双辫 麻花辫 双马尾',
  'ジャージメイド':'女仆','和風メイド':'女仆 和服','和服女子':'和服','着物男子':'和服',
  '実在学校制服':'制服','#猫耳':'猫耳','ウェディングドレス':'婚纱 礼服',
  'ウエディングドレス':'婚纱 礼服','メカ娘':'机甲 机娘','メカ少女':'机甲 机娘'
}));
const taggedStyle=/(ピンク髪|水色髪|黄緑髪|[黒金銀白茶赤青緑紫]髪)(ロング|ショート|ボブ|ツインテール|ポニーテール|碧眼|赤目|翠眼|紫目|黒眼|金眼)/gu;
const compoundTag=new RegExp('^'+taggedStyle.source+'$','u');
function addTag(flags,raw){
  const tag=fold(raw);
  const combined=taggedOnly.get(tag);
  if(combined){for(const name of combined.split(' '))flags.add(name);return}
  const tags=compoundTag.exec(tag);
  for(const part of tags?tags.slice(1):[tag]){
    const name=part==='ロング'?'长发':part==='ショート'?'短发':dictionary.get(part);
    if(name)flags.add(name);
  }
}

// Recognize a color only next to a hair or eye description. Keep unrelated
// colors, IPs, artist names and book titles out of the attribute index.
const colors={
  金:'金 金黄 金黃 黄 黃 淡黄 淡黃 浅黄 淺黃 淡金 浅金 淺金 亮金',
  白:'白 纯白 純白 雪白',银:'银 銀 银白 銀白',黑:'黑 黒 乌黑 烏黑 纯黑 純黑',
  粉:'粉 粉红 粉紅 浅粉 淺粉 淡粉 樱粉 櫻粉 桃粉',蓝:'蓝 藍 水蓝 水藍 淡蓝 淡藍 浅蓝 淺藍 深蓝 深藍 天蓝 天藍 靛蓝 靛藍',
  红:'红 紅 赤 深红 深紅 绯红 緋紅 酒红 酒紅',紫:'紫 淡紫 浅紫 淺紫 深紫 蓝紫 藍紫',
  绿:'绿 綠 緑 浅绿 淺綠 深绿 深綠 翠绿 翠綠 墨绿 墨綠',
  棕:'棕 栗 褐 茶 棕褐 浅棕 淺棕 深棕 咖啡',橙:'橙 橘 橘黄 橘黃',灰:'灰 灰白 银灰 銀灰'
};
const shades=new Map(Object.entries(colors).flatMap(([key,values])=>values.split(' ').map(v=>[v,key])));
const color='('+[...shades.keys()].sort((a,b)=>b.length-a.length).join('|')+')';
const eyeWord='(?:眼睛|眼瞳|双眼|雙眼|瞳孔|瞳色|眸子|眸|眼(?![镜鏡罩带帶])|瞳)';
const hairWord='(?:頭[髮發]|头[发髮]|[髮髪发發]|毛(?!衣))';
const styleWord='(?:[长長短](?:直)?'+hairWord+'|[长長]直|[双雙][马馬]尾|[马馬]尾|麻花辫|波波头|丸子头)';
const shadeFirst=new RegExp(color+'色?的?\\s*('+styleWord+'|'+hairWord+'|'+eyeWord+')','gu');
const shadeLast=new RegExp('(头发|頭髮|发色|髮色|眼睛|瞳孔|瞳色|眼珠|双眼|雙眼)\\s*(?:是|为|為|呈)?\\s*'+color+'色(?:的)?(?!的?\\s*(?:'+styleWord+'|'+hairWord+'|'+eyeWord+'))','gu');
const eyeRE=new RegExp('^'+eyeWord+'$','u');
function appearance(text){
  return text.replace(/([髪髮])ロング(?!ヘア)/gu,'$1长发')
    .replace(/([髪髮])ショート(?!ヘア|カット)/gu,'$1短发')
    .replace(shadeLast,(all,where,c)=>shades.get(c)+(/发|髮/.test(where)?'发':'瞳'))
    .replace(shadeFirst,(all,c,where)=>{
      const base=shades.get(c);
      if(eyeRE.test(where))return bookTerms.has(base+'瞳')?base+'瞳':all;
      const style=/^[长長]/.test(where)?'长发':where.startsWith('短')?'短发':
        /尾|辫|头$/.test(where)?where:'';
      return base+'发'+style;
    });
}

export function traitsFor(title,tags=[]){
  const flags=new Set();
  for(const tag of tags)addTag(flags,tag);
  const text=String(title||'').normalize('NFKC');
  for(const [group,pat] of groups)if(pat?.test(text))flags.add(group.split(' ')[0]);
  for(const token of text.match(taggedStyle)||[])addTag(flags,token);
  if(/(?:非|反|逆|脱|no\s*)NTR|(?:NTR|寝取られ)(?:ではな|じゃな|な[いし]|無し|要素なし)/i.test(text))flags.delete('NTR');
  if(flags.has('四格'))flags.add('漫画');
  if(flags.has('恋爱喜剧')||flags.has('纯爱'))flags.add('恋爱');
  if(['狐耳','猫耳','兔耳','犬耳','狼耳'].some(k=>flags.has(k)))flags.add('兽耳');
  return [...flags];
}


// Longest form wins (双马尾 is not two independent attributes). Unknown
// words are retained so that an IP or a title can narrow the same search.
const terms=[...dictionary.keys()].sort((a,b)=>b.length-a.length);
const matcher=new RegExp(terms.map(t=>/^[a-z]/.test(t)?'(?<![a-z])'+t+'(?![a-z])':t).join('|'),'gu');
const fillers=/有没有那种|有沒有那種|的那种|我喜欢|画的是|这种的|女生|姑娘|女主角|女主|人物|小姐姐|妹纸|长着|留着|扎着|梳着|戴着|穿着|穿了|戴了|留着一头|扎了个|扎了|扎个|扎|梳|身穿|身着|一头|一双|那种|那種|一副|有着|主角是|求推荐|求推|找点|推荐点|什么|哪些|类似于|请问|一点|几部|来点|来几本|哪种|女孩子|女孩|少女|妹子|那类|符合|可以|帮忙|求|点|有没有|有沒有|帮我|幫我|给我|能不能|想找|想看|想要|找一下|找找|搜一下|搜索|检索|推荐|推薦|一些|几本|有關|有关|关于|带有|这种|类似|一部|一本|还有|以及|加上|并且|带点|比较|类型|风格|主题|相关|剧情向|剧情|题材|角色|造型|属性|一个|本子|同人志|作品|同人本|[我请要有带的看找搜是和跟加且偏类本向系吗呢吧啊呀了がのなと]/gu;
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
  text=appearance(text);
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
    if(word.endsWith('毛')&&text[m.index+word.length]==='衣')continue;
    const target=negative.test(before)?exclude:include;
    clean(before.replace(negative,''));
    target.add(dictionary.get(word));
    last=m.index+word.length;
  }
  if(!include.size)return null;
  clean(text.slice(last));
  return {include:[...include],exclude:[...exclude],rest:[...new Set(rest)],thisEvent};
}
