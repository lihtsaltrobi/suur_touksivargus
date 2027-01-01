// B2154: the middle level of the city, between the full tiles round the player (city.js) and the skyline's boxes far off
// (skyline.js): the ground with its streets, water and green, every house with its own outline, height, roof and paint, the trees. Made beforehand
// from the full tiles themselves (tools/pack-middle.mjs), so a place looks the same when its full tile takes over. Pure rules here:
// the file, which squares are wanted and which stand. middle.js draws them.
//
// A square of level 0 is 2 x 2 tiles (600 m), four of them in a file; one of level 1 is 4 x 4 tiles (1200 m), alone in its file: so a file is always 4 x 4 tiles.
// Its numbers go to the graphics card as they are in the file (little endian): no loop over them in play.
export const TILE=300,FILE=4,VERSION=1
export const LEVELS=[{tiles:2,texels:64},{tiles:4,texels:24}] // texels: of the ground's picture, along a tile
// Metres that a packed number of 1 stands for: positions are int16, 2 cm a step, from the square's middle.
export const REACH=655.34
// How often a wall's texture may repeat along it, for the packed u.
export const TURNS=64
// The parts of a square: [name, attributes [name, components, type, normalised]]. All in one buffer each, one after the other.
export const PARTS={
  // tint.w: 1 the ground, in its picture's colours; 0 a road, in its own (light, not sRGB, as all of these colours).
  ground:[['position',4,Int16Array,true],['normal',4,Int8Array,true],['tint',4,Uint8Array,true]],
  // wall: along it and up it (level 0: turns of its picture, storeys; level 1: metres) by TURNS, the number of its lowest storey for the windows
  // (lit-windows.js; each storey over it one more) by ROOMS, its kind by KINDS: a strip of the walls' picture, PLAIN or FLAT.
  // house: its house's middle and floor: as a whole it comes and goes. No normals: a wall is lit by the way it faces (flatShading), as in a full tile.
  houses:[['position',4,Int16Array,true],['tint',4,Uint8Array,true],['wall',4,Int16Array,true],['house',4,Int8Array,true]],
  // tree: where it stands, how high it is; crown: its colour, and how wide by WIDE, half of the number for one that keeps its needles.
  trees:[['tree',4,Int16Array,true],['crown',4,Uint8Array,true]],
}
export const ROOMS=2048,STOREYS=900,KINDS=128,FLAT=127,PLAIN=126,WIDE=12.7
const HEAD=14,align=n=>n+3&~3
export const fileOf=(i,j)=>[Math.floor(i/FILE),Math.floor(j/FILE)]
export const nameOf=(level,a,b)=>`${level}/${a}_${b}`
// The ground of a square is a grid of so many cells along a tile, with a hem that hangs from its edge.
export const CELLS=[16,4]
// The corners in the order they are drawn, but for what follows a pattern anyway: that is not in the file (it would be a sixth of it). grid: the ground's
// cells and its hem, whose corners come first, row by row, then two more under each edge of the hem; many: walls, each four corners, foot and top.
export function gridIndex(level,put){
  const n=LEVELS[level].tiles*CELLS[level],line=n+1;let next=line*line
  for(let j=1;j<line;j++)for(let i=1;i<line;i++){const d=j*line+i,c=d-1,b=d-line,a=b-1;put(a);put(c);put(b);put(b);put(c);put(d)}
  const hem=(a,b)=>{const c=next++,d=next++;put(a);put(b);put(c);put(c);put(b);put(d)}
  for(let k=1;k<line;k++){hem(k,k-1);hem(n*line+k-1,n*line+k);hem((k-1)*line,k*line);hem(k*line+n,(k-1)*line+n)}
}
export const gridCount=level=>{const n=LEVELS[level].tiles*CELLS[level];return 6*(n*n+4*n)}
export const gridCorners=level=>{const n=LEVELS[level].tiles*CELLS[level];return (n+1)**2+8*n}
// All of them: what the graphics card gets. A square's worth is a tenth of a millisecond.
export function indexes(s,part){
  const {index:rest,pattern,count}=s[part],grid=part==='ground',more=!pattern?0:grid?gridCount(s.level):pattern*6
  const out=new (count>65535?Uint32Array:Uint16Array)(more+rest.length);let k=0
  if(pattern&&grid)gridIndex(s.level,v=>{out[k++]=v})
  else for(let q=0,i=0;q<pattern;q++,i+=4){out[k++]=i;out[k++]=i+2;out[k++]=i+1;out[k++]=i+1;out[k++]=i+2;out[k++]=i+3}
  out.set(rest,more)
  return out
}
// The middle of the square a, b of a level.
export const middleOf=(level,a,b)=>{const n=LEVELS[level].tiles;return [(a*n+(n-1)/2)*TILE,(b*n+(n-1)/2)*TILE]}
const MAGIC=0x4d494431 // MID1
// The files' number, raised by hand (docs/middle-level.md says when): made anew they are then all another set. OLDEST: the first one that decode()
// still reads; it follows FORMAT only when the bytes themselves mean something else. Files of a number between them are used, however old.
export const FORMAT=1,OLDEST=1
export const readable=format=>Number.isInteger(format)&&format>=OLDEST&&format<=FORMAT
// squares: [{x, z, y (its middle), low, high (of all in it, from y), picture (RGBA bytes), size, ground:{index, pattern, position, …}, houses:{…}, trees:{…}}]. pattern: indexes()
export function encode(level,squares){
  let n=16+squares.length*HEAD*4
  const lay=squares.map(s=>{
    const at=[],put=a=>{at.push([n,a]);n+=align(a.byteLength)}
    put(s.picture)
    for(const [part,list] of Object.entries(PARTS)){
      for(const [name] of list)put(s[part][name])
      if(part!=='trees')put(s[part].index)
    }
    return at
  })
  const out=new Uint8Array(n),v=new DataView(out.buffer)
  v.setUint32(0,MAGIC);v.setUint32(4,VERSION,true);v.setUint32(8,level,true);v.setUint32(12,squares.length,true)
  squares.forEach((s,k)=>{
    const o=16+k*HEAD*4,count=(part,name,c)=>s[part][name].length/c
    ;[s.x,s.z].forEach((q,i)=>v.setInt32(o+i*4,Math.round(q),true));[s.y,s.low,s.high].forEach((q,i)=>v.setFloat32(o+8+i*4,q,true))
    ;[s.size,count('ground','position',4),s.ground.index.length,count('houses','position',4),s.houses.index.length,count('trees','tree',4),+(s.houses.index instanceof Uint32Array),s.ground.pattern,s.houses.pattern].forEach((q,i)=>v.setUint32(o+20+i*4,q,true))
    for(const [at,a] of lay[k])out.set(new Uint8Array(a.buffer,a.byteOffset,a.byteLength),at)
  })
  return out
}
// The squares of a file, their arrays views of its own bytes.
export function decode(buffer){
  const v=new DataView(buffer)
  if(buffer.byteLength<16||v.getUint32(0)!==MAGIC||v.getUint32(4,true)!==VERSION)throw Error('not a middle file')
  const level=v.getUint32(8,true),count=v.getUint32(12,true),squares=[]
  let n=16+count*HEAD*4
  const take=(Type,length)=>{const a=new Type(buffer,n,length);n+=align(a.byteLength);return a}
  for(let k=0;k<count;k++){
    const o=16+k*HEAD*4,[size,gv,gi,hv,hi,trees,wide,grid,walls]=Array.from({length:9},(_,i)=>v.getUint32(o+20+i*4,true))
    const s={level,x:v.getInt32(o,true),z:v.getInt32(o+4,true),y:v.getFloat32(o+8,true),low:v.getFloat32(o+12,true),high:v.getFloat32(o+16,true),size,picture:take(Uint8Array,size*size*4)}
    for(const [part,list] of Object.entries(PARTS)){
      const many=part==='ground'?gv:part==='houses'?hv:trees;s[part]={count:many,pattern:part==='ground'?grid:part==='houses'?walls:0}
      for(const [name,c,Type] of list)s[part][name]=take(Type,many*c)
      if(part!=='trees')s[part].index=take(part==='houses'&&wide?Uint32Array:Uint16Array,part==='ground'?gi:hi)
    }
    squares.push(s)
  }
  if(n!==buffer.byteLength)throw Error('a middle file cut short')
  return {level,squares}
}

