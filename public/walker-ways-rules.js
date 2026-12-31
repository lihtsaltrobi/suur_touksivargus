// B1778: where the street walkers (and the animals beside them) may walk. Their way ran beside a street's middle line and,
// where the pavement was not free (a median, an island, a house), fell back to the carriageway itself, down to its middle:
// so people walked between the lanes of Järvevana tee. Now a walker keeps to the pavement or verge beside a street, a
// footway or path, and steps on asphalt only to cross it: a plain street straight over, a main road at a crossing.
// Nobody walks along a slip road or a fast road, nor between the two carriageways of a divided one; where a way would
// lead there it ends and turns back. Only from the tile's own map data, so every player gets the same walkers.
// Pure, for road-art.js, chats.js, dev/walker-ways.mjs and the tests.
import {roadClass} from './jams-rules.js'
import {Cells,Pile} from './cells.js'
import {onIsland,inMedian} from './road-joins.js'
import {walkerPathOf} from './traffic.js'
import {flareAt} from './street-edge-rules.js' // B1746
import {switchAt,viaCrossings,REROUTE} from './crossings-rules.js'
import {OnKey} from './on-key.js'
import {late,finish} from './build-steps.js'

// fast: a one-way carriageway signed this fast (km/h) all along; apart: how far the other carriageway of a divided road
// lies at most (middle to middle, past the 14 m of road-joins.js MEDIAN); straight: the cosine to a road's direction
// under which one goes across it; least: the shortest way worth walking; cell: the grid's.
export const RULE={fast:70,apart:45,straight:.7,least:2.5,cell:10}
const carriage=w=>w.width>=5&&!w.passage&&w.line?.length>1
export const fast=w=>!!w.oneway&&!!w.limits?.length&&w.limits.every(l=>l[2]>=RULE.fast)
// Whether anybody walks beside a way at all. The streets past the tile's reach (`beyond`) come without their kind.
export const walkable=(w,known=true)=>!w.link&&!fast(w)&&(known||!carriage(w)||!w.oneway)
// A road crossed only at a crossing.
const major=w=>roadClass(w)!=='street'||w.lanes>=3||!!w.link||fast(w)

// B2067: where a way lies: true on a bridge, false on the ground, UNDER below the street.
const UNDER=2
export const storey=way=>way?.below?UNDER:!!way?.bridge

