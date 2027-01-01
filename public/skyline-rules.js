// B1286: the city's skyline far off, beyond the 3×3 tiles that are built (city.js keeps 300 m tiles round the
// camera and the street fog hides them by 365 m). Every building of 8 m or more, and every big low one, stands far
// off as one plain box (an old house with a pitched roof on it) on its real outline and height (Maa- ja Ruumiamet LoD2
// in Tallinn and Tartu, OpenStreetMap elsewhere), with the church spires, the old town's towers and the TV tower as pointed tops. Pure rules here: what
// tools/pack-skyline.mjs keeps and how it packs it (public/skyline.bin), which boxes stand now, the haze they stand
// in, how their depth is squeezed behind the fog and how many windows are lit at night. skyline.js draws it.
import {spires as oldSpires} from './oldtown-rules.js'
import {late,finish} from './build-steps.js'

export const CELL=300
// The tile (city.js) a point belongs to.
export const tileOf=(x,z)=>[Math.round(x/CELL),Math.round(z/CELL)]
export const tileKey=(i,j)=>(i+2048)*4096+j+2048

// ---- What goes in (tools/pack-skyline.mjs) ----
// The far ground under the boxes: a grid of GROUND_STEP metres over each region, sea, green or built-up (a cell with
// TOWN boxes or more), so the skyline stands on land and not in the fog's void.
export const GROUND_STEP=200,TOWN=2
export const coverOf=(asl,boxes)=>asl<=.3?0:boxes>=TOWN?2:1

// A house of three storeys or more, or a hall, a mall or a factory with a big roof. Lower ones are lost in the haze.
export const keep=({h,area})=>h>=8||area>=1200&&h>=4
// The towns packed: their tiles of the bundled map (server/cities.bin) in game metres; lod2: the municipality's LoD2
// heights come from the server's /houses (tools/pack-skyline.mjs --houses) inside lod2, the municipality's own
// archive (server/land.mjs); OpenStreetMap's round it. Tallinn with Maardu and Viimsi, and Tartu.
export const regions=[
  {name:'Tallinn',box:[-15000,19500,-9000,12000],lod2:[-18000,18000,-12000,12000]},
  {name:'Tartu',box:[112500,123500,109500,120500],lod2:[114000,122000,111000,119000]},
]
// The game's height 0 in metres above sea level (streets.js datum, Toompuiestee at the office).
export const DATUM=14.8
export const inRegion=(x,z)=>regions.find(({box:[x0,x1,z0,z1]})=>x>=x0&&x<=x1&&z>=z0&&z<=z1)||null

const polyArea=l=>{let a=0;for(let i=0,j=l.length-1;i<l.length;j=i++)a+=l[j][0]*l[i][1]-l[i][0]*l[j][1];return Math.abs(a/2)}
function hull(points){
  const pts=[...new Map(points.map(p=>[p[0]+','+p[1],p])).values()].sort((p,q)=>p[0]-q[0]||p[1]-q[1])
  if(pts.length<3)return pts
  const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
  const half=list=>{const out=[];for(const p of list){while(out.length>=2&&cross(out.at(-2),out.at(-1),p)<=0)out.pop();out.push(p)}return out.slice(0,-1)}
  return [...half(pts),...half([...pts].reverse())]
}
// The smallest turned rectangle round an outline: centre, width along the angle a (radians), depth across it. A
// courtyard block or an L is thinned so its box keeps the outline's floor area (down to 60 % of the rectangle's),
// so a far quarter does not swell into one solid slab.
export function boxOf(line){
  const pts=line.length>1&&line[0][0]===line.at(-1)[0]&&line[0][1]===line.at(-1)[1]?line.slice(0,-1):line
  const h=hull(pts),area=polyArea(pts)
  let best=null
  for(let k=0;k<h.length;k++){
    const [ax,az]=h[k],[bx,bz]=h[(k+1)%h.length],a=Math.atan2(bz-az,bx-ax),c=Math.cos(a),s=Math.sin(a)
    let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity
    for(const [x,z] of h){const u=x*c+z*s,v=-x*s+z*c;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}
    const r=(u1-u0)*(v1-v0)
    if(!best||r<best.r)best={r,a,c,s,u:(u0+u1)/2,v:(v0+v1)/2,w:u1-u0,d:v1-v0}
  }
  if(!best)return null
  const fill=Math.sqrt(Math.min(1,Math.max(.6,best.r>0?area/best.r:1)))
  // The angle within [0, π): a box turned half round is the same box.
  let a=best.a;while(a<0)a+=Math.PI;while(a>=Math.PI)a-=Math.PI
  return {x:best.u*best.c-best.v*best.s,z:best.u*best.s+best.v*best.c,w:Math.max(1,best.w*fill),d:Math.max(1,best.d*fill),a,area}
}
// A box longer than the packed size allows (127.5 m) is cut into pieces along its length.
export const LONGEST=127.5
export function pieces(b){
  const n=Math.ceil(b.w/LONGEST)
  if(n<=1)return [b]
  const c=Math.cos(b.a),s=Math.sin(b.a),w=b.w/n
  return Array.from({length:n},(_,k)=>{const u=(k+.5)*w-b.w/2;return {...b,x:b.x+u*c,z:b.z+u*s,w}})
}
// A part from lo to hi metres above the ground, in boxes no taller than the packed size allows, each standing on
// the one below (ground: where it starts).
export function stack(b,ground,lo,hi){
  const n=Math.max(1,Math.ceil((hi-lo)/TALLEST-1e-9)),h=(hi-lo)/n
  return Array.from({length:n},(_,k)=>({...b,ground:ground+lo+k*h,h}))
}
// Whether a point stands in a box (for the towers that stand on a church: its box goes down to the shaft).
export function within(b,x,z,pad=0){
  const c=Math.cos(b.a),s=Math.sin(b.a),dx=x-b.x,dz=z-b.z,u=dx*c+dz*s,v=-dx*s+dz*c
  return Math.abs(u)<=b.w/2+pad&&Math.abs(v)<=b.d/2+pad
}