// ---- Which squares ----
// How far each level is seen, by the graphics tier (quality.js, 0 the sharpest): metres from the camera, height too. Past the last the skyline's boxes stand.
export const FAR=[[1300,4000],[1300,4000],[1000,3000],[800,2400]]
// B2422: 'ground' for one who is awake on the ground only: what is further off is a line of roofs there, and the boxes do.
export const LOW=[800,2000]
export const farOf=(quality=0)=>Array.isArray(quality)?quality:quality==='ground'?LOW:FAR[Math.max(0,Math.min(FAR.length-1,quality))]
// Asked for so many seconds before one gets there; let go so many metres past where it is not seen any more; so many files at once.
export const AHEAD=7,GONE=900,ATONCE=4
// Not in a street with houses on both sides: from there they hide all of it. Once up it stays till one is well down.
// B2422: but on the ground too where the view is open (open: of RAYS ways round one, how many run `sight` metres past no house).
export const AWAKE={up:25,speed:40,open:10,shut:6}
export const awake=(up,speed,was=false,open=0)=>{const k=was?.5:1;return up>=AWAKE.up*k||speed>=AWAKE.speed*k||open>=(was?AWAKE.shut+1:AWAKE.open)}
// Two ways are looked along each time, so that all have been in some two seconds, each time in another part of the round. solids: the houses (shapes.js);
// y: the eye. One whose top is seen under `over` metres higher for each metre of distance hides nothing worth it.
export const RAYS=24,OPEN={sight:300,over:.012,stride:7}
export const rayOf=k=>{const a=k*OPEN.stride%RAYS/RAYS*Math.PI*2;return [Math.sin(a),Math.cos(a)]}
export function freeWay(solids,x,y,z,dx,dz,most=OPEN.sight){
  for(let i=0;i<solids.length;i++){
    const b=solids[i];if(!(b.h>y))continue
    let u0,u1,v0,v1,du=dx,dv=dz // the box, and the way, as seen from the eye along the box's own sides
    if(b.line){u0=b.minX-x;u1=b.maxX-x;v0=b.minZ-z;v1=b.maxZ-z}
    else{const ox=b.x-x,oz=b.z-z,u=ox*b.c-oz*b.s,v=oz*b.c+ox*b.s;u0=u-b.w/2;u1=u+b.w/2;v0=v-b.d/2;v1=v+b.d/2;du=dx*b.c-dz*b.s;dv=dz*b.c+dx*b.s}
    let from=0,to=most
    if(Math.abs(du)<1e-9){if(u0>0||u1<0)continue}else{const a=u0/du,c=u1/du;from=Math.max(from,Math.min(a,c));to=Math.min(to,Math.max(a,c))}
    if(Math.abs(dv)<1e-9){if(v0>0||v1<0)continue}else{const a=v0/dv,c=v1/dv;from=Math.max(from,Math.min(a,c));to=Math.min(to,Math.max(a,c))}
    if(from<=to&&b.h>y+from*OPEN.over)return false
  }
  return true
}
// Metres from x, z to the square of `size` metres whose middle is a, b; 0 in it.
export const gapTo=(x,z,a,b,size)=>Math.hypot(Math.max(0,Math.abs(x-a)-size/2),Math.max(0,Math.abs(z-b)-size/2))
const SIDE=FILE*TILE,fileMiddle=(a,n=1)=>(a*FILE*n+(FILE*n-1)/2)*TILE // n: of so many files along (B2422: a block of the far country level has two)
// In how many seconds a file comes within `most` metres, 0 now; and how far off it is then. null: not in the next AHEAD.
function meets(at,v,a,b,most,n=1){
  const steps=Math.hypot(v.x,v.z)>5||v.y<-2?4:0
  for(let s=0;s<=steps;s++){
    const t=AHEAD*s/(steps||1),up=Math.max(0,at.up+v.y*t),gap=gapTo(at.x+v.x*t,at.z+v.z*t,fileMiddle(a,n),fileMiddle(b,n),SIDE*n)
    if(Math.hypot(gap,up)<most)return [t,gap]
  }
  return null
}
// The files wanted now or soon, the most pressing first: [[level, a, b, seconds until it is seen (0: now)]]. at: the camera {x, z, up}; v: its velocity
// {x, y, z}: on the way down the squares below come within reach, and with them the finer level. has(level, a, b): whether there is such a file.
// quality: the tier, or the reach of each level itself; wide: how many files' width one is at each level.
export function wanted(at,v,quality,has=()=>true,wide=[1,1]){
  const far=farOf(quality),out=[]
  for(let level=0;level<LEVELS.length;level++){
    const most=far[level],n=wide[level],[i0,j0]=[0,1].map(k=>Math.floor(((k?Math.min(at.z,at.z+v.z*AHEAD):Math.min(at.x,at.x+v.x*AHEAD))-most)/SIDE/n)-1),[i1,j1]=[0,1].map(k=>Math.floor(((k?Math.max(at.z,at.z+v.z*AHEAD):Math.max(at.x,at.x+v.x*AHEAD))+most)/SIDE/n)+1)
    for(let b=j0;b<=j1;b++)for(let a=i0;a<=i1;a++){
      if(!has(level,a,b))continue
      const when=meets(at,v,a,b,most,n)
      if(when)out.push([level,a,b,...when])
    }
  }
  // What is seen now before what comes; of these the coarse level first: it covers all, and nothing is a hole.
  return out.sort((p,q)=>p[3]-q[3]||q[0]-p[0]||p[4]-q[4]).map(([level,a,b,t])=>[level,a,b,t])
}
// Whether a file that is there may go again: not one that was fetched ahead, or it would be fetched over and over.
export const spare=(at,v,quality,level,a,b,wide=1)=>!meets(at,v,a,b,farOf(quality)[level]+GONE,wide)

