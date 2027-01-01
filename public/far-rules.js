// B2422: the far country level: what of Estonia is seen from some hundred metres to some kilometres off where there is no file of the middle level
// (middle-rules.js). Here: the packed country (server/far.bin, made by tools/pack-far.mjs) and the numbers of one block of it. far-make-rules.js
// makes of a block what middle.js draws. docs/far-country.md tells the whole.
//
// A block is 8 x 8 tiles (2400 m): the heights every 50 m, what covers the ground every 20 m (two of the land cover's cells, landcover-rules.js), the
// carriageways as lines and each house as a box: where it stands, how long, wide and high it is and how it is turned.
import {TILE} from './middle-rules.js'
import {DATUM} from './skyline-rules.js'
export const TILES=8,SIZE=TILES*TILE,STEP=50,POINTS=SIZE/STEP+1,CELL=20,CELLS=SIZE/CELL
// Classes of the cover beside those of landcover-rules.js: a row of trees or one alone, and water.
export const TREES=10,WATER=11
export const westOf=a=>a*SIZE-TILE/2,blockOf=v=>Math.floor((v+TILE/2)/SIZE)
export const LIFT=.4,GRAIN=.5 // metres: a step of the heights, and of a road's or a house's place
export const TURN=64 // steps of a house's turn in a quarter of the round
// What a house's roof is: flat, or two slopes of the near houses' red, green or dark strip (facade-walls.js architecture).
export const ROOF=[0,14,15,7]
export const FORMAT=1

