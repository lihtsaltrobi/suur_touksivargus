// B2432: the rain and the snow as the graphics card moves them (weather-paint.js rainMaterial, rain.js): every drop is a still list entry, where it is
// follows from the shared clock, so nothing is written for it each picture. Pure.
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
// Three rooms round the eye, one within the other, `side` metres wide and `high`: near by a few drops, far off a fine curtain. All three repeat within SPAN.
// long: how long a streak is for its speed, wide: metres, light: how much of it one sees, share: of all drops.
export const SPAN=40
export const ROOMS=[{side:10,high:10,long:1.5,wide:.0045,light:.75,share:.05},{side:20,high:10,long:1.1,wide:.006,light:.8,share:.2},{side:40,high:20,long:.85,wide:.009,light:.85,share:.75}]
// The snow's rooms: smaller, so the same list lies thicker round the eye; farther off a flake is less than a pixel. (Each goes a whole number of times into SPAN.)
export const SNOW=[{side:8,high:10},{side:SPAN/3,high:10},{side:20,high:10}]
// How much of a room lies under the eye.
export const BELOW=.35
// How many there are in the heaviest rain, by the graphics tier (quality.js level 0-4): fewer on a slow device and on a phone.
export const MOST=[6000,4500,3000,1900,1200]
// Metres a second down; flakes: how large they are, metres: many small ones, few large.
export const FALL={rain:19,snow:1.9},FLAKE=[.007,.022]
// How much of a second the eye holds on to a drop: its streak. In driving the rain comes to meet one.
export const HOLD=1/26,FASTEST=32
function seeded(s){return()=>{s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// The drops, mixed so that any beginning of the list is a thinner rain of the same kind: each x, y, z in its room (0-1), the room, its rank (0-1: how hard
// it must rain for it to be there).
export function drops(n=MOST[0]){
  const rand=seeded(2433),out=[],got=ROOMS.map(()=>0)
  for(let i=0;i<n;i++){
    let room=0;for(let k=1;k<ROOMS.length;k++)if(ROOMS[k].share*(i+1)-got[k]>ROOMS[room].share*(i+1)-got[room])room=k
    got[room]++;out.push({x:rand(),y:rand(),z:rand(),room,rank:(i+.5)/n})
  }
  return out
}
// How much of the list falls at rain 0-1 on a tier: as a share of the whole list; the rest is not even asked for. A light rain is thin but there.
export const amountOf=(rain,level=0)=>rain>.01?(.16+.84*clamp(rain)**.8)*smooth(.01,.12,rain)*MOST[clamp(Math.trunc(level)||0,0,4)]/MOST[0]:0
// A drop seems to come in over this much of the list, so that the rain swells and dies away smoothly.
export const EASE=.06
// Where a drop is from the eye at a moment: the shader's own sum (weather-paint.js), for the tests. eye: x, y, z; fallen: metres since the clock began;
// lean: metres to the side for each down.
const fract=v=>v-Math.floor(v)
export function placeOf(d,eye,fallen,lean={x:0,z:0}){
  const {side:L,high:H}=ROOMS[d.room],q=d.y-(fallen+eye.y)/H,n=Math.floor(q),up=(q-n-BELOW)*H
  const x=(fract(fract(d.x+n*.618034)-eye.x/L)-.5)*L-lean.x*up,z=(fract(fract(d.z+n*.381966)-eye.z/L)-.5)*L-lean.z*up
  return {x:eye.x+x,y:eye.y+up,z:eye.z+z}
}
// Whether the roof's grid (roof-rules.js) hides it: its foot is under the top of what stands there.
export const under=(top,y)=>y<top-.02

// ---- The drips: from the edge of a roof, a canopy or a bridge, while it rains and for about a minute after.
export const DRIPS=96,DRY=70,REACH=14,HIGH=26
// How much they drip, 0-1: rainAt(seconds) is the shared forecast's rain.
export function dripping(rainAt,seconds){
  let most=0
  for(let k=0;k<=7;k++)most=Math.max(most,rainAt(seconds-k*DRY/7)*(1-k/7.5))
  return smooth(0,.25,most)
}
// The edges in a grid of the tops overhead (roof-rules.js): half-metre cells in the open whose neighbour is at least 2 m higher and covered. Which of them drips follows
// from the place alone. out: list of {x, z, top, seed}, the same records again.
const some=(a,b)=>{let t=Math.imul(a*73856093^b*19349663,0x5bd1e995);t^=t>>>13;t=Math.imul(t,0x2c1b3c6d);return((t^t>>>15)>>>0)/4294967296}
export function edges(g,{cell,cells},eye,ground,out=[]){
  let n=0
  const i0=Math.max(1,Math.floor((eye.x-REACH-g.x0)/cell)),i1=Math.min(cells-2,Math.ceil((eye.x+REACH-g.x0)/cell)),j0=Math.max(1,Math.floor((eye.z-REACH-g.z0)/cell)),j1=Math.min(cells-2,Math.ceil((eye.z+REACH-g.z0)/cell))
  const wx=Math.round(g.x0/cell),wz=Math.round(g.z0/cell)
  for(let j=j0;j<=j1&&n<DRIPS;j++)for(let i=i0;i<=i1&&n<DRIPS;i++){
    const k=j*cells+i,here=g.top[k]
    const seed=some(wx+i,wz+j);if(seed>.55)continue
    const a=g.top[k-1],b=g.top[k+1],c=g.top[k-cells],d=g.top[k+cells],top=Math.max(a,b,c,d)
    if(!(top>-1e4)||here>top-2)continue
    const x=g.x0+(i+.5+(top===a?-.35:top===b?.35:0))*cell,z=g.z0+(j+.5+(top===a||top===b?0:top===c?-.35:.35))*cell,low=Math.max(here,ground(x,z))
    if(!(top-low>2&&top-low<HIGH))continue
    const o=out[n]??(out[n]={});n++;o.x=x;o.z=z;o.top=top;o.low=low;o.seed=seed/.55
  }
  out.length=n;return out
}