// The colours far off, toy-like: plaster, panel, brick, glass, stone, copper. tone() picks one per house from its
// height and place, the same each time.
export const palette=[0xe9dcc0,0xd9b98a,0xc9c6bd,0xaaa79f,0xa65a45,0x7f9bb0,0x5d7385,0xf0ede6,0xd8d0bd,0x5f9a83,0x4a4f55,0xb8b5ad,0xdedad2,0xc4573a]
export const TONE={plaster:0,ochre:1,panel:2,panelDark:3,brick:4,glass:5,glassDark:6,white:7,stone:8,copper:9,metal:10,concrete:11,tower:12,tiles:13}
// A packed tone: the colour in the low four bits, then flags. Bit 7: a red tiled roof (the old town, low old houses),
// not a grey flat one. B1744: bit 6: the roof is pitched and h is the height of its ridge (roofOf below); bit 5: an
// old house, with a few small windows at night; bit 4: none at all (churches, towers).
export const COLOUR=15,RED_ROOF=128,PITCHED=64,OLD=32,BLIND=16
const hash=(x,z)=>{let h=Math.imul(Math.round(x)|0,73856093)^Math.imul(Math.round(z)|0,19349663);h=Math.imul(h^h>>>13,1274126177);return (h^h>>>16)>>>0}
export function tone({x,z,h},old=false){
  const r=hash(x,z)
  if(old)return [TONE.plaster,TONE.ochre,TONE.white,TONE.plaster,TONE.stone][r%5]|RED_ROOF|OLD
  if(h>=40)return [TONE.glass,TONE.glassDark,TONE.concrete,TONE.glass][r%4]
  if(h>=15)return [TONE.panel,TONE.panelDark,TONE.concrete,TONE.panel,TONE.white,TONE.ochre][r%6]
  const low=[TONE.plaster,TONE.ochre,TONE.brick,TONE.panel,TONE.white,TONE.plaster][r%6]
  return (r>>>8)%3===0&&h<13?low|RED_ROOF:low
}

// B1744: the old town's houses, wall towers and churches are not blocks up to their highest point. A pitched box
// stands to its eaves; on it a gable roof along its longer side, or on a slim tall one (a wall tower) a point.
// Returns {eaves, rise, point} in metres, or null for a flat roof: too wide for one roof, or not pitched.
export const ROOF={wide:32,slope:.55,share:.42,point:.8,pointShare:.35,slim:1.5,slimMost:20}
export function roofOf({w,d,h,tone}){
  if(!(tone&PITCHED))return null
  const short=Math.min(w,d),long=Math.max(w,d)
  if(short>ROOF.wide)return null
  const point=long<=ROOF.slimMost&&h>=ROOF.slim*long
  const rise=point?Math.min(short*ROOF.point,h*ROOF.pointShare):Math.min(short*ROOF.slope,h*ROOF.share,10)
  return {eaves:h-rise,rise,point}
}
// B1963: whether an old town box is a house that oldtown-far.bin has by its own shape: a pitched one that is no slim tower, or a
// block round a yard. The shafts under the spires and the pointed wall towers stay boxes.
export const ownHouse=({w,d,h,tone},k)=>!!(tone[k]&PITCHED)&&!roofOf({w:w[k],d:d[k],h:h[k],tone:tone[k]})?.point
// What a block becomes in the packed file, or null where something else stands for it. block: the box with its height
// h; old: in the old town or on Toompea; church: on a mapped church; spires: the pointed tops with their cut (the
// height the shaft under them ends at). The laser survey gives a church's tower as a block up to the spire's tip and
// often once more as a part of the church; cut at the spire's foot both still stood as wide flat towers. So a block the
// size of a tower under a spire goes (the packer stands one slim shaft there), and a whole church in one block as high
// as its tower comes down to a nave.
export const TOWER=1.7 // times the spire's foot
export function townBlock(block,{old=false,church=false,spires=[]}={}){
  let {h}=block,holy=church
  for(const s of spires){
    if(!s.cut||h<s.cut*.8||!within(block,s.x,s.z,2))continue
    if(Math.max(block.w,block.d)<=Math.max(8,s.r*2*TOWER))return null
    h=Math.min(h,Math.max(8,s.cut*.55));holy=true
  }
  if(!old&&!holy)return {...block,h,tone:tone({x:block.x,z:block.z,h})}
  // A block round a courtyard, too wide for one roof, stands to about its eaves, not to its highest corner tower.
  if(Math.min(block.w,block.d)>ROOF.wide)h*=.72
  const t=tone({x:block.x,z:block.z,h},true)&~OLD
  return {...block,h,tone:(holy&&!old?TONE.white|RED_ROOF:t)|PITCHED|(holy||roofOf({...block,h,tone:PITCHED})?.point?BLIND:OLD)}
}

