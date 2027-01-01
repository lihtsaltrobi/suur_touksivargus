// B2262: plans and lays the yards of the homes outside the big cities (country-yard-rules.js) with the tile's streets (street-job-rules.js),
// in the tile worker: on the page a small town's sixty yards took 9 ms. The drives, patches, hedges, fences and glasshouses go into the
// tile's one road mesh like the car parks' (t.lots), the trees into its woods (verges.js), so a yard costs no draw call of its own. A yard
// lies wholly on the tile that holds its house. Plain data in and out, free of three.js.
import {yardOf,blockTrees,boxOf,YARD} from './country-yard-rules.js'
import {homes,flats} from './country-house-rules.js'
import {placeOf} from './housing.js'
import {SMALL,TOWN,streetAt} from './place-rules.js'
import {onYard} from './fuel-yard-rules.js'
import {anyAt,nearer} from './shapes.js'
import {within} from './roadway.js'
import {wet} from './water-rules.js'
import {slab} from './props-rules.js'
import {terrain,waterLevel} from './streets.js'
import {late} from './build-steps.js'

// A drive is at most this long, a plot at most this wide (country-yard-rules.js YARD).
export const HOMES=[...homes]
const REACH=80,CELL=6,N=51 // country-yard.js MASK
const boundsOf=l=>{const q=[Infinity,-Infinity,Infinity,-Infinity];for(const [x,z] of l){if(x<q[0])q[0]=x;if(x>q[1])q[1]=x;if(z<q[2])q[2]=z;if(z>q[3])q[3]=z}return q}
// B2434: the places for cars without those whose corner reaches into a fence or a glasshouse of a neighbour: the yards keep apart by circles.
const CAR=[2.15,5.3]
// Whether two rectangles {x, z, w, d, c, s} meet: no side of either has the other wholly beyond it.
function meet(p,q){
  const X=q.x-p.x,Z=q.z-p.z,cc=Math.abs(p.c*q.c+p.s*q.s),cs=Math.abs(p.c*q.s-p.s*q.c)
  return Math.abs(X*p.c-Z*p.s)<(p.w+q.w*cc+q.d*cs)/2&&Math.abs(X*p.s+Z*p.c)<(p.d+q.w*cs+q.d*cc)/2&&
    Math.abs(X*q.c-Z*q.s)<(q.w+p.w*cc+p.d*cs)/2&&Math.abs(X*q.s+Z*q.c)<(q.d+p.w*cs+p.d*cc)/2
}
function roomy(cars,props){
  const out=[]
  for(let i=0;i<cars.length;i+=5){
    const a=cars[i+2],car={x:cars[i],z:cars[i+1],w:CAR[0],d:CAR[1],c:Math.cos(a),s:Math.sin(a)}
    if(!props.some(b=>meet(car,b)))for(let k=0;k<5;k++)out.push(cars[i+k])
  }
  return out
}
// t: the streets' data with yard (country-yard.js yardData()). {lots, props, trees, keep (x, z, r, x, z, r …: one row
// of numbers, since five hundred small arrays took 6 ms to hand over), count} or null.
export function* layYards(t){
  const {season,doors,rides,mask,yards}=t.yard,homely=[],blocky=[],props=[],trees=[],kept=[]
  const place=(x,z)=>placeOf({x:t.x,z:t.z,settled:t.yard.settled},x,z)
  // B2434: in a big city only the one-family houses, and of their yards only the drive (country-yard.js one).
  for(const b of t.solids)(homes.has(b.kind)||b.one?homely:flats.has(b.kind)?blocky:null)?.push(b)
  if(!homely.length&&!blocky.length)return null
  const all=[...t.solids,...t.yard.beyond,...t.yard.boxes],tracks=[...t.rails||[],...t.trams||[]]
  const ways=t.ways.filter(w=>w.line?.length>1),drivable=ways.filter(w=>w.width>=2.2&&!w.bridge&&!w.tunnel&&!w.passage)
  // What stands within REACH of a home, gathered once a home: a yard asks for some two hundred places, a town's tile has sixty homes.
  const grounds=t.lots.filter(l=>l.ring).map(l=>({line:[...l.ring,l.ring[0]],box:boundsOf(l.ring)})),paths=ways.map(w=>({w,box:boundsOf(w.line),half:w.width/2+.3}))
  const rings=[...t.yard.keep]
  const by=(q,x,z)=>q[0]<x+REACH&&q[1]>x-REACH&&q[2]<z+REACH&&q[3]>z-REACH,round=(u,v,r,x,z)=>Math.abs(u-x)<REACH+r&&Math.abs(v-z)<REACH+r
  const around=(x,z)=>{
    const solids=all.filter(b=>b.line?b.minX<x+REACH&&b.maxX>x-REACH&&b.minZ<z+REACH&&b.maxZ>z-REACH:round(b.x,b.z,8,x,z)),near=paths.filter(q=>by(q.box,x,z)),mine=grounds.filter(q=>by(q.box,x,z))
    const kept=rings.filter(c=>round(c[0],c[1],c[2],x,z)),doorways=doors.filter(d=>round(d.x,d.z,2,x,z)),cars=rides.filter(v=>round(v[0],v[1],2,x,z))
    return (x,z,r,walls=0)=>{
      if(!(Math.abs(x-t.x)<149.5-r&&Math.abs(z-t.z)<149.5-r))return false
      for(let i=0;i<kept.length;i++){const c=kept[i],u=x-c[0],v=z-c[1];if(u*u+v*v<c[2]*c[2])return false}
      if(anyAt(solids,x,z,r+walls))return false
      for(let i=0;i<near.length;i++)if(nearer(near[i].w.line,x,z,near[i].half+r))return false
      for(let i=0;i<doorways.length;i++){const d=doorways[i];if(Math.hypot(d.x+d.nx-x,d.z+d.nz-z)<r+.9)return false}
      for(let i=0;i<cars.length;i++)if(Math.hypot(cars[i][0]-x,cars[i][1]-z)<r+2)return false
      for(let i=0;i<mine.length;i++)if(within(mine[i].line,x,z))return false
      for(let i=0;i<tracks.length;i++)if(nearer(tracks[i],x,z,r+3))return false
      for(const s of t.stops||[])if(Math.hypot(s[0]-x,s[1]-z)<r+6)return false
      if(mask&&mask[Math.round((z-t.z+150)/CELL)*N+Math.round((x-t.x+150)/CELL)])return false
      const level=t.lie?waterLevel(t,x,z):null
      return !(level!==null&&terrain(t,x,z)<level)&&!wet(t.ponds,x,z)&&!onYard(yards,x,z)
    }
  }
  const keep=c=>{kept.push(c);rings.push(c)}
  const middles=homely.map(b=>{const q=boxOf(b.line);return [q.x,q.z]}),fields=[],blocks=[]
  const count={homes:0,drives:0},lots=[],cars=[],drives=[]
  for(let i=0;i<homely.length;i++){
    if(late())yield
    const b=homely[i],[x,z]=middles[i],country=place(x,z),only=country===null,kind=only&&b.one?TOWN:country;if(kind===null)continue
    const area=b.line.reduce((s,p,k)=>k?s+b.line[k-1][0]*p[1]-p[0]*b.line[k-1][1]:0,0)/2
    if(Math.abs(area)<28)continue // the porch of another, or a cabin
    const y=yardOf({line:b.line,place:kind,season,only,free:around(x,z),ways:drivable.filter(w=>nearer(w.line,x,z,YARD.reach[kind]+30)),
      others:middles.filter((m,k)=>k!==i&&Math.abs(m[0]-x)<60&&Math.abs(m[1]-z)<60),paved:w=>kind>=SMALL&&w.width>=6&&streetAt(w,0)})
    count.homes++;if(y.drive){count.drives++;drives.push([y.drive.x,y.drive.z,...y.drive.to])}
    y.cars.forEach((q,k)=>cars.push(...q,k,HOMES.indexOf(b.kind)))
    // At once, so that the next yard keeps off this one.
    for(const c of y.keep)keep(c);fields.push(...y.fields);trees.push(...y.trees)
    for(const q of y.trees)keep([q[0],q[1],1.2])
    for(const q of y.blocks){
      const u=Math.sin(q.a)*q.d/2,v=Math.cos(q.a)*q.d/2,ground=Math.min(terrain(t,q.x,q.z),terrain(t,q.x+u,q.z+v),terrain(t,q.x-u,q.z-v)),high=terrain(t,q.x,q.z)-ground
      blocks.push([q.x,q.z,ground+q.up,q.w,q.h+high,q.d,q.a,q.color,q.taper])
      if(q.solid)props.push(slab(q.x,q.z,q.w,q.d,ground+q.up+q.h+high,q.a))
    }
  }
  for(const b of blocky){if(late())yield;const m=boxOf(b.line);for(const q of blockTrees({line:b.line,free:around(m.x,m.z)})){trees.push(q);keep([q[0],q[1],1.2])}}
  if(fields.length)lots.push({fields})
  if(blocks.length)lots.push({blocks})
  return {lots,props,trees,keep:Float32Array.from(kept.flat()),count,drives,cars:Float64Array.from(roomy(cars,[...props,...trees.map(([x,z])=>({x,z,w:1,d:1,c:1,s:0}))]))}
}