// ---- Who draws what ----
// For each 600 m of ground two shares of the pixels: x that level 0 has, y that level 0 or 1 has; the skyline has the rest. All three go by the same number of
// a pixel (fade-art.js noise), so each pixel shows one of them, whatever comes or goes: no hole and nothing twice. In a picture of SHARES x SHARES that
// goes round every 19 km. The full tiles take their share by skyline-rules.js (standingTiles, zone), as from the boxes.
export const SHARES=32,CELL=LEVELS[0].tiles*TILE,FADE=.6
export const cellOf=v=>Math.floor((v+TILE/2)/CELL)
export const slot=(a,b)=>((b%SHARES+SHARES)%SHARES*SHARES+(a%SHARES+SHARES)%SHARES)*2
// One step of the shares, dt seconds: now and to are Float32Array(SHARES² · 2). Whether any changed.
export function fade(now,to,dt){
  const most=dt/FADE;let moved=false
  for(let k=0;k<now.length;k++){const d=to[k]-now[k];if(!d)continue;now[k]=Math.abs(d)<=most?to[k]:now[k]+Math.sign(d)*most;moved=true}
  return moved
}
// What the shares go to: ready(level, a, b) says whether the square is there and on the card. A square may stand a tenth further off than one comes, so
// it does not flicker at the edge. reach(a, b): the reach of each level at that 600 m, where it is not all of one kind (B2422).
export function aims(at,quality,ready,to,reach=null){
  let far=farOf(quality);const ca=cellOf(at.x),cb=cellOf(at.z),r=Math.min(SHARES/2-1,Math.ceil((reach?4000:far.at(-1))*1.1/CELL)+1),n=LEVELS[1].tiles/LEVELS[0].tiles
  const was=Float32Array.from(to)
  to.fill(0)
  for(let b=cb-r;b<=cb+r;b++)for(let a=ca-r;a<=ca+r;a++){
    const [mx,mz]=middleOf(0,a,b),d=Math.hypot(gapTo(at.x,at.z,mx,mz,CELL),at.up),k=slot(a,b);if(reach)far=reach(a,b)
    const near=d<far[0]*(was[k]?1.1:1)&&ready(0,a,b),mid=d<far[1]*(was[k+1]?1.1:1)&&ready(1,Math.floor(a/n),Math.floor(b/n))
    to[k]=near?1:0;to[k+1]=near||mid?1:0
  }
  return to
}
// GLSL: the shares at a place, from the picture midShares.
export const sharesGLSL=`uniform sampler2D midShares;
vec2 midShare(vec2 at){return textureLod(midShares,(floor((at+${TILE/2}.)/${CELL}.)+.5)/${SHARES}.,0.).rg;}
`