// Pointed tops: {x, z, base (m above the ground), top, r (the base's half width), tone}. The old town's spires from
// their real outlines (oldtown-rules.js), drawn as one eight-sided point from the first ring to the tip.
export function townSpires(){
  return oldSpires.filter(s=>s.outline).map(s=>({name:s.name||'',x:s.x,z:s.z,base:s.outline[0][0],top:s.outline.at(-1)[0],
    r:Math.max(...s.outline.map(o=>o[1])),cut:s.cut??s.outline[0][0],tone:s.cover===1?TONE.copper:TONE.metal,
    // Its own shaft: a stone one, or the church tower cut off at `cut` (the four turrets round a spire stand on its).
    shaft:s.stone?{r:s.stone[0][1],top:s.outline[0][0]}:s.cut?{r:Math.max(...s.outline.map(o=>o[1]))*.95,top:s.cut}:null}))
}
// Landmarks by hand where the data has only a block: the TV tower (Teletorn, 314 m) at its LoD2 outline. The laser
// survey makes its shaft a 20 m block to 278 m; here a slim shaft, the pod at 170 m, the upper shaft and the mast.
export const landmarks=[
  {name:'Teletorn',x:8642,z:-3753,clear:26,boxes:[[9,0,158],[24,158,176],[11,176,190],[2.6,190,282]],spire:{base:282,top:314,r:1.6},tone:TONE.tower},
]
// Which church spires go in: the mapped churches (server/churches.json.gz, church-plan.js) away from the old town's
// own and the landmarks.
export const churchSpire=(plan,x,z)=>plan&&plan.towers&&!oldSpires.some(s=>Math.hypot(s.x-x,s.z-z)<45)&&!landmarks.some(l=>Math.hypot(l.x-x,l.z-z)<l.clear+20)