// Each number goes as a row of yes and no, each yes as dear as it is rare at that place so far (an adaptive range coder, as LZMA's): a block is a third
// smaller than its plain numbers packed by brotli, and that decides here: all of Estonia has to fit in git.
const HALF=1024,ONE=2048,RATE=4,TOP=2**24
// One of the two ways: bit(chances, which, value) says the value, and when reading ignores the one given.
function writing(){
  let out=new Uint8Array(8192),n=0,low=0,range=2**32-1,kept=0,more=0,first=true
  const byte=v=>{if(n===out.length){const b=new Uint8Array(n*2);b.set(out);out=b}out[n++]=v}
  function carry(){
    if(low<0xff000000||low>=2**32){
      const c=low>=2**32?1:0;if(!first)byte(kept+c&255);first=false
      for(;more;more--)byte(255+c&255)
      kept=Math.floor(low/TOP)&255
    }else more++
    low=low%TOP*256
  }
  return {
    bit(p,k,v){
      const edge=Math.floor(range/ONE)*p[k]
      if(v){low+=edge;range-=edge;p[k]-=p[k]>>RATE}else{range=edge;p[k]+=ONE-p[k]>>RATE}
      while(range<TOP){range*=256;carry()}
      return v
    },
    get done(){for(let k=0;k<5;k++)carry();return out.slice(0,n)},
  }
}
function reading(a){
  let n=0,range=2**32-1,code=0
  const byte=()=>{if(n>a.length+4)throw Error('a country block cut short');return a[n++]||0}
  for(let k=0;k<4;k++)code=code*256+byte()
  return {bit(p,k){
    const edge=Math.floor(range/ONE)*p[k];let v
    if(code<edge){range=edge;p[k]+=ONE-p[k]>>RATE;v=0}else{code-=edge;range-=edge;p[k]-=p[k]>>RATE;v=1}
    while(range<TOP){range*=256;code=code*256+byte()}
    return v
  }}
}
const chances=n=>new Uint16Array(n).fill(HALF)
// Whole numbers from 0 in a row of their own: first how many bits it has, then those.
function numbers(c,rooms=1){
  const long=chances(rooms*32),bits=chances(32*8),flat=chances(1),sign=chances(rooms)
  const many=(v=0,room=0)=>{
    v++;let n=0;while(c.bit(long,room*32+n,+(v>>n+1>0)))n++
    let out=1;for(let k=n-1;k>=0;k--){const deep=n-1-k;let b=v>>k&1;if(deep<3)b=c.bit(bits,n*8+(deep?out&(1<<deep)-1|1<<deep:0),b);else{b=c.bit(flat,0,b);flat[0]=HALF}out=out*2+b}
    return out-1
  }
  return {many,way:(v=0,room=0)=>{const n=many(Math.abs(v),room);return n&&c.bit(sign,room,+(v<0))?-n:n}}
}
// What a height is taken to be from those before it: the plane through three of them.
const guess=(h,i,j)=>i&&j?h[j*POINTS+i-1]+h[(j-1)*POINTS+i]-h[(j-1)*POINTS+i-1]:i?h[j*POINTS+i-1]:j?h[(j-1)*POINTS+i]:0
// The block's numbers {heights: POINTS² in steps of LIFT, cover: CELLS², roads: [{width, surface, bridge, line: [[x, z]] in steps of GRAIN from the
// block's north west corner}], houses: [[x, z, long, wide (steps of GRAIN), turn, high (steps of .5 m), its wall's strip, its roof (ROOF)]]} one after the other, written or read: the same way.
function through(c,d){
  const {heights:h,cover,roads,houses}=d,lifts=numbers(c,8),off=new Uint8Array(POINTS*POINTS)
  for(let j=0;j<POINTS;j++)for(let i=0;i<POINTS;i++){
    const k=j*POINTS+i,g=guess(h,i,j),near=(i?off[k-1]:0)+(j?off[k-POINTS]:0)+(i<POINTS-1&&j?off[k-POINTS+1]:0),v=lifts.way(h[k]-g,near>11?7:near>7?6:near>4?5:near)
    h[k]=g+v;off[k]=Math.min(20,Math.abs(v))
  }
  const same=chances(64),west=chances(16),kind=chances(16*16),at=(i,j)=>i<0||j<0||i>=CELLS?255:cover[j*CELLS+i]
  for(let j=0;j<CELLS;j++)for(let i=0;i<CELLS;i++){
    const k=j*CELLS+i,own=cover[k],n=at(i,j-1),w=at(i-1,j),nw=at(i-1,j-1),ne=at(i+1,j-1),nn=j>1?at(i,j-2):255,ww=at(i-2,j)
    if(j&&c.bit(same,+(n===w)|(n===nw)<<1|(n===ne)<<2|(n===nn)<<3|(w===ww)<<4|(i>1&&at(i-2,j-1)===w)<<5,+(own===n))){cover[k]=n;continue}
    if(i&&w!==n&&c.bit(west,+(w===nw)|(w===ww)<<1|(n===ne)<<2|(nw===n)<<3,+(own===w))){cover[k]=w;continue}
    let node=1;for(let q=3;q>=0;q--)node=node*2+c.bit(kind,(j?n:0)*16+node,own>>q&1)
    cover[k]=node-16
  }
  const sizes=numbers(c),widths=numbers(c),looks=numbers(c),steps=numbers(c,4);let x=0,z=0
  roads.length=sizes.many(roads.length)
  for(let k=0;k<roads.length;k++){
    const r=roads[k]||={},far=r.line;r.width=widths.many(r.width*2)/2;const v=looks.many(r.surface*2+(r.bridge?1:0));r.surface=v>>1;r.bridge=!!(v&1)
    const n=sizes.many(far?.length);r.line=far||Array(n)
    for(let q=0;q<n;q++){const p=r.line[q]||=[];p[0]=x+=steps.way(p[0]-x,q?0:1);p[1]=z+=steps.way(p[1]-z,q?2:3)}
  }
  const places=numbers(c,2),rest=[0,1,2,3,4,5].map(()=>numbers(c))
  houses.length=sizes.many(houses.length);x=z=0
  for(let k=0;k<houses.length;k++){
    const q=houses[k]||=[];q[0]=x+=places.way(q[0]-x,0);q[1]=z+=places.way(q[1]-z,1)
    for(let i=0;i<6;i++)q[2+i]=rest[i].many(q[2+i])
  }
  return d
}
export function pack(d){const c=writing();through(c,d);const a=c.done,out=new Uint8Array(a.length+1);out[0]=FORMAT;out.set(a,1);return out}
// The same in metres, places in the world and heights from the game's zero: a, b is the block.
export function unpack(bytes,a,b){
  if(bytes[0]!==FORMAT)throw Error('not a country block')
  const x0=westOf(a),z0=westOf(b),d=through(reading(bytes.subarray(1)),{heights:new Int32Array(POINTS*POINTS),cover:new Uint8Array(CELLS*CELLS),roads:[],houses:[]})
  return {a,b,x0,z0,heights:Float32Array.from(d.heights,v=>v*LIFT-DATUM),cover:d.cover,roads:d.roads.map(r=>({...r,line:r.line.map(([x,z])=>[x0+x*GRAIN,z0+z*GRAIN])})),
    houses:d.houses.map(([x,z,long,wide,turn,high,wall,roof])=>({wall,roof,x:x0+x*GRAIN,z:z0+z*GRAIN,long:long*GRAIN,wide:wide*GRAIN,turn:turn/TURN*Math.PI/2,high:high/2}))}
}
// Which blocks there are: a bit for each of `wide` x `tall` from a0, b0, row by row, as text.
export function marks({a0,b0,wide,tall,bits}){
  const raw=atob(bits)
  return (a,b)=>{const i=a-a0,j=b-b0,k=j*wide+i;return i>=0&&j>=0&&i<wide&&j<tall&&!!(raw.charCodeAt(k>>3)>>(k&7)&1)}
}
// How far each level stands in the country, by the graphics tier, in metres from the camera, height too: from the ground (up to `low` metres) and from the air.
export const REACH={low:60,ground:[[900,3600],[900,3600],[800,2700],[600,1800]],air:[[1300,4000],[1300,4000],[1000,3000],[800,2400]]}
export const reachOf=(up,quality=0)=>(up>REACH.low?REACH.air:REACH.ground)[Math.max(0,Math.min(3,quality))]
// The ground that one file of the middle level covers is a quarter of a block: which block and which quarter of it the file a, b is.
export const quarterOf=(a,b)=>[a>>1,b>>1,(a&1)+2*(b&1)]
