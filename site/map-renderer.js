import {model,metersPerUnit,combinedWest} from './location.js';
import {drawShops} from './shop-layer.js';
import {waterfront} from './waterfront.js';
import { LAYOUTS } from './atlas.js';
const DEFAULT_AZIMUTH = 0.18;
const DEFAULT_ELEVATION = 0.73;
const FLOOR_ELEVATION = { B1: -7, 1: 1.5, 2: 9, 3: 14, 4: 21, 5: 27, 6: 34, 7: 40, 8: 46 };
const DEFAULT_COLORS = {
  east: '#6977e9', west: '#28a28f', south: '#db8b48', conference: '#7285ac',
  tft: '#8b75be', cosplay: '#da77a2', closed: '#a6b1c4',
};
const FONT = 'system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';

function clamp(value, min, max) {
  return Math.min(max, Math.max(value, min));
}

function mix(first, second, amount) {
  const a = Number.parseInt(first.slice(1), 16);
  const b = Number.parseInt(second.slice(1), 16);
  const channels = [16, 8, 0].map((shift) => {
    const start = (a >> shift) & 255;
    const end = (b >> shift) & 255;
    return Math.round(start * (1 - amount) + end * amount);
  });
  return `rgb(${channels.join(', ')})`;
}

function path(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  points.slice(1).forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.closePath();
}

function pointInPolygon(x, y, points) {
  let inside = false;
  for (let index = 0, previous = points.length - 1; index < points.length; previous = index++) {
    const [currentX, currentY] = points[index];
    const [previousX, previousY] = points[previous];
    const crosses = (currentY > y) !== (previousY > y);
    if (crosses && x < currentX + (previousX - currentX) * (y - currentY) / (previousY - currentY)) {
      inside = !inside;
    }
  }
  return inside;
}

function rectangle(x, z, width, depth) {
  const left = x - width / 2;
  const right = x + width / 2;
  const top = z - depth / 2;
  const bottom = z + depth / 2;
  return [[left, top], [right, top], [right, bottom], [left, bottom]];
}