// ---- The packed file (public/skyline.bin, gzip) ----
// 'SKY1', u32 tiles, then per tile: i16 i, i16 j, u16 boxes, u16 spires, and the records:
//   box   i16 x, i16 z (dm from the tile's middle), u8 w, u8 d (½ m), u8 angle (π/256), u8 h (½ m), i16 ground (dm), u8 tone
//   spire i16 x, i16 z (dm), i16 ground (dm), u16 base, u16 top (dm above the ground), u8 r (dm), u8 tone
// A box's ground is where it starts: a raised part (the TV tower's pod) starts in the air.
export const BOX=11,SPIRE=12,TALLEST=127.5
const q=(v,lo,hi)=>Math.max(lo,Math.min(hi,Math.round(v)))
// Then the far ground, per region: 'GRD1', i32 x0, i32 z0 (m), u16 step (m), u16 columns, u16 rows, and per point
// (rows from the north) u8 height (½ m from HEIGHT0) and u8 cover (COVER).
export const COVER={sea:0,green:1,town:2},HEIGHT0=-20
export const groundByte=y=>q((y-HEIGHT0)*2,0,255)
export function encode(tiles,grounds=[]){
  let size=8
  for(const t of tiles)size+=8+t.boxes.length*BOX+t.spires.length*SPIRE
  for(const g of grounds)size+=18+g.w*g.h*2
  const buf=new ArrayBuffer(size),v=new DataView(buf)
  ;[83,75,89,49].forEach((c,k)=>v.setUint8(k,c));v.setUint32(4,tiles.length,true)
  let o=8
  for(const t of tiles){
    const cx=t.i*CELL,cz=t.j*CELL
    v.setInt16(o,t.i,true);v.setInt16(o+2,t.j,true);v.setUint16(o+4,t.boxes.length,true);v.setUint16(o+6,t.spires.length,true);o+=8
    for(const b of t.boxes){
      v.setInt16(o,q((b.x-cx)*10,-32768,32767),true);v.setInt16(o+2,q((b.z-cz)*10,-32768,32767),true)
      v.setUint8(o+4,q(b.w*2,1,255));v.setUint8(o+5,q(b.d*2,1,255));v.setUint8(o+6,q(b.a/Math.PI*256,0,256)&255)
      v.setUint8(o+7,q(b.h*2,1,255));v.setInt16(o+8,q(b.ground*10,-32768,32767),true);v.setUint8(o+10,b.tone&255);o+=BOX
    }
    for(const s of t.spires){
      v.setInt16(o,q((s.x-cx)*10,-32768,32767),true);v.setInt16(o+2,q((s.z-cz)*10,-32768,32767),true);v.setInt16(o+4,q(s.ground*10,-32768,32767),true)
      v.setUint16(o+6,q(s.base*10,0,65535),true);v.setUint16(o+8,q(s.top*10,0,65535),true);v.setUint8(o+10,q(s.r*10,1,255));v.setUint8(o+11,s.tone&255);o+=SPIRE
    }
  }
  for(const g of grounds){
    ;[71,82,68,49].forEach((c,k)=>v.setUint8(o+k,c))
    v.setInt32(o+4,g.x0,true);v.setInt32(o+8,g.z0,true);v.setUint16(o+12,g.step,true);v.setUint16(o+14,g.w,true);v.setUint16(o+16,g.h,true);o+=18
    for(let k=0;k<g.w*g.h;k++){v.setUint8(o++,groundByte(g.y[k]));v.setUint8(o++,g.cover[k])}
  }
  return new Uint8Array(buf)
}
// Into flat typed arrays, ready to pick from every half second: boxes [x, z, w, d, a, h, ground, tone, tile] and
// spires [x, z, ground, base, top, r, tone, tile].
export function decode(bytes){
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  if(bytes.byteLength<8||v.getUint32(0,false)!==0x534b5931)throw Error('not a skyline file')
  const n=v.getUint32(4,true)
  let o=8,nb=0,ns=0
  for(let k=0;k<n;k++){const b=v.getUint16(o+4,true),s=v.getUint16(o+6,true);nb+=b;ns+=s;o+=8+b*BOX+s*SPIRE}
  const boxes={n:nb,x:new Float32Array(nb),z:new Float32Array(nb),w:new Float32Array(nb),d:new Float32Array(nb),a:new Float32Array(nb),
    h:new Float32Array(nb),ground:new Float32Array(nb),tone:new Uint8Array(nb),tile:new Int32Array(nb)}
  const spires={n:ns,x:new Float32Array(ns),z:new Float32Array(ns),ground:new Float32Array(ns),base:new Float32Array(ns),top:new Float32Array(ns),
    r:new Float32Array(ns),tone:new Uint8Array(ns),tile:new Int32Array(ns)}
  o=8;let b=0,s=0
  for(let k=0;k<n;k++){
    const i=v.getInt16(o,true),j=v.getInt16(o+2,true),nbox=v.getUint16(o+4,true),nsp=v.getUint16(o+6,true),cx=i*CELL,cz=j*CELL,key=tileKey(i,j);o+=8
    for(let m=0;m<nbox;m++,b++,o+=BOX){
      boxes.x[b]=cx+v.getInt16(o,true)/10;boxes.z[b]=cz+v.getInt16(o+2,true)/10;boxes.w[b]=v.getUint8(o+4)/2;boxes.d[b]=v.getUint8(o+5)/2
      boxes.a[b]=v.getUint8(o+6)/256*Math.PI;boxes.h[b]=v.getUint8(o+7)/2;boxes.ground[b]=v.getInt16(o+8,true)/10;boxes.tone[b]=v.getUint8(o+10);boxes.tile[b]=key
    }
    for(let m=0;m<nsp;m++,s++,o+=SPIRE){
      spires.x[s]=cx+v.getInt16(o,true)/10;spires.z[s]=cz+v.getInt16(o+2,true)/10;spires.ground[s]=v.getInt16(o+4,true)/10
      spires.base[s]=v.getUint16(o+6,true)/10;spires.top[s]=v.getUint16(o+8,true)/10;spires.r[s]=v.getUint8(o+10)/10;spires.tone[s]=v.getUint8(o+11);spires.tile[s]=key
    }
  }
  const grounds=[]
  while(o+18<=bytes.byteLength&&v.getUint32(o,false)===0x47524431){
    const g={x0:v.getInt32(o+4,true),z0:v.getInt32(o+8,true),step:v.getUint16(o+12,true),w:v.getUint16(o+14,true),h:v.getUint16(o+16,true)};o+=18
    g.y=new Float32Array(g.w*g.h);g.cover=new Uint8Array(g.w*g.h)
    for(let k=0;k<g.w*g.h;k++){g.y[k]=v.getUint8(o++)/2+HEIGHT0;g.cover[k]=v.getUint8(o++)}
    grounds.push(g)
  }
  return {boxes,spires,grounds}
}

// ---- What stands now (skyline.js, twice a second or when the camera moved) ----

