// Big Sight's own floor-map IDs differ from the site's internal list order.
// x,y = centre of each official number/letter on the 2,000 x 1,200 source.
// ax,ay = suggested label centres, in the same coordinate system.
// The images are diagrams and their axes are NOT geographic east/north.
const root='https://www.bigsight.jp/visitor/floormap/';
export const floorPlans=Object.fromEntries([
  ['1f','1F',[660,759,720,436]],
  ['2-3f','2F · 3F',[370,254,1280,668]],
  ['4f','4F',[1030,145,800,415]],
  ['8f','8F',[898,0,484,219]]
].map(([id,title,view])=>[id,{title,view,width:2000,height:1200,image:'./dine-'+id+'.png',url:root+id+'.html'}]));
export const foodPoints=[
  ['1f','5',872,954,844,1050],  // Mermaid
  ['1f','8',855,929,828,826],  // Daikichi
  ['1f','7',880,929,960,856],  // Starbucks
  ['1f','9',829,929,738,900],  // Matsumotoro
  ['1f','3',1192,987,1269,1040],  // Eat iT!
  ['2-3f','2',1208,754,1308,828],  // Tully's
  ['2-3f','4',954,631,834,709],  // Pronto
  ['2-3f','A',1141,766,1063,844],  // 7-11
  ['2-3f','B',975,600,982,516],  // Lawson entrance
  ['8f','1',1055,124,992,180],  // Al Porto
  ['2-3f','10',776,501,883,420],  // Tokyo Bay
  ['2-3f','11',686,497,580,572],  // Royal Cafeteria
  ['2-3f','12',678,446,719,348],  // Gen-chan
  ['2-3f','13',588,442,468,477],  // Curry C&C
  ['2-3f','14',512,348,532,290],  // Le Parc
  ['2-3f','C',761,533,686,638],  // FamilyMart
  ['2-3f','15',1214,660,1224,566],  // Café terrace
  ['2-3f','D',1486,585,1548,674],  // Lawson South
  ['2-3f','16',1486,469,1430,390],  // South Bento
  ['4f','17',1486,398,1575,473]  // Food Square
].map(([plan,code,x,y,ax,ay],index)=>({index,plan,code,x,y,ax,ay,xPct:x/20,yPct:y/12}));