// The rules round one tile: {ways, reach, beyond, forks, medians} as city.js joins them, made once for its streets.
const known=new OnKey()
export const walkerWays=t=>finish(walkerWaysOf(t))
// B1982: a street at a time, for the tile build (road-art.js): a dense tile's took up to 10 ms in one go.
export function* walkerWaysOf(t){
  const had=known.get(t.ways)
  if(had?.reach===t.reach&&had?.medians===t.medians&&had)return had.rules
  const rules=yield* make(t);known.set(t.ways,{reach:t.reach,medians:t.medians,rules});return rules
}
// One road into the squares it runs through, and by its name when it is one side of a divided one. B1982: of the module, for a
// function made anew for each tile starts as code not yet compiled, with an object for every fraction.
function lay(w,{grid,names,roads,main,at}){
  const C=RULE.cell,r=w.width/2,big=major(w),twin=w.oneway&&w.name&&!w.link
  let s=0
  for(let k=1;k<w.line.length;k++){
    const x=w.line[k-1][0],z=w.line[k-1][1],u=w.line[k][0],v=w.line[k][1],len=Math.hypot(u-x,v-z)
    if(len<.1)continue
    const seg=roads.length
    roads.push(w);main.push(big?1:0)
    const o=at.room(7),{list}=at
    list[o]=x;list[o+1]=z;list[o+2]=(u-x)/len;list[o+3]=(v-z)/len;list[o+4]=len;list[o+5]=r;list[o+6]=s
    s+=len
    if(twin){let l=names.get(w.name);if(!l)names.set(w.name,l=[]);l.push(seg)}
    // In pieces of 30 m at most, so a long slanting street does not fill the cells of its whole box.
    for(let n=Math.ceil(len/30),m=0;m<n;m++){
      const p=x+(u-x)*m/n,q=z+(v-z)*m/n,P=x+(u-x)*(m+1)/n,Q=z+(v-z)*(m+1)/n
      for(let i=Math.floor((Math.min(p,P)-r)/C);i<=Math.floor((Math.max(p,P)+r)/C);i++)
        for(let j=Math.floor((Math.min(q,Q)-r)/C);j<=Math.floor((Math.max(q,Q)+r)/C);j++)grid.put(i*65536+j,seg)
    }
  }
}
function* make({ways=[],reach=[],beyond=[],forks,medians}){
  // B1982: the pieces of road by number: its way, whether it is a main road, and in one list of numbers where it begins (x, z), its
  // heading (dx, dz), its length, half its width and how far along its way it begins. An object each, and a list for every square,
  // were a megabyte in thousands of things, which every collection of the young had to carry over.
  const C=RULE.cell,all={grid:new Cells(),names:new Map(),roads:[],main:[],at:new Pile()},far=new Set(beyond||[]),none=[]
  for(const list of [ways,reach||none,beyond||none])for(const w of list)if(carriage(w)){if(late())yield;lay(w,all)}
  const {names,roads,main}=all,grid=all.grid.seal(),at=all.at.done()
  // What one at x,z going (ux,uz) does on the asphalt of the roads on that level: 0 none there, 1 goes over a plain
  // street, 2 over a main road, 3 along one (or stands, without a heading).
  const asphalt=(x,z,bridge,ux=0,uz=0)=>{
    let worst=0
    for(let n=grid.first(Math.floor(x/C)*65536+Math.floor(z/C));n>=0;n=grid.next(n)){
      const g=grid.of(n),k=7*g,X=x-at[k],Z=z-at[k+1],dx=at[k+2],dz=at[k+3],a=X*dx+Z*dz,w=roads[g]
      if(a<0||a>at[k+4]||!!w.bridge!==bridge)continue
      const lat=X*dz-Z*dx,off=Math.abs(lat)
      if(off>=(w.flare?at[k+5]+flareAt(w,at[k+6]+a,lat>0?1:-1):at[k+5]))continue
      if(!(ux||uz)||Math.abs(ux*dx+uz*dz)>=RULE.straight)return 3
      worst=Math.max(worst,main[g]?2:1)
    }
    return worst
  }
  // Whether the side s (+ the right) of a leg is the inner one of a divided road: its other carriageway, of the same
  // name and the other way, lies on that side.
  const inner=(leg,s)=>{
    const w=leg.way
    if(!w?.oneway||!w.name)return false
    const x=(leg.from[0]+leg.to[0])/2,z=(leg.from[1]+leg.to[1])/2,L=Math.hypot(leg.to[0]-leg.from[0],leg.to[1]-leg.from[1])||1
    const hx=(leg.to[0]-leg.from[0])/L,hz=(leg.to[1]-leg.from[1])/L,back=leg.along===false?1:-1
    return (names.get(w.name)||none).some(g=>{
      const k=7*g,X=at[k],Z=at[k+1],dx=at[k+2],dz=at[k+3]
      if(roads[g]===w||(dx*hx+dz*hz)*back<RULE.straight)return false
      const a=(x-X)*dx+(z-Z)*dz
      if(a<0||a>at[k+4])return false
      const right=(X+dx*a-x)*-hz+(Z+dz*a-z)*hx
      return right*s>0&&Math.abs(right)<RULE.apart
    })
  }
  const crossingAt=(list,x,z)=>{for(let i=0;i<list.length;i++){const w=list[i],a=(x-w.x)*w.dx+(z-w.z)*w.dz,c=(x-w.x)*-w.dz+(z-w.z)*w.dx;if(Math.abs(a)<w.half+.6&&Math.abs(c)<w.hw+1.2)return true}return false}
  // A crossing over the road one would cross at x,z, near enough for viaCrossings to take the way to it.
  const crossingNear=(list,x,z,ux,uz)=>{for(let i=0;i<list.length;i++){const w=list[i],a=(x-w.x)*w.dx+(z-w.z)*w.dz,c=(x-w.x)*-w.dz+(z-w.z)*w.dx;if(Math.abs(a)<REROUTE&&Math.abs(c)<w.hw+2&&Math.abs(ux*w.dx+uz*w.dz)<RULE.straight)return true}return false}
  const amid=(x,z)=>onIsland(forks,x,z)||inMedian(medians,x,z)
  // B2067: true on a bridge, false on the ground, UNDER in an underpass, where there is no asphalt.
  const levelOf=legs=>{
    const first=storey(legs[0]?.way)
    if(legs.every(l=>storey(l.way)===first))return ()=>first
    return (x,z)=>{
      let best=Infinity,at=false
      for(const l of legs){const dx=l.to[0]-l.from[0],dz=l.to[1]-l.from[1],f=Math.max(0,Math.min(1,((x-l.from[0])*dx+(z-l.from[1])*dz)/(dx*dx+dz*dz||1))),d=Math.hypot(x-l.from[0]-dx*f,z-l.from[1]-dz*f);if(d<best){best=d;at=storey(l.way)}}
      return at
    }
  }
  // Whether one may be at x,z (going ux,uz): off the asphalt, over a plain street, or on a crossing.
  const guard=(legs,wall,crossings)=>{
    const level=levelOf(legs)
    return (x,z,ux,uz)=>{
      if(wall(x,z)||amid(x,z))return true
      const on=asphalt(x,z,level(x,z),ux,uz)
      return on>1&&!crossingAt(crossings,x,z)
    }
  }
  const fit=e=>walkable(e.way,!far.has(e.way)),side=(leg,s)=>!leg.way||leg.width<5||fit(leg)&&!inner(leg,s)
  return {
    asphalt,guard,fit,side,
    // Whether somebody may stand s metres to the right of a way's piece from a to b, d metres along it, with `room` m free
    // either way along the pavement (side streets' mouths do not count).
    stand(way,a,b,d,s,room=0){
      const len=Math.hypot(b[0]-a[0],b[1]-a[1])||1,dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len,x=a[0]+dx*d-dz*s,z=a[1]+dz*d+dx*s
      if(!side({way,width:way.width,from:a,to:b,along:true},s)||asphalt(x,z,!!way.bridge)||amid(x,z))return false
      return !room||[-room,room].every(r=>asphalt(x+dx*r,z+dz*r,!!way.bridge,dx,dz)<2&&!amid(x+dx*r,z+dz*r))
    },
    // Whether x,z beside a way is free of every carriageway, median and island.
    free:(way,x,z)=>(way.width<5||fit({way}))&&!asphalt(x,z,!!way.bridge)&&!amid(x,z),
    // A walker's way there and back along its legs, or null: wall(x, z) the houses, crossings the tile's (walkOf), seed
    // for its crossings out on a street (null: none, an animal), extra further from the road.
    // B2325: in short steps.
    *planOf(legs,{wall=()=>false,crossings=none,seed=null,extra=0,onRoad=(x,z)=>asphalt(x,z,false)>0}={}){
      const level=levelOf(legs),hit=(x,z,ux,uz)=>{
        if(wall(x,z)||amid(x,z))return true
        const on=asphalt(x,z,level(x,z),ux,uz)
        return on>1&&!crossingAt(crossings,x,z)&&!(on===2&&crossingNear(crossings,x,z,ux,uz))
      }
      const way=yield* walkerPathOf(legs,extra,hit,seed===null?null:leg=>switchAt(leg,crossings,seed),side)
      if(!way)return null
      yield
      const over=viaCrossings(way.slice(0,(way.length+1)/2),crossings,(x,z)=>level(x,z)!==UNDER&&onRoad(x,z),wall)
      yield
      const out=yield* trimOf(over,guard(legs,wall,crossings),(x,z)=>asphalt(x,z,level(x,z))>0)
      return out&&[...out,...out.slice(0,-1).reverse()]
    },
    plan(legs,of){return finish(this.planOf(legs,of))}
  }
}
// The longest piece of a way where `bad(x, z, ux, uz)` is nowhere true, its ends off the road; null when none is long
// enough. A way without a bad spot stays as it is.
// B1982: its places, half a metre apart, in lists of numbers that are kept: as objects they were a tenth of what the traffic allocates.
const lists=[]
export const trim=(...a)=>finish(trimOf(...a))
function* trimOf(points,bad,road,step=.5){
  const mine=lists.pop()??[[],[],[],[]],[X,Z,K,free]=mine
  let count=0
  for(let k=1;k<points.length;k++){
    const [x,z]=points[k-1],[u,v]=points[k],len=Math.hypot(u-x,v-z)
    if(len<1e-6)continue
    const n=Math.max(1,Math.ceil(len/step)),ux=(u-x)/len,uz=(v-z)/len
    for(let i=0;i<=n;i++){
      if((i&7)===7&&late())yield
      const at=count++;X[at]=x+(u-x)*i/n;Z[at]=z+(v-z)*i/n;K[at]=k;free[at]=!bad(X[at],Z[at],ux,uz)
    }
  }
  lists.push(mine) // (nothing below pauses)
  let best=null
  for(let i=0;i<count;i++){
    if(!free[i])continue
    let j=i;while(j+1<count&&free[j+1])j++
    let a=i,b=j
    while(a<b&&road(X[a],Z[a]))a++
    while(b>a&&road(X[b],Z[b]))b--
    let len=0
    for(let q=a+1;q<=b;q++)len+=Math.hypot(X[q]-X[q-1],Z[q]-Z[q-1])
    if(len>=RULE.least&&(!best||len>best.len+1e-6))best={a,b,len}
    i=j
  }
  if(!best)return null
  if(!best.a&&best.b===count-1)return points
  const {a,b}=best,out=[[X[a],Z[a]]]
  for(let k=K[a];k<K[b];k++)out.push(points[k])
  out.push([X[b],Z[b]])
  return out.filter((p,i)=>!i||Math.hypot(p[0]-out[i-1][0],p[1]-out[i-1][1])>1e-6)
}