// By the graphics tier (quality.js, 0 the sharpest): how many boxes at most (10 triangles each), the smallest angle
// (height or width over distance) a box must fill to stand, how far out, how far round the camera the far ground is
// drawn, and whether windows light up at night. Tier 2 and lower keep only the big shapes and no windows. The sharpest
// tier adds some 50 000 triangles.
// B1744: roofs: how many pitched roofs at most, a box more each (the packed old town has some 900 houses).
export function budget(level=0){
  if(level>=3)return {max:1000,roofs:200,angle:.015,far:7000,ground:3500,windows:false}
  if(level>=2)return {max:1800,roofs:400,angle:.01,far:9000,ground:4500,windows:false}
  if(level>=1)return {max:3000,roofs:700,angle:.007,far:12000,ground:5500,windows:true}
  return {max:4000,roofs:900,angle:.006,far:14000,ground:6000,windows:true}
}
// The boxes and spires to draw from camera x, z: not nearer than NEAREST (a tile still loading round the camera shows
// its streets, not a block in the player's face), at most far off, filling at least the angle; the biggest first when
// there are more than max. Those in the built tiles round the camera (hole) stand too, but skyline.js draws them only
// where the fog has taken their real houses. Returns the indexes into boxes and spires.
export const NEAREST=240
// B1837: numbers are sorted, not houses: how much of the picture (or how far), and in the last 16 bits which house.
const BITS=65536
let keys=new Float64Array(0)
const room=n=>keys.length<n?keys=new Float64Array(n):keys
export const pick=(...a)=>finish(picking(...a))
// B1982: in steps of a millisecond (build-steps.js), as standingUp() below.
export function* picking({boxes,spires},x,z,level=0,nearest=NEAREST,taken=null){
  const {max,angle,far}=budget(level),chosen=[],key=room(boxes.n)
  for(let k=0;k<boxes.n;k++){
    if(k%512===511&&late())yield
    if(taken?.[k])continue
    const dx=boxes.x[k]-x,dz=boxes.z[k]-z
    if(Math.abs(dx)>far||Math.abs(dz)>far)continue
    const d=Math.sqrt(dx*dx+dz*dz)
    if(d>far||d<nearest)continue
    const size=Math.max(boxes.h[k],.6*Math.max(boxes.w[k],boxes.d[k]))/Math.max(d,1)
    if(size<angle)continue
    key[chosen.length]=Math.min(BITS*BITS-1,Math.round(size*1e8))*BITS+k;chosen.push(k)
  }
  let list=chosen
  if(chosen.length>max){
    yield
    const order=key.subarray(0,chosen.length).sort();list=[]
    for(let i=order.length-1;list.length<max;i--)list.push(order[i]%BITS)
  }
  const tops=[]
  yield
  for(let k=0;k<spires.n;k++){
    const d=Math.hypot(spires.x[k]-x,spires.z[k]-z)
    if(d<=far*1.5&&d>=nearest&&spires.top[k]/Math.max(d,1)>=angle*.5)tops.push(k)
  }
  return {boxes:list,spires:tops}
}
// From this high above the ground the plane's rules hold: a box may stand right under the camera, where no tile is yet.
export const ALOFT=40
// B1879: which tiles of city.js stand, so the boxes and the far ground give way there and nowhere else. It was the square
// round all tiles asked for, built or not: from the plane a missing one was a hole of sky colour. MASK × MASK tiles round
// x, z (the camera) into out: [the west and north edge in metres, then a number for each row, bit i for column i]. Without
// garbage: it is made every frame.
export const MASK=8
export function standingTiles(tiles,x,z,out){
  const i0=Math.round(x/CELL)-MASK/2,j0=Math.round(z/CELL)-MASK/2
  out.fill(0);out[0]=(i0-.5)*CELL;out[1]=(j0-.5)*CELL
  for(const t of tiles){
    const i=Math.round(t.x/CELL)-i0,j=Math.round(t.z/CELL)-j0
    if(t.built&&i>=0&&j>=0&&i<MASK&&j<MASK)out[2+j]+=2**i
  }
  return out
}
export const stands=(mask,x,z)=>{
  const i=Math.floor((x-mask[0])/CELL),j=Math.floor((z-mask[1])/CELL)
  return i>=0&&j>=0&&i<MASK&&j<MASK&&Math.floor(mask[2+j]/2**i)%2===1
}
// Seen from above, the coarse far ground does not meet a built tile's edge: it lies up to some metres higher or lower.
// So high up it dips under that edge by `sink` metres and goes on `under` it for some metres, and no sky shows between
// the two. None of it down on the street. up: the camera's height above the ground.
export const SEAM={sink:3,under:20,from:30,to:60,near:420,far:540}
export const seam=up=>{const k=smooth(SEAM.from,SEAM.to,up);return [SEAM.sink*k,SEAM.under*k]}
// The far ground's triangles round x, z: the cells of each region grid whose middle is within r, as indexes into the
// mesh skyline.js builds (the regions' points one after the other, rows from the north). Writes into out, returns
// how many. The cells in the square `near` metres round x, z are left out (fineGround()).
export function groundIndex(grounds,x,z,r,out,near=0){
  let n=0,first=0
  for(const g of grounds){
    const c0=Math.max(1,Math.ceil((x-r-g.x0)/g.step)),c1=Math.min(g.w-1,Math.floor((x+r-g.x0)/g.step)+1)
    const k0=Math.max(1,Math.ceil((z-r-g.z0)/g.step)),k1=Math.min(g.h-1,Math.floor((z+r-g.z0)/g.step)+1)
    for(let k=k0;k<=k1;k++)for(let c=c0;c<=c1;c++){
      const mx=g.x0+(c-.5)*g.step,mz=g.z0+(k-.5)*g.step
      if((mx-x)**2+(mz-z)**2>r*r||n+6>out.length||Math.abs(mx-x)<near&&Math.abs(mz-z)<near)continue
      const a=first+k*g.w+c,b=a-1,u=a-g.w,v=u-1
      out[n++]=v;out[n++]=b;out[n++]=u;out[n++]=u;out[n++]=b;out[n++]=a
    }
    first+=g.w*g.h
  }
  return n
}
// B1879: near the camera the same surface in cells of a quarter the size. The depth is squeezed at the corners (squeeze()),
// and in a triangle 200 m wide that drew the ground up to 40 m nearer than it is, over the houses before it. Calls
// put(slot, a, wa, b, wb, c, wc) for each finer point: its corners in the mesh and their shares; writes the triangles into
// out from n on, the finer points counted from base. Returns the new n.
export const FINE={near:600,split:4,cells:49}
export function fineGround(grounds,x,z,base,put,out,n){
  const {near,split:s,cells}=FINE
  let first=0,cell=0
  for(const g of grounds){
    const c0=Math.max(1,Math.ceil((x-near-g.x0)/g.step)),c1=Math.min(g.w-1,Math.floor((x+near-g.x0)/g.step)+1)
    const k0=Math.max(1,Math.ceil((z-near-g.z0)/g.step)),k1=Math.min(g.h-1,Math.floor((z+near-g.z0)/g.step)+1)
    for(let k=k0;k<=k1;k++)for(let c=c0;c<=c1;c++){
      const mx=g.x0+(c-.5)*g.step,mz=g.z0+(k-.5)*g.step
      if(!(Math.abs(mx-x)<near&&Math.abs(mz-z)<near)||cell>=cells||n+6*s*s>out.length)continue
      const a=first+k*g.w+c,b=a-1,u=a-g.w,v=u-1,at=cell++*(s+1)**2
      for(let q=0;q<=s;q++)for(let p=0;p<=s;p++){
        const e=p/s,f=q/s
        if(p+q<=s)put(at+q*(s+1)+p,v,1-e-f,u,e,b,f);else put(at+q*(s+1)+p,a,e+f-1,u,1-f,b,1-e)
        if(p&&q){const A=base+at+q*(s+1)+p,B=A-1,U=A-s-1,V=U-1;out[n++]=V;out[n++]=B;out[n++]=U;out[n++]=U;out[n++]=B;out[n++]=A}
      }
    }
    first+=g.w*g.h
  }
  return n
}
// Pick again after the camera moved this far.
export const REPICK=120