// ---- The full tiles ----
// Three rules by height. On the ground and up to `low` metres all of them as without the middle level. Above that only those that come within reach of
// one's way: fullReach() metres to either side of it. And high up and fast none at all, fullWanted().
// High up and fast they are not built at all: they would be behind before they stand, and from there the middle level is the same picture. up: metres
// above the ground, v: the camera's velocity. What counts is where one will be in a few seconds, so with the nose down they are built where it leads.
export const FULL={up:260,fast:90,soon:6}
export function fullWanted(up,v,was=true){
  const k=was?1.15:1,then=up+Math.min(0,v.y)*FULL.soon
  return then<(Math.hypot(v.x,v.z)>FULL.fast*k?FULL.up*.35:FULL.up)*k
}
// How far beside the way a full tile is still wanted, in metres along the ground: Infinity: all of them, as on the ground; -1: none. was: the answer before.
// near: from this far off, through the air, the middle level is the same picture; so the higher, the fewer. least: that distance at `fast` m/s, where a tile
// is passed in three seconds; from `slow` m/s on it goes down evenly. body: always the tile under one and those the way leads over, for the walls, the
// people and a landing. With the nose down the height that counts is the one in a few seconds, so all of them are asked for before one is down.
export const REACHES={low:40,near:150,least:60,slow:18,fast:90,body:30}
export function fullReach(up,v,was=Infinity){
  if(!fullWanted(up,v,was>=0))return -1
  const R=REACHES,then=Math.max(0,up+Math.min(0,v.y)*FULL.soon)
  if(then<R.low*(was<Infinity?.7:1))return Infinity
  const far=R.near+(R.least-R.near)*Math.min(1,Math.max(0,(Math.hypot(v.x,v.z)-R.slow)/(R.fast-R.slow)))
  return Math.max(R.body,Math.sqrt(Math.max(0,far*far-then*then)))
}
