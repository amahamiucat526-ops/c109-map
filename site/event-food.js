// C109CtlgNotes p.32 lists areas and examples, not numbered concessions.
// C1–C5 are our own map keys. Do not treat a model viewpoint as a till.
import {model} from './location.js';
import {dining} from './dining.js';

const notes='https://www.comiket.co.jp/info-a/C109/C109CtlgNotes.pdf#page=32';
const pamphlet='https://www.comiket.co.jp/info-a/C109/C109kigyou/C109_Kigyou_Booth_Pamphlet.pdf#page=';
export const catering=[
  ['东 1–3 馆装卸区','东馆餐摊','meals-east',1,'08:00','16:00','牛舌盖饭、牛舌串、炒面、咖啡、跨年荞麦面',[644,669],[382,245]],
  ['会议栋庭园','庭园餐摊','meals-main',1,'09:30','16:00','卤肉包、可丽饼、咖啡饮品',[940,903],[171,238]],
  ['西馆屋顶展示场','屋顶餐摊','meals-west',4,'08:00','16:00','北海道炸鸡、薯条、猪肉味噌汤、牛舌串、牛横膈膜串',[1147,689],[175,340]],
  ['西 4 馆装卸区','西 4 果汁','meals-west',4,'10:30','16:00','橘子汁、柑橘类水果',[1068,574],[248,389]],
  ['东馆室外临时停车场','东停车场餐摊','meals-east',1,'06:00','约 11:00','烤串、土耳其烤肉三明治、饮料',[276,818],[487,98]]
].map(([name,short,area,level,start,end,kind,view,pixels],i)=>({
  name,short,area,level,time:[start,end],kind,view,pixels,number:'C'+(i+1),type:'catering',
  centre:[view[0],view[1]-6],url:notes
}));

// South 3 and West 4, using the public side of each company's 3D counter.
// Times refer to the exhibition, not guaranteed stock or a giveaway schedule.
export const vendors=[
  ['911','サクラフルーツパレット','果干','日本国产果干、无添加糖果干',16,1105.76,508.08,1105.76,510.41],
  ['912','創作菓子工房 Sayabo','黄油酥饼','黄油酥饼、太妃糖',16,1107.32,508.08,1107.32,510.41],
  ['913','TEE HAUS MOZART','咖啡与蛋糕','红茶、咖啡、戚风蛋糕、苹果派及烘焙点心',17,1110.44,508.08,1110.44,510.41],
  ['2234','みつばちのーと','蜂蜜糖','日本天然蜂蜜、手工蜂蜜糖',29,1134.53,485.48,1131.33,485.48],
  ['2235','ハッピーハッピーメロンパン秘密基地','菠萝面包干','菠萝面包烘成的酥脆面包干',29,1134.53,488.45,1131.33,488.45],
  ['2915','chocolatier KAITO','巧克力','坚果果干巧克力、可可脆糖与巧克力蛋糕',36,1148.44,461.36,1150.72,461.36],
  ['2916','焼き菓子ASHLEY','烘焙点心','原创配方烘焙点心',37,1148.44,459.62,1150.72,459.62],
  ['1161','戦姫絶唱シンフォギア','联动拉面','战姬绝唱联动拉面，未确认是否现场烹制',19,975.37,606.5,978.91,606.5],
  ['2411','ホロライブプロダクション','可可糖赠品','出示已关注「ホロじゃん」官方 X 的画面可领可可糖，送完即止',0,1105.64,457.99,1105.64,452.17]
].map(([number,name,short,kind,page,x,z,u,v])=>{
  const west=number==='1161';
  const a=(u-1088)/72,b=(v-442)/77;
  const pixels=west?[285-.38*(u-960)-.25*(v-590),356+.24*(u-960)-.4*(v-590)]:
    [221+40*a+24*b,427-24*a+36*b];
  return {name,short,kind,area:west?'meals-west':'meals-south',hall:west?'西 4':'南 3',
    number,level:4,view:[x,z],centre:[u,v],pixels,time:['10:30','16:00'],type:page?'vendor':'gift',
    url:page?pamphlet+page:'https://aiming-inc.com/wp-content/uploads/holojong_20261201.pdf#page=6'};
});
export const eventFood=[...catering,...vendors].map((d,j)=>({...d,index:dining.length+j}));
export const foodColors={catering:'#ad4806',vendor:'#643cb7',gift:'#a72d70'};
export const eventPins=eventFood.map(d=>{
  const [x,z]=model(d.pixels);
  return {id:'shop:'+d.index,x,z,area:d.area,floor:String(d.level),number:d.number,short:d.short,
    type:d.type,closed:false,name:d.number+' · '+d.name,
    theme:(d.hall||'临时餐饮区')+' · '+d.level+'F · '+d.time.join('–')+' · '+d.kind};
});
export const eventStops=eventFood.map(d=>{
  const y=d.level===4?17:0;
  return [d.number+' · '+d.short,d.level+'F',...d.view,y+1.66,...d.centre,y+(d.hall?1.46:2)];
});