// The boxes chosen, far to near, with where their roofs go: calls put(k, base, top, kind) with the metres above its
// ground, kind 0 a box, 1 a gable roof, 2 a point. The nearest get the roofs there are; one too low to see at its
// distance is not drawn and its house stands half way up to the ridge. Returns how many were put.
export const ROOF_ANGLE=.0012
export const standing=(...a)=>finish(standingUp(...a))
export function* standingUp({boxes},list,x,z,level,put){
  const {max,roofs}=budget(level),many=Math.min(max,list.length),near=room(many).subarray(0,many),tops=new Array(many)
  for(let i=0;i<many;i++){const k=list[i],dx=boxes.x[k]-x,dz=boxes.z[k]-z;near[i]=Math.round(Math.sqrt(dx*dx+dz*dz)*1e3)*BITS+k}
  yield
  near.sort() // the nearest first
  let n=0,on=0
  for(let i=0;i<many;i++){
    if(i%128===127&&late())yield
    const k=near[i]%BITS,dist=Math.floor(near[i]/BITS)/1e3,roof=boxes.tone[k]&PITCHED?roofOf({w:boxes.w[k],d:boxes.d[k],h:boxes.h[k],tone:boxes.tone[k]}):null
    if(roof){roof.on=on<roofs&&roof.rise>=ROOF_ANGLE*dist;if(roof.on)on++}
    tops[i]=roof
  }
  for(let i=many-1;i>=0;i--){
    if(i%128===127&&late())yield
    const k=near[i]%BITS,roof=tops[i],h=boxes.h[k]
    put(k,0,!roof?h:roof.on?roof.eaves:roof.eaves+roof.rise/2,0);n++
    if(roof?.on){put(k,roof.eaves,h,roof.point?2:1);n++}
  }
  return n
}