function areaColor(area) {
  if (/^#[\da-f]{6}$/i.test(area.color ?? '')) return area.color;
  if (/^#[\da-f]{3}$/i.test(area.color ?? '')) {
    return `#${[...area.color.slice(1)].map((part) => part.repeat(2)).join('')}`;
  }
  return DEFAULT_COLORS[area.category] ?? DEFAULT_COLORS.conference;
}

function isHall(area) {
  return /^[EWS][1-8]$/.test(area.code);
}

function geometry(area) {
  const polygon = area.polygon?.length > 2
    ? area.polygon
    : rectangle(area.x, area.z, area.w, area.d);
  const base = Number.isFinite(area.level) ? area.level : FLOOR_ELEVATION[area.floor] ?? FLOOR_ELEVATION[1];
  const isRoof = area.id.includes('roof') || String(area.floor).toLowerCase() === 'roof';
  const height = Number.isFinite(area.height) ? area.height : isRoof ? 1.6 : isHall(area) ? 6.5 : 3.3;
  return { ...area, polygon, base, height, color: areaColor(area) };
}

function extent(models) {
  const points = models.flatMap(({ polygon }) => polygon);
  if (!points.length) return { minX: -70, minY: -50, maxX: 70, maxY: 50 };
  return {
    minX: Math.min(...points.map(([x]) => x)),
    maxX: Math.max(...points.map(([x]) => x)),
    minY: Math.min(...points.map(([, z]) => z)),
    maxY: Math.max(...points.map(([, z]) => z)),
  };
}

function capsule(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

function pointElevation(value, fallback) {
  return typeof value === 'number' ? value : FLOOR_ELEVATION[value] ?? fallback;
}

export function createVenueMap(canvas, { onSelect, onHover, onBearing } = {}) {
  const ctx = canvas.getContext('2d');
  let models = [], pins = [];
  let visible = [];
  let selectedId = null;
  let hoveredId = null;
  let mode = '3d';
  let floor = 'all';
  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let origin = [0, 0];
  let scale = 1;
  let magnification = 1;
  let azimuth = DEFAULT_AZIMUTH;
  let elevation = DEFAULT_ELEVATION,bearing=0;
  let offset = [0, 0];
  let hitAreas = [];
  let labelHits = [];
  let routes = [];
  let activeRoute = null;
  let showRoutes = false;
  let frame = null;
  let down = null;
  let pinch = null;
  const pointers = new Map();

  function transform(x, y, z) {
    if (mode === '2d'){
      const c=Math.cos(bearing),s=Math.sin(bearing);
      return [x*c-z*s,x*s+z*c,y];
    }
    const sine = Math.sin(azimuth);
    const cosine = Math.cos(azimuth);
    const across = x * cosine - z * sine;
    const away = x * sine + z * cosine;
    const screenY = away * Math.sin(elevation) - y * Math.cos(elevation);
    const depth = away * Math.cos(elevation) + y * Math.sin(elevation);
    return [across, screenY, depth];
  }

  function project(x, y, z) {
    const point = transform(x, y, z);
    return [
      (point[0] - origin[0]) * scale + width / 2 + offset[0],
      (point[1] - origin[1]) * scale + height / 2 + offset[1],
      point[2],
    ];
  }

  function projected(polygon, elevation) {
    return polygon.map(([x, z]) => project(x, elevation, z));
  }

  function bounds(points) {
    return {
      minX: Math.min(...points.map(([x]) => x)),
      minY: Math.min(...points.map(([, y]) => y)),
      maxX: Math.max(...points.map(([x]) => x)),
      maxY: Math.max(...points.map(([, y]) => y)),
    };
  }

  function layout() {
    const fitModels = visible.length || pins.length ? visible : models;
    const points = fitModels.flatMap(({ polygon, base, height: modelHeight }) =>
      polygon.flatMap(([x, z]) => [transform(x, base, z), transform(x, base + modelHeight, z)]));
    for(const p of pins)points.push(transform(p.x,FLOOR_ELEVATION[p.floor]+1,p.z));
    if (showRoutes) {
      for (const route of routes) {
        if (activeRoute && route.id !== activeRoute) continue;
        const routeHeight = route.level ?? FLOOR_ELEVATION[route.floor] ?? 1.4;
        points.push(...route.points.map(([x, z, level]) => transform(x, pointElevation(level, routeHeight), z)));
        points.push(...(route.markers ?? []).map(({ x, z, floor: markerFloor, level }) =>
          transform(x, pointElevation(level ?? markerFloor, routeHeight), z)));
      }
    }
    const box = bounds(points.length ? points : [[-95, -50], [95, 50]]);
    origin = [(box.minX + box.maxX) / 2, (box.minY + box.maxY) / 2];
    const inset = width < 560 ? 65 : 135;
    const fitted = Math.min(
      (width - inset) / Math.max(50, box.maxX - box.minX),
      (height - (width < 560 ? 52 : 105)) / Math.max(46, box.maxY - box.minY),
    );
    scale = Math.max(0.16, fitted) * magnification;
  }

  function strokePolyline(points) {
    ctx.beginPath();
    points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.stroke();
  }

  // Draw the main concourses beneath the buildings. These are connections, not walking directions.
  function concourses() {
    const ids = new Set(visible.map(a => a.id));
    const ramps = [
      ['e1','e3',[[288,220,1],[403,147,1],[426,128,1]]],
      ['e1','east-bridge',[[315,230,1],[314,210,1],[288,220,1],[288,220,2]]],
      ['e2','e3',[[355,205,1],[354,185,1]]],
      ['e1','e3',[[395,180,1],[394,160,1]]],
      ['e7','e8',[[430,115,1],[426,128,1],[441,142,1]]],
      ['e7','east7-outside',[[425,89,1],[399,63,1]]],
      ['entrance','w1',[[192,250,2],[197,289,2],[211,319,1],[233,351,1]]],
      ['entrance','south-bridge',[[173,254,2],[170,286,2],[164,325,2]]],
      ['w1','w2',[[245,330,1],[223,344,1],[201,357,1]]],
      ['w2','s1',[[222,374,1],[232,394,1],[256,440,1]]],
      ['w4','s3',[[240,374,4],[239,392,4],[256,440,4]]],
      ['w3','w4',[[247,337,4],[257,351,4],[241,365,4]]],
      ['s1','s2',[[247,432,1],[272,471,1]]],
      ['s3','s4',[[247,432,4],[272,471,4]]],
      ['south-bridge','s1',[[226,416,2],[229,420,2],[247,432,1]]],
      ['south-bridge','s3',[[226,416,2],[229,420,2],[247,432,4]]],
    ];
    ctx.save();
    ctx.lineCap='round';ctx.lineJoin='round';
    for(const [a,b,points] of ramps){
      if(!ids.has(a)||!ids.has(b))continue;
      const line=points.map(model).map(([x,z,f])=>project(x,FLOOR_ELEVATION[f]+1,z));
      const size=clamp(3.1*scale,5,33);
      ctx.strokeStyle='#acbed2';ctx.lineWidth=size+2;strokePolyline(line);
      ctx.strokeStyle='#fcfdff';ctx.lineWidth=size;strokePolyline(line);
      ctx.strokeStyle='#599d9f';ctx.lineWidth=clamp(scale*.32,1,2.2);
      ctx.setLineDash([4,4]);strokePolyline(line);ctx.setLineDash([]);
    }
    ctx.restore();
  }

  const textures = new Map();
  function roofDetail(area) {
    const layout=LAYOUTS[area.id];
    if(!layout?.markers[0]?.bbox)return;
    if(!textures.has(area.id)){
      const surface=document.createElement('canvas');
      surface.width=surface.height=800;
      const c=surface.getContext('2d');
      c.scale(800,800);
      c.fillStyle='white';
      for(const {bbox:[l,t,r,b]} of layout.markers){
        c.fillRect(l,t,(r-l)*.88,(b-t)*.88);
      }
      textures.set(area.id,surface);
    }
    if(area.polygon.length!==4)return;
    const y=area.base+area.height;
    const [[x1,y1],[x2,y2],,[x3,y3]]=projected(area.polygon,y);
    ctx.save();
    ctx.clip();
    ctx.transform(x2-x1,y2-y1,x3-x1,y3-y1,x1,y1);
    ctx.globalAlpha=area.category==='circle'?.5:.39;
    ctx.drawImage(textures.get(area.id),.045,.045,.91,.91);
    ctx.restore();
  }

  function drawFootprints() {
    if (mode !== '3d') return;
    visible.forEach((area) => {
      if (area.base < 0) return;
      const shadow = projected(area.polygon.map(([x, z]) => [x + 1.5, z + 2]), 0.06);
      path(ctx, shadow);
      ctx.fillStyle = 'rgba(77, 107, 152, 0.13)';
      ctx.fill();
    });
  }

  function drawFace(face) {
    const { points, area, kind, edgeIndex } = face;
    const selected = area.id === selectedId;
    const hovered = area.id === hoveredId;
    const accent = area.color;
    path(ctx, points);
    ctx.lineJoin = 'round';
    if (kind === 'side') {
      ctx.fillStyle = mix(accent, '#243c65', 0.22 + (edgeIndex % 2) * 0.16);
      ctx.strokeStyle = mix(accent, '#283a5a', 0.36);
      ctx.lineWidth = 0.85;
      ctx.fill();
      ctx.stroke();
      if(isHall(area)){
        const [a,b,c,d]=points, steps=Math.max(4,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/8));
        const blend=(a,b,t)=>[a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t];
        ctx.strokeStyle='#ffffff52';ctx.lineWidth=.9;
        for(let i=1;i<steps;i++){
          const start=blend(a,b,i/steps),end=blend(d,c,i/steps);
          strokePolyline([blend(start,end,.22),blend(start,end,.92)]);
        }
        strokePolyline([blend(a,d,.2),blend(b,c,.2)]);
      }
      return;
    }
    ctx.fillStyle = mix(accent, '#f4f8ff', selected ? 0.04 : hovered ? 0.1 : 0.24);
    ctx.strokeStyle = selected ? '#132e55' : mix(accent, '#2d405e', 0.17);
    ctx.lineWidth = selected ? 2.4 : hovered ? 1.8 : 1.1;
    ctx.fill();
    ctx.stroke();
    roofDetail(area);
    {
      const center = points.reduce(([x, y], point) => [
        x + point[0] / points.length,
        y + point[1] / points.length,
      ], [0, 0]);
      const inset = points.map(([x, y]) => [
        x + (center[0] - x) * 0.12,
        y + (center[1] - y) * 0.12,
      ]);
      path(ctx, inset);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function visibleFaces() {
    const faces = visible.flatMap((area) => {
      const highest = area.base + area.height;
      const top = projected(area.polygon, highest);
      const roof = { points: top, area, kind: 'top' };
      if (mode === '2d') return [roof];
      const bottom = projected(area.polygon, area.base);
      const signedArea = top.reduce((sum, point, index) => {
        const next = top[(index + 1) % top.length];
        return sum + point[0] * next[1] - next[0] * point[1];
      }, 0);
      const sides = top.flatMap((point, index) => {
        const next = (index + 1) % top.length;
        if ((top[next][0] - point[0]) * signedArea >= 0) return [];
        return [{ points: [point, top[next], bottom[next], bottom[index]], area, kind: 'side', edgeIndex: index }];
      });
      return [...sides, roof];
    });
    if (mode === '2d') return faces.sort((first, second) => {
      if (first.area.id === selectedId) return 1;
      if (second.area.id === selectedId) return -1;
      return first.area.base - second.area.base;
    });
    const averageDepth = ({ points, kind }) =>
      points.reduce((sum, point) => sum + point[2] / points.length, 0) + (kind === 'top' ? 0.25 : 0);
    return faces.sort((first, second) => averageDepth(first) - averageDepth(second));
  }

  function drawLabel(face, occupied) {
    const { area, points } = face;
    const [x,y]=area.anchor?project(area.anchor[0],area.base+area.height,area.anchor[1]):points.reduce(([sumX, sumY], point) => [
      sumX + point[0] / points.length, sumY + point[1] / points.length,
    ], [0, 0]);
    if (x < 4 || x > width - 4 || y < 4 || y > height - 4) return;
    const selected = area.id === selectedId;
    const hovered = area.id === hoveredId;
    const compact = width < 560;
    const fontSize = isHall(area) ? (compact ? 10 : 14) : (compact ? 9 : 12);
    if(pins.length>6&&!selected&&!hovered&&area.category!=='station'&&!isHall(area))return;
    if(showRoutes&&area.category==='station'&&routes.some(r=>r.markers?.some(m=>Math.hypot(m.x-area.x,m.z-area.z)<.1)))return;
    const label=area.category==='station'&&!compact&&!pins.length&&!showRoutes?area.code+' '+area.name:area.code;
    const box = bounds(points);
    const roofWidth = box.maxX - box.minX;
    if (!label || (!selected && !hovered && roofWidth < 16 && compact && !['station','food'].includes(area.category))) return;
    ctx.font = `700 ${fontSize}px ${FONT}`;
    const badgeWidth = Math.ceil(ctx.measureText(label).width) + (compact?6:14);
    const badgeHeight = fontSize + (width<560?4:9);
    const badgeAt=(dx,dy)=>({left:x+dx-badgeWidth/2,right:x+dx+badgeWidth/2,
      top:y+dy-badgeHeight/2,bottom:y+dy+badgeHeight/2,id:area.id});
    const collides=b=>b.left<1||b.right>width-1||b.top<1||b.bottom>height-1||
      occupied.some(c=>b.left<c.right+2&&b.right>c.left-2&&b.top<c.bottom+2&&b.bottom>c.top-2);
    const choices=[badgeAt(0,0)];
    if(!showRoutes||isHall(area)){
      const sx=badgeWidth*.87,sy=badgeHeight+4;
      if(isHall(area)&&/^[ws]/.test(area.id)){
        const escape=area.floor==='1'?1:-1;
        choices.push(badgeAt(escape*sx,0),badgeAt(escape*sx,escape*sy));
      }
      choices.push(badgeAt(-sx,0),badgeAt(sx,0),badgeAt(0,-sy),badgeAt(0,sy),
        badgeAt(-sx,-sy),badgeAt(sx,sy),badgeAt(-sx,sy),badgeAt(sx,-sy));
      if(isHall(area))for(const dx of [-2,2])for(const dy of [0,1,-1])choices.push(badgeAt(sx*dx,sy*dy));
    }
    const station=area.category==='station'&&!showRoutes&&!pins.length;
    if(station){
      const delta=badgeHeight/2+(compact?5:9);
      choices.unshift(badgeAt(0,-delta),badgeAt(0,delta));
      ctx.beginPath();ctx.arc(x,y,compact?3.2:4.3,0,2*Math.PI);
      ctx.fillStyle='#035e9e';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=1.7;ctx.stroke();
    }
    let badge=choices.find(b=>!collides(b));
    if(!badge){
      if(!selected&&!hovered)return;
      badge=choices[0];
    }
    const tx=badge.left+badgeWidth/2,ty=badge.top+badgeHeight/2;
    if(badge!==choices[0]||station){
      ctx.lineWidth=2.5;ctx.strokeStyle='#fff';strokePolyline([[x,y],[tx,ty]]);
      ctx.lineWidth=1;ctx.strokeStyle=area.color;strokePolyline([[x,y],[tx,ty]]);
    }
    capsule(ctx, badge.left, badge.top, badgeWidth, badgeHeight, 6);
    ctx.fillStyle = selected ? area.color : hovered ? '#f7f9ff' : 'rgba(252, 253, 255, 0.92)';
    ctx.strokeStyle = selected ? '#ffffff' : mix(area.color, '#ffffff', 0.42);
    ctx.lineWidth = selected ? 1.25 : 0.8;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = selected ? '#ffffff' : mix(area.color,'#10233c',.55);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label,tx,ty+.15);
    occupied.push(badge);
  }

  function drawRouteLine(route, active) {
    if (route.points.length < 2) return;
    const routeHeight = route.level ?? FLOOR_ELEVATION[route.floor] ?? 1.4;
    const points = route.points.map(([x, z, level]) => project(x, pointElevation(level, routeHeight), z));
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.globalAlpha = active ? 1 : 0.32;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = active ? 7 : 5;
    strokePolyline(points);
    ctx.strokeStyle = route.color || '#304bc6';
    ctx.lineWidth = active ? 4 : 2.5;
    if (route.dashed) ctx.setLineDash([6, 6]);
    strokePolyline(points);
    if (active) {
      ctx.setLineDash([]);
      let run = 0;
      for (let index = 1; index < points.length; index += 1) {
        const [fromX, fromY] = points[index - 1];
        const [toX, toY] = points[index];
        const length = Math.hypot(toX - fromX, toY - fromY);
        run += length;
        if (run < 58 || length < 19) continue;
        const x = (fromX + toX) / 2;
        const y = (fromY + toY) / 2;
        const dx = (toX - fromX) / length;
        const dy = (toY - fromY) / length;
        path(ctx, [[x + dx * 6, y + dy * 6],
          [x - dx * 4 - dy * 4, y - dy * 4 + dx * 4],
          [x - dx * 4 + dy * 4, y - dy * 4 - dx * 4]]);
        ctx.fillStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.fill();
        ctx.stroke();
        run = 0;
      }
    }
    ctx.restore();
  }

  function drawRouteMarkers(route, active, labeled, occupiedLabels) {
    const routeHeight = route.level ?? FLOOR_ELEVATION[route.floor] ?? 1.4;
    for (const marker of route.markers ?? []) {
      const [x, y] = project(marker.x, pointElevation(marker.level ?? marker.floor, routeHeight), marker.z);
      const key = `${marker.x},${marker.z},${marker.label}`;
      if (x < 0 || x > width || y < 0 || y > height || labeled.has(key)) continue;
      const hue = route.color || '#304bc6';
      const radius = active ? 5 : 3.7;
      ctx.save();
      ctx.globalAlpha = active ? 1 : 0.56;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = hue;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();

      if (marker.label && (active || marker.kind === 'station' || marker.kind === 'exit')) {
        const fontSize = width < 560 ? 10 : 11;
        ctx.font = `700 ${fontSize}px ${FONT}`;
        const badgeWidth = Math.ceil(ctx.measureText(marker.label).width) + 12;
        const badgeHeight = fontSize + (width<560?4:9);
        const desiredX = marker.align === 'left' ? x - badgeWidth - 8 : marker.align === 'right'
          ? x + 8 : x - badgeWidth / 2;
        const left = clamp(desiredX, 3, Math.max(3, width - badgeWidth - 3));
        const above = y - badgeHeight - radius - 4;
        const below = y + radius + 4;
        const alternatives = marker.align === 'bottom' ? [below, above, below + 15] : [above, below, above - 15];
        const top = alternatives.find((candidate) => candidate > 2 && candidate + badgeHeight < height - 2
          && occupiedLabels.every((box) => left >= box.right + 2 || left + badgeWidth <= box.left - 2
            || candidate >= box.bottom + 2 || candidate + badgeHeight <= box.top - 2))
          ?? clamp(alternatives[0], 3, height - badgeHeight - 3);
        occupiedLabels.push({ left, right: left + badgeWidth, top, bottom: top + badgeHeight });
        capsule(ctx, left, top, badgeWidth, badgeHeight, 4);
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = hue;
        ctx.lineWidth = 1.15;
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#18294a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(marker.label, left + badgeWidth / 2, top + badgeHeight / 2);
      }
      ctx.restore();
      labeled.add(key);
    }
  }

  function draw() {
    frame = null;
    if (!width || !height) return;
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.clearRect(0,0,width,height);
    waterfront(ctx,project,scale,mode==='2d');
    drawFootprints();
    concourses();
    hitAreas = visibleFaces();
    hitAreas.forEach(drawFace);
    const activeRoutes = showRoutes ? routes.filter((route) => !activeRoute || route.id === activeRoute) : [];
    const otherRoutes = showRoutes && activeRoute ? routes.filter((route) => route.id !== activeRoute) : [];
    otherRoutes.forEach((route) => drawRouteLine(route, false));
    activeRoutes.forEach((route) => drawRouteLine(route, true));
    labelHits = [];
    const roofs = hitAreas.filter((face) => face.kind === 'top').reverse();
    const priority = ({ area }) => {
      if (area.id === selectedId) return 3;
      if (area.id === hoveredId) return 2;
      return isHall(area) ? 1 : 0;
    };
    roofs.sort((first, second) => priority(second) - priority(first));

    const labeled = new Set();
    const routeLabelBoxes = [];
    activeRoutes.forEach((route) => drawRouteMarkers(route, true, labeled, routeLabelBoxes));
    otherRoutes.forEach((route) => drawRouteMarkers(route, false, labeled, routeLabelBoxes));
    // Route labels reserve space so that underlying hall labels never cover directions.
    labelHits = routeLabelBoxes.map(b=>({...b,id:null}));
    roofs.forEach(face=>drawLabel(face,labelHits));
    if(mode==='3d'&&pins.length){
      ctx.save();ctx.setLineDash([3,2]);
      for(const p of pins){
        const line=[project(p.x,0,p.z),project(p.x,FLOOR_ELEVATION[p.floor]+1,p.z)];
        ctx.strokeStyle='#fff';ctx.lineWidth=3;strokePolyline(line);
        ctx.strokeStyle=p.closed?'#798699':'#087861';ctx.lineWidth=1.4;strokePolyline(line);
      }
      ctx.restore();
    }
    if(pins.length)drawShops(ctx,pins,p=>project(p.x,FLOOR_ELEVATION[p.floor]+1,p.z),width,height,labelHits,hoveredId);
    labelHits = labelHits.filter(b=>b.id);
    drawScale();
  }

  function drawScale(){
    ctx.save();
    const compact=width<560||height<360;
    const x=compact?25:34,y=compact?30:33;
    ctx.translate(x,y);
    ctx.beginPath();ctx.arc(0,0,compact?14:17,0,2*Math.PI);
    ctx.fillStyle='#ffffffec';ctx.fill();ctx.lineWidth=1;ctx.strokeStyle='#cdd9e6';ctx.stroke();
    const angle=mode==='2d'?bearing:Math.atan2(Math.sin(azimuth),Math.cos(azimuth)*Math.sin(elevation));
    ctx.rotate(angle);
    path(ctx,[[0,-11],[4,2],[0,0],[-4,2]]);ctx.fillStyle='#db4151';ctx.fill();
    path(ctx,[[0,11],[-4,-2],[0,0],[4,-2]]);ctx.fillStyle='#375476';ctx.fill();
    ctx.rotate(-angle);ctx.fillStyle='#294563';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='700 10px system-ui';ctx.fillText('N',Math.sin(angle)*23,-Math.cos(angle)*23);
    if(mode==='2d'){
      const meters=[1,2,5,10,20,50,100,200,500,1000].filter(m=>m*scale/metersPerUnit<=(compact?78:112)).at(-1)||1;
      const len=meters*scale/metersPerUnit;
      ctx.translate(-x+(compact?8:18),height-y-(compact?10:44));
      capsule(ctx,-3,-16,len+8,23,5);ctx.fillStyle='#ffffffde';ctx.fill();
      ctx.strokeStyle='#2a4765';ctx.lineWidth=1.5;strokePolyline([[0,-3],[0,2],[len,2],[len,-3]]);
      ctx.fillStyle='#2a4765';ctx.fillText(meters+' m',len/2,-7);
    }
    ctx.restore();
  }

  function invalidate() {
    if (frame === null) frame = requestAnimationFrame(draw);
  }

  function resize() {
    const box = canvas.getBoundingClientRect();
    width = Math.round(box.width);
    height = Math.round(box.height);
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    layout();
    invalidate();
  }

  function itemAt(x, y) {
    for (const badge of [...labelHits].reverse()) {
      if (x >= badge.left && x <= badge.right && y >= badge.top && y <= badge.bottom) return badge.id;
    }
    for (const face of [...hitAreas].reverse()) {
      if (pointInPolygon(x, y, face.points)) return face.area.id;
    }
    return null;
  }

  function setHover(id) {
    if (hoveredId === id) return;
    hoveredId = id;
    canvas.style.cursor = id ? 'pointer' : 'grab';
    onHover?.(id);
    invalidate();
  }

  function relative(event) {
    const box = canvas.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  }

  function magnify(factor, position = [width / 2, height / 2]) {
    const next = clamp(magnification * factor, 0.48, 7);
    const applied = next / magnification;
    offset = offset.map((value, axis) => {
      const center = axis === 0 ? width / 2 : height / 2;
      const anchor = position[axis] - center;
      return anchor + (value - anchor) * applied;
    });
    magnification = next;
    layout();
    invalidate();
  }

  function setBearing(degrees){
    if(mode!=='2d')return;
    // Keep a zoomed focal point stable even when the fitted extents change.
    const c=Math.cos(bearing),s=Math.sin(bearing);
    const X=origin[0]-offset[0]/scale,Y=origin[1]-offset[1]/scale;
    bearing=degrees*Math.PI/180;
    layout();
    if(magnification>1||offset.some(v=>v!==0)){
      const [x,y]=transform(X*c+Y*s,0,Y*c-X*s);
      offset=[(origin[0]-x)*scale,(origin[1]-y)*scale];
    }
    onBearing?.(degrees);invalidate();
  }
  function reset(keepBearing=false) {
    if(keepBearing!==true){bearing=0;onBearing?.(0)}
    azimuth = DEFAULT_AZIMUTH;
    elevation = DEFAULT_ELEVATION;
    magnification = 1;
    offset = [0, 0];
    layout();
    invalidate();
  }

  function rotate(degrees) {
    if (mode !== '3d') return;
    azimuth += degrees * Math.PI / 180;
    layout();
    invalidate();
  }

  function focus(id) {
    const area = visible.find((item) => item.id === id);
    if (!area) return;
    magnification = visible.length > 1 ? 1.55 : 1;
    offset = [0, 0];
    layout();
    const center = area.polygon.reduce(([x, z], [stepX, stepZ]) => [
      x + stepX / area.polygon.length, z + stepZ / area.polygon.length,
    ], [0, 0]);
    const [x, y] = project(center[0], area.base + area.height, center[1]);
    offset = [width / 2 - x, height / 2 - y];
    invalidate();
  }

  function pointerDown(event) {
    if (![0, 1, 2].includes(event.button)) return;
    const position = relative(event);
    pointers.set(event.pointerId, position);
    canvas.setPointerCapture(event.pointerId);
    if (pointers.size === 1) {
      down = { pointer: event.pointerId, initial: position, moved: false, pan: event.shiftKey || event.button !== 0 };
    } else {
      down = null;
      const [first, second] = pointers.values();
      pinch = Math.hypot(first[0] - second[0], first[1] - second[1]);
    }
    canvas.style.cursor = 'grabbing';
  }

  function pointerMove(event) {
    const next = relative(event);
    const previous = pointers.get(event.pointerId);
    if (!previous) {
      setHover(itemAt(...next));
      return;
    }
    pointers.set(event.pointerId, next);
    if (pointers.size > 1 && pinch !== null) {
      const [first, second] = pointers.values();
      const distance = Math.hypot(first[0] - second[0], first[1] - second[1]);
      const anchor = [(first[0] + second[0]) / 2, (first[1] + second[1]) / 2];
      if (pinch > 0 && distance > 0) magnify(distance / pinch, anchor);
      pinch = distance;
      return;
    }
    if (!down) return;
    down.moved ||= Math.hypot(next[0] - down.initial[0], next[1] - down.initial[1]) > 3;
    if (!down.moved) return;
    const dx = next[0] - previous[0];
    const dy = next[1] - previous[1];
    if (mode === '2d' || down.pan) {
      offset[0] += dx;
      offset[1] += dy;
    } else {
      azimuth += dx * 0.008;
      elevation = clamp(elevation + dy * 0.006, 0.20, 1.48);
      layout();
    }
    invalidate();
  }

  function pointerEnd(event) {
    pointers.delete(event.pointerId);
    if (pointers.size < 2) pinch = null;
    if (down?.pointer === event.pointerId) {
      if (event.type === 'pointerup' && event.button === 0 && !down.moved) {
        const id = itemAt(...relative(event));
        if (id) onSelect?.(id);
      }
      down = null;
    }
    canvas.style.cursor = hoveredId ? 'pointer' : 'grab';
  }

  function leave() {
    if (!pointers.size) setHover(null);
  }

  function wheel(event) {
    event.preventDefault();
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1);
    magnify(Math.exp(-clamp(delta, -150, 150) * 0.0025), relative(event));
  }

  function contextMenu(event) {
    event.preventDefault();
  }

  function keyboard(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const { key } = event;
    if (key === '+' || key === '=') {
      magnify(1.2);
    } else if (key === '-') {
      magnify(1 / 1.2);
    } else if (key === '0' || key === 'Home') {
      reset();
    } else if (mode==='2d'&&(key==='['||key===']')){
      setBearing(bearing*180/Math.PI+(key==='['?-15:15));
    } else if (key.startsWith('Arrow')) {
      const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      const direction = directions[key];
      if (!direction) return;
      const [dx, dy] = direction;
      if (mode === '2d' || event.shiftKey) {
        offset[0] -= dx * 24;
        offset[1] -= dy * 24;
      } else {
        azimuth += dx * 0.18;
        elevation = clamp(elevation + dy * 0.09, 0.20, 1.48);
        layout();
      }
      invalidate();
    } else {
      return;
    }
    event.preventDefault();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  if (canvas.tabIndex < 0) canvas.tabIndex = 0;
  canvas.style.touchAction = 'none';
  canvas.style.cursor = 'grab';
  canvas.addEventListener('pointerdown', pointerDown);
  canvas.addEventListener('pointermove', pointerMove);
  canvas.addEventListener('pointerup', pointerEnd);
  canvas.addEventListener('pointercancel', pointerEnd);
  canvas.addEventListener('lostpointercapture', pointerEnd);
  canvas.addEventListener('pointerleave', leave);
  canvas.addEventListener('wheel', wheel, { passive: false });
  canvas.addEventListener('contextmenu', contextMenu);
  canvas.addEventListener('keydown', keyboard);

  return {
    update({
      areas = [], diningPins = [], visibleIds, selectedId: nextSelection, mode: nextMode = '3d', floor: nextFloor = 'all', focusId,
      routes: nextRoutes = [], activeRoute: nextRoute = null, showRoutes: nextShowRoutes = false,
    }) {
      if (nextMode !== mode || nextFloor !== floor) {
        magnification = 1;
        offset = [0, 0];
      }
      mode = nextMode;
      floor = nextFloor;
      if (nextShowRoutes !== showRoutes || nextRoute !== activeRoute) {
        magnification = 1;
        offset = [0, 0];
      }
      pins = diningPins;
      routes = nextRoutes;
      activeRoute = nextRoute;
      showRoutes = nextShowRoutes;
      selectedId = nextSelection;
      models = areas.map(geometry);
      const filter = visibleIds == null ? null : new Set(visibleIds);
      const nextVisible = filter ? models.filter(({ id }) => filter.has(id)) : models;
      if (nextVisible.map(({ id }) => id).join('|') !== visible.map(({ id }) => id).join('|') && !focusId) {
        magnification = 1;
        offset = [0, 0];
      }
      // Split stacked footprints into labelled bands in the all-floor plan.
      visible = nextVisible.map(a=>{
        if(mode!=='2d')return a;
        if(nextVisible.some(b=>b.id==='w1')&&nextVisible.some(b=>b.id==='w3')){
          if(combinedWest[a.id])return {...a,polygon:combinedWest[a.id].map(model)};
          if(a.id==='w1'||a.id==='w2')return {...a,anchor:model(a.id==='w1'?[241,331]:[201,357])};
        }
        const stack=nextVisible.filter(b=>b.x===a.x&&b.z===a.z).sort((a,b)=>b.base-a.base);
        if(stack.length<2)return a;
        const [p,q,r,s]=a.polygon;
        const t=stack.indexOf(a)/stack.length, u=t+1/stack.length;
        const along=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
        return {...a,polygon:[along(p,s,t),along(q,r,t),along(q,r,u),along(p,s,u)]};
      });
      layout();
      if (focusId) focus(focusId);
      invalidate();
    },
    zoom: magnify,setBearing,
    reset,
    rotate,
    destroy() {
      observer.disconnect();
      if (frame !== null) cancelAnimationFrame(frame);
      canvas.removeEventListener('pointerdown', pointerDown);
      canvas.removeEventListener('pointermove', pointerMove);
      canvas.removeEventListener('pointerup', pointerEnd);
      canvas.removeEventListener('pointercancel', pointerEnd);
      canvas.removeEventListener('lostpointercapture', pointerEnd);
      canvas.removeEventListener('pointerleave', leave);
      canvas.removeEventListener('wheel', wheel);
      canvas.removeEventListener('contextmenu', contextMenu);
      canvas.removeEventListener('keydown', keyboard);
    },
  };
}
