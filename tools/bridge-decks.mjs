// B1606: pure helpers for tools/fetch-bridge-decks.mjs. A town's OSM bridges over water get a deck line in the
// grades.json format (server/bridge-decks.json): the Land Board's surface model has no data over water, the bridges
// included, so the deck is laid from the banks its ends stand on (the 1 m DTM) over the water level, with a little
// camber, and lifted where that would leave it too low over the river, the game's own ground included.
import {rise,clearance} from '../public/water-rules.js'

// A footbridge stands at least 1.5 m over the water, a road bridge 2.5 m; no deck rises more than 5 m over the line
// between its ends; the camber is 1.2 % of the length (an arch 4 %), at most 1 m (2.5 m).
export const footClear=1.5,roadClear=2.5,maxLift=5,step=5
const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
export const lengthOf=line=>line.reduce((s,p,k)=>k?s+Math.hypot(p[0]-line[k-1][0],p[1]-line[k-1][1]):0,0)
// Points every `every` metres along a line (its ends included): [x,z,s].
export function along(line,every=1){
  const out=[[line[0][0],line[0][1],0]]
  let s=0
  for(let k=1;k<line.length;k++){
    const [ax,az]=line[k-1],[bx,bz]=line[k],l=Math.hypot(bx-ax,bz-az)
    if(l<1e-3)continue
    const n=Math.max(1,Math.ceil(l/every))
    for(let m=1;m<=n;m++)out.push([ax+(bx-ax)*m/n,az+(bz-az)*m/n,s+l*m/n])
    s+=l
  }
  return out
}
// How much of a line lies over water (isWet(x,z)), sampled every metre: {wet metres, first and last s over water}.
export function wetSpan(line,isWet){
  let wet=0,first=null,last=null
  for(const [x,z,s] of along(line,1))if(isWet(x,z)){wet++;first??=s;last=s}
  return {wet,first,last,length:lengthOf(line)}
}
// The deck of a road or footbridge: line its OSM way ([x,z] game metres), ends the bank heights at its two ends and
// water the river's level (metres above sea), ground(x,z) the game's ground there (above sea) and isWet the water.
// Returns the deck as [x,z,H] every `step` metres (its ends at the banks: tools/fetch-bridge-decks.mjs ramps the
// bank roads up to them, so they meet without a step), how far it stands over the water at its lowest wet point,
// the lift it took and its length.
export function deckLine({line,ends:[a,b],water,ground,isWet,foot=false,arch=false}){
  const L=lengthOf(line),camber=Math.min(arch?2.5:1,(arch?.04:.012)*L)
  const ramp=Math.min(12,L/3)
  const base=s=>a+(b-a)*s/L+camber*4*(s/L)*(1-s/L)
  const shape=s=>Math.min(smooth(s/ramp),smooth((L-s)/ramp))
  const want=(x,z)=>Math.max(water+(foot?footClear:roadClear),ground(x,z)+rise+clearance)
  let lift=0
  const pts=along(line,1)
  for(const [x,z,s] of pts){
    const f=shape(s)
    if(f<.5||!isWet(x,z))continue
    lift=Math.max(lift,(want(x,z)-base(s))/f)
  }
  lift=Math.min(maxLift,Math.max(0,lift))
  const H=s=>base(s)+lift*shape(s)
  let low=Infinity
  for(const [x,z,s] of pts)if(isWet(x,z))low=Math.min(low,H(s)-water)
  const out=simplify(along(line,step).map(([x,z,s])=>[x,z,+H(s).toFixed(2)]))
  return {line:out,clear:Number.isFinite(low)?+low.toFixed(2):null,lift:+lift.toFixed(2),length:+L.toFixed(1)}
}
// How long a ramp brings the ground up `rise` metres: 1 in 14 (as road-defaults.mjs), at least 20 m, at most 150 m.
export const rampLength=rise=>rise<.3?20:Math.max(40,Math.min(150,rise*14))
// A line without its first `cut` metres (at least 5 m of it kept).
export function trim(line,cut){
  cut=Math.min(cut,lengthOf(line)-5)
  if(cut<=0)return line
  let s=0
  for(let k=1;k<line.length;k++){
    const [ax,az]=line[k-1],[bx,bz]=line[k],l=Math.hypot(bx-ax,bz-az)
    if(s+l>cut){const f=(cut-s)/l;return [[ax+(bx-ax)*f,az+(bz-az)*f],...line.slice(k)]}
    s+=l
  }
  return line.slice(-1)
}
// Douglas-Peucker over [x,z,H]: a point goes where the line without it stays within `plan` metres in plan and
// `height` metres in height (the game looks a deck up by its nearest piece, every frame for whoever is on it).
export function simplify(pts,plan=.05,height=.02){
  if(pts.length<3)return pts
  const keep=new Uint8Array(pts.length);keep[0]=keep[pts.length-1]=1
  const stack=[[0,pts.length-1]]
  while(stack.length){
    const [a,b]=stack.pop(),[ax,az,ah]=pts[a],[bx,bz,bh]=pts[b],dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz||1
    let worst=-1,at=-1
    for(let k=a+1;k<b;k++){
      const [x,z,h]=pts[k],f=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l2))
      const e=Math.max(Math.hypot(ax+dx*f-x,az+dz*f-z)/plan,Math.abs(ah+(bh-ah)*f-h)/height)
      if(e>worst){worst=e;at=k}
    }
    if(worst>1){keep[at]=1;stack.push([a,at],[at,b])}
  }
  return pts.filter((_,k)=>keep[k])
}
// A rail bridge's track bed: level at its higher bank, or a road bridge's clearance over the water if that is higher.
export const railDeck=(ends,water)=>+Math.max(...ends,water+roadClear).toFixed(2)
// The low quantile of a list (the river's level from the ground model around a bridge).
export function quantile(values,q){
  const v=values.filter(Number.isFinite).sort((x,y)=>x-y)
  return v.length?v[Math.min(v.length-1,Math.floor(q*v.length))]:null
}
const inside=(ring,x,z)=>{
  let odd=false
  for(let a=0,b=ring.length-1;a<ring.length;b=a++){
    const [p,q]=ring[a],[u,v]=ring[b]
    if((q>z)!==(v>z)&&x<p+(u-p)*(z-q)/(v-q))odd=!odd
  }
  return odd
}
const gap=(line,x,z)=>{
  let best=Infinity
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[c,d]=line[i],dx=c-a,dz=d-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
    best=Math.min(best,Math.hypot(a+dx*t-x,b+dz*t-z))
  }
  return best
}
// The named OSM bridge a way's middle lies on: inside a bridge outline (man_made=bridge), else within `reach` of a
// named bridge way. named: [{name,line,arch}] in game metres.
export function nameOf(line,named,reach=12){
  const [x,z]=along(line,Math.max(.5,lengthOf(line)/2))[1]||line[0]
  const closed=n=>n.line.length>3&&Math.hypot(n.line[0][0]-n.line.at(-1)[0],n.line[0][1]-n.line.at(-1)[1])<.01
  return named.find(n=>closed(n)&&inside(n.line,x,z))||named.filter(n=>!closed(n)).map(n=>[gap(n.line,x,z),n]).filter(([d])=>d<=reach).sort((p,q)=>p[0]-q[0])[0]?.[1]||null
}
// A file name from a bridge's name.
export const slug=s=>s.toLowerCase().replace(/[õö]/g,'o').replace(/ä/g,'a').replace(/ü/g,'u').replace(/š/g,'s').replace(/ž/g,'z').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