// ---- The haze (skyline.js shader; the same numbers in GLSL below) ----
// B1762: haze only ever grows with distance. The street fog (three.js: smoothstep from near to far, on view depth) goes
// all the way to the sky's colour by its end, and the skyline used to come back out of it behind that end: whatever stood
// just there, a real house or a box, was a hole of sky colour cut into the darker boxes further off, so in rain by day the
// city was gateways and frames. Now a box takes the street fog only up to its own haze for the weather (`base` on a
// clear day, `wet` in a storm, when the fog's end comes in from 365 m to 160 m, weather.js), keeps that and thickens slowly
// from there. zone(): from where the two meet the boxes take over from the real houses, which go on into the
// fog, and by its second distance they have: they take over between the two (turn(), the ground share()), and nothing
// past it is left to stand in front of them (squeeze()).
// The spires and towers (the points) keep more colour (`spire` less haze), so the landmarks still read. The far ground
// (fields, built-up land, sea) is a quiet plane under the boxes: a little hazier than they are (`land` more), all fog
// colour only over the last `edge` share of the distance it is drawn to (budget ground), and not darkened and blued
// (skyline.js; B1715), so no green or dark band lies along the horizon. A box's shade side takes up to `shade` more of
// the haze, so the far boxes sit on that plane instead of hovering dark over it. The aerial haze (aerial.js) comes on top,
// as on the houses.
export const HAZE={base:.2,spire:.13,land:.07,edge:.4,shade:.55,wet:.97,reach:9000,clearFar:365,stormFar:160,taken:.7}
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
// Where smoothstep reaches v, 0-1.
export const unsmooth=v=>.5-Math.sin(Math.asin(1-2*clamp(v))/3)
// (GLSL's smoothstep wants its edges in order, so both write it as one minus the rising one.)
export const thick=(fogFar,base=HAZE.base)=>base+(HAZE.wet-base)*(1-smooth(HAZE.stormFar,HAZE.clearFar,fogFar))
// [from, to]: the metres over which the boxes take over: from where the street fog is as thick as their own haze to
// where it has eaten `taken` of what that left of a real house.
export function zone(fogNear,fogFar){
  const b=thick(fogFar),at=f=>fogNear+(fogFar-fogNear)*unsmooth(f)
  return [at(b),Math.max(at(b)+1,at(1-(1-b)*(1-HAZE.taken)))]
}
// B1838: a whole box takes over at once, by the depth of its middle, `TAKES` of the way into the zone: there its haze and
// the house's fog are still close to each other. It used to come in pixel by pixel over the zone, so a tower block that far
// off stood in dots for as long as one looked at it. Now it fades in over TURN seconds: turn() keeps two views of the
// camera, the last one all boxes were done with and the one they are changing to; the shader (skyTaken) has each box on or
// off for both and mixes them by time. It costs the processor nothing a box, and once the camera stands no box is between.
export const TAKES=.25,TURN=.5,JUMP=40
// view: [x, y, z of the way the camera looks, how far along it a box's middle takes over]. A box at c is over when
// c · way > that. eye: the camera. s: {from, to, at, eye}, to begin with {}. Returns the share of the way from `from` to `to`.
export const viewOf=(eye,way,[from,to])=>[...way,eye[0]*way[0]+eye[1]*way[1]+eye[2]*way[2]+from+(to-from)*TAKES]
export const over=(c,view)=>c[0]*view[0]+c[1]*view[1]+c[2]*view[2]>view[3]
export function turn(s,view,eye,now){
  const jumped=!s.to||Math.hypot(eye[0]-s.eye[0],eye[1]-s.eye[1],eye[2]-s.eye[2])>JUMP
  if(jumped)Object.assign(s,{from:view,to:view,at:now})
  else if(now-s.at>=TURN){s.from=s.to;s.to=view;s.at=now}
  s.eye=eye
  return Math.min(1,(now-s.at)/TURN)
}
// The share of the pixels the far ground in the built tiles has at depth d.
export const share=(d,[from,to])=>smooth(from,to,d)
// kind: 'boxes', 'points' (the spires, a clearer base) or 'ground' (the far land and sea, drawn out to `ground`
// metres round the camera, budget()).
export function haze(d,fogNear,fogFar,kind='boxes',ground=budget(0).ground){
  const [from]=zone(fogNear,fogFar),all=thick(fogFar),b=clamp(all+(kind==='points'?-HAZE.spire*(1-all):kind==='ground'?HAZE.land*(1-all):0))
  const h=Math.min(smooth(fogNear,fogFar,d),b+(1-b)*(1-Math.exp(-3*Math.max(0,d-from)/HAZE.reach)))
  return kind==='ground'?Math.max(h,smooth(ground*(1-HAZE.edge),ground,d)):h
}
// The depth a far box is drawn at: its own up to the zone, beyond it squeezed into the metres up to a little past the
// zone's end. Only the depth changes, not where it is on the screen. It begins `lead` of the zone's length before the
// zone, so a box is already some metres before its own real house when its first pixels show, and before everything the fog has eaten, and the far boxes still cover each other in the right order (skyline.js
// also fills them far to near, for those less than a step of the depth buffer apart). The camera sees 1100 m
// (main.js); this keeps every box well inside that, the TV tower 9 km off too.
export const SQUEEZE={lead:.5,soon:1.5,past:.5,scale:2000}
export function squeeze(d,fogNear,fogFar){
  const [a,to]=zone(fogNear,fogFar),from=a-(to-a)*SQUEEZE.lead,run=d-from,own=to-from
  return run<=0?d:from+own*(1-Math.exp(-run/(SQUEEZE.soon*own)))+SQUEEZE.past*Math.max(0,fogFar-to)*(1-Math.exp(-run/SQUEEZE.scale))
}
// Far off the boxes turn a little bluer and darker than their paint (the air between), before the haze, over
// BLUE_OVER metres past the zone's start.
export const BLUE=[.62,.68,.8],BLUE_OVER=600

// ---- Windows at night ----
// Storeys 3.1 m, windows 3.4 m apart along a wall. The share lit follows the city's homes and offices (night-rules.js
// windowsLit via lit-windows.js), thinned out: far off a tower is a sparse scatter of lights, not a lit lantern.
// B1744: an old house has fewer (`old` of them), smaller and warmer ones.
export const WINDOW={storey:3.1,bay:3.4,lit:.55,old:.6}
export const windowDensity=({home=0,office=0}={})=>clamp(home*.6+office*.35,0,.5)

const f=v=>(+v).toFixed(4)
// B1963: by day too: dark glass, `GLASS_SHARE` of it, over the plaster. The colours are what the near houses' pictures come to on the
// average (linear): red tiles with the shade between them, a pane with its bars.
export const RED=[.40,.075,.035],ROCK=[.36,.29,.19],GLASS=[.05,.065,.085],GLASS_SHARE=.8,OLD_WINDOW={storey:3.3,bay:2.9}
// skyCell: a wall's place in bays and storeys. skyPane: how much of the pixel is window, 0-1: the pane's edges are as soft as a pixel is
// wide, and where a bay is hardly a pixel wide the wall takes the windows' mean, so nothing flickers.
export const panes=`
vec2 skyCell(vec3 face){return face.xy/mix(vec2(${f(WINDOW.bay)},${f(WINDOW.storey)}),vec2(${f(OLD_WINDOW.bay)},${f(OLD_WINDOW.storey)}),step(1.5,face.z));}
float skyBand(float v,float a,float b,float w){return clamp((min(v+w*.5,b)-max(v-w*.5,a))/w,0.,1.);}
float skyPane(vec3 face){
  float old=step(1.5,face.z);vec2 cell=skyCell(face),v=fract(cell),w=max(fwidth(cell),vec2(1e-3)),x=mix(vec2(.22,.78),vec2(.33,.67),old),y=mix(vec2(.3,.78),vec2(.26,.74),old);
  float sharp=skyBand(v.x,x.x,x.y,w.x)*skyBand(v.y,y.x,y.y,w.y),mean=(x.y-x.x)*(y.y-y.x);
  return mix(sharp,mean,smoothstep(.45,.95,max(w.x,w.y)));
}`
export const glsl=`
uniform vec2 skyZone; // zone()
uniform vec4 skyFrom,skyTo;uniform float skyTurn; // turn()
float skyTaken(vec3 c){return mix(step(skyFrom.w,dot(c,skyFrom.xyz)),step(skyTo.w,dot(c,skyTo.xyz)),skyTurn);}
float skyHaze(float d,float fogNear,float fogFar,float more,float ground){ // more: of what the haze leaves; ground: the far ground's reach, or 0
  float b=${f(HAZE.base)}+${f(HAZE.wet-HAZE.base)}*(1.-smoothstep(${f(HAZE.stormFar)},${f(HAZE.clearFar)},fogFar));
  b=clamp(b+more*(1.-b),0.,1.);
  float h=min(smoothstep(fogNear,fogFar,d),b+(1.-b)*(1.-exp(-3.*max(0.,d-skyZone.x)/${f(HAZE.reach)})));
  return ground>0.?max(h,smoothstep(ground*${f(1-HAZE.edge)},ground,d)):h;
}
float skySqueeze(float d,float fogFar){
  float from=skyZone.x-(skyZone.y-skyZone.x)*${f(SQUEEZE.lead)},run=d-from,own=skyZone.y-from;
  return run<=0.?d:from+own*(1.-exp(-run/(${f(SQUEEZE.soon)}*own)))+${f(SQUEEZE.past)}*max(0.,fogFar-skyZone.y)*(1.-exp(-run/${f(SQUEEZE.scale)}));
}
uniform vec2 skyOrigin;uniform vec4 skyRowsA,skyRowsB; // standingTiles()
float skyStands(vec2 at){ // 1. where a built tile is
  vec2 c=floor((at-skyOrigin)/${f(CELL)});
  if(any(lessThan(c,vec2(0.)))||any(greaterThan(c,vec2(${f(MASK-1)}))))return 0.;
  vec4 four=c.y<3.5?skyRowsA:skyRowsB;float k=c.y<3.5?c.y:c.y-4.;
  float row=k<.5?four.x:k<1.5?four.y:k<2.5?four.z:four.w;
  return mod(floor(row/exp2(c.x)+.001),2.);
}
float skyHash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
`
