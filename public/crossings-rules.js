// B978: the pedestrian crossings OpenStreetMap maps (server/crossings.mjs), laid onto the streets beside the zebras
// B1539 derives at junctions (markings-rules.js crossings). Where a mapped crossing lies and how wide it is, which
// derived zebras it replaces, which crossings the lights of a junction (B1190) already cover and which get lights of
// their own, the sign 611 on its pole at an unsignalled zebra, how walkers keep to the crossings (they step over the
// road at the nearest one, some cross the street midway at one) and when the traffic gives way to a walker on a zebra.
// All of it from the map and the walkers' routes on the shared clock, so every player sees the same. Pure, for
// streets.js, road-art.js, crossing-signs.js, signals.js and the tests.
import {pointAt,nearest,lengthOf} from './road-joins.js'
import {flareAt} from './street-edge-rules.js' // B1746
import {lanesOf,laneOffset} from './traffic.js'
import {zebra} from './markings-rules.js'
import {roadClass,hash,unit,CYCLE,GO} from './jams-rules.js'
import {harbourGround} from './ferry-harbour-rules.js'

// The kinds server/crossings.mjs packs: no paint, a zebra, a zebra with lights, lights over plain asphalt.
export const KIND={unmarked:0,zebra:1,signals:2,lights:3}
export const paintedKind=k=>k===KIND.zebra||k===KIND.signals
export const lightsKind=k=>k===KIND.signals||k===KIND.lights
// How far along the road a crossing reaches: 4 m on a main street (10 m and wider) or at lights, else 3 m (Estonian
// practice: at least 4 m where it is busy).
export const lengthFor=(way,kind)=>way.width>=10||lightsKind(kind)?4:3
// A mapped node lies this far at most past a carriageway's kerb (the game's streets are smoothed and pushed apart).
export const REACH=1.2
// A mapped crossing within this of a junction's patch belongs to that junction: the junction's derived zebras go.
export const JUNCTION=25
// How far a crossing moves along its street, at most, to get clear of a crossing carriageway's asphalt.
export const SHIFT=8
// Two crossings closer than this (past their lengths) on one street are one crossing mapped twice (a node and its
// footway's middle, the lights on one and the zebra on the other).
export const TWIN=5

// The lanes of a way as its drivers see them coming to a crossing: sign -1 along its line, +1 back (traffic.js leg,
// with its cycle lanes the right way round, cycle-ways-rules.js seen).
const legOf=(way,sign)=>({width:way.width,oneway:!!way.oneway,lanes:way.lanes||0,cycle:way.cycle&&(sign<0?way.cycle:[way.cycle[1],way.cycle[0]])})
const across=(dir,k)=>[-dir[1]*k,dir[0]*k] // k metres to the right of heading dir (traffic.js beside)
// The mapped crossings [[x, z, kind]...] on the streets: each on the carriageway (5 m and wider, not in a tunnel) it
// lies on, as {way, s (arc length of its middle), near, far, sign, stop, kind, osm, x, z}, shifted along the street
// until its stripes are clear of every crossing carriageway (covered(x, z, self, margin), streets.js asphalt()). One
// per spot of a street: of two within TWIN m the one with lights, else the painted one, wins.
export function place(points,ways,covered=()=>null){
  const roads=roadBoxes(ways),out=[]
  for(const q of points)placeOne(q,roads,covered,out)
  return out
}
// B1982: the carriageways with their boxes, and one mapped crossing on them, added to out: the tile build takes a pause between
// them (streets.js madeKerbs()).
export const roadBoxes=ways=>ways.filter(w=>w.width>=5&&w.line?.length>1&&!w.passage).map(w=>{
    const xs=w.line.map(p=>p[0]),zs=w.line.map(p=>p[1]),r=w.width/2+REACH
    return {w,box:[Math.min(...xs)-r,Math.min(...zs)-r,Math.max(...xs)+r,Math.max(...zs)+r]}
  })
export function placeOne([x,z,kind],roads,covered,out){
  let best=null
  for(const {w,box} of roads){
    if(x<box[0]||z<box[1]||x>box[2]||z>box[3])continue
    const n=nearest(w.line,[x,z])
    if(n.g<w.width/2+REACH&&(!best||n.g<best.g))best={way:w,g:n.g,s:n.s}
  }
  if(!best)return
  const {way}=best,long=lengthFor(way,kind),total=lengthOf(way.line)
  const clear=s=>{
    for(const d of [-long/2-.3,0,long/2+.3]){
      const {p,dir}=pointAt(way.line,s+d)
      for(const k of [-1,-.5,0,.5,1]){const [ox,oz]=across(dir,(way.width/2-.2)*k);if(covered(p[0]+ox,p[1]+oz,way,-.6))return false}
    }
    return true
  }
  let s=null
  for(let d=0;d<=SHIFT&&s===null;d+=.5)for(const t of d?[best.s+d,best.s-d]:[best.s])if(t>=0&&t<=total&&clear(t)){s=t;break}
  if(s===null)return
  const {p}=pointAt(way.line,s),c={way,s,near:s-long/2,far:s+long/2,sign:1,stop:null,kind,osm:true,x:p[0],z:p[1]}
  const rank=k=>lightsKind(k)?2:k===KIND.zebra?1:0
  const twin=out.findIndex(o=>o.way===way&&Math.abs(o.s-s)<(lengthFor(way,o.kind)+long)/2+TWIN)
  if(twin<0)out.push(c)
  else if(rank(kind)>rank(out[twin].kind))out[twin]=c
}
// The stop lines of a crossing as [{sign, at}] (markings-rules.js stopLine: sign +1 for the drivers coming back along
// the line, -1 for those going along it). At lights both ways (one on a one-way street), at a junction too: the cars
// turning in wait for the walkers' green there; at a zebra by a junction the line for the drivers coming in, as
// B1539's; none at a zebra out on a street.
function stopsOf(c){
  const lo=Math.min(c.near,c.far),hi=Math.max(c.near,c.far),back=zebra.gap+zebra.stop/2
  if(lightsKind(c.kind))return c.way.oneway?[{sign:-1,at:lo-back}]:[{sign:1,at:hi+back},{sign:-1,at:lo-back}]
  return c.j&&c.stop!=null?[{sign:c.sign,at:c.stop}]:[]
}
// The crossings of a tile: the mapped ones, and the zebras derived at junctions (markings-rules.js crossings) where
// the map has none: a junction with a mapped crossing within JUNCTION m of its patch keeps only the mapped ones, and a
// derived zebra never lies on a mapped one. A mapped crossing at a junction faces it as a derived one does (sign, near
// the junction side) with the same stop line, so the turn arrows find it. Each gets stops (stopsOf) and paint.
export function merge(derived,mapped,junctions=[]){
  const known=new Set(),out=[]
  for(const m of mapped){
    let j=null,bd=Infinity
    for(const o of junctions){
      const d=Math.hypot(o.x-m.x,o.z-m.z)
      if(d<o.r+JUNCTION&&d<bd&&o.ways.has(m.way)){bd=d;j=o}
    }
    const c={...m}
    if(j){
      known.add(j)
      const sj=nearest(m.way.line,[j.x,j.z]).s,sign=m.s>=sj?1:-1,half=Math.abs(m.far-m.near)/2
      Object.assign(c,{j,sign,near:m.s-sign*half,far:m.s+sign*half})
      c.stop=paintedKind(m.kind)||lightsKind(m.kind)?(!m.way.oneway||sign<0?c.far+sign*(zebra.gap+zebra.stop/2):null):null
    }
    out.push(c)
  }
  for(const z of derived){
    if(known.has(z.j))continue
    const mid=(z.near+z.far)/2
    if(mapped.some(m=>m.way===z.way&&Math.abs(m.s-mid)<(Math.abs(m.far-m.near)+zebra.long)/2+3))continue
    const {p}=pointAt(z.way.line,mid)
    out.push({...z,s:mid,kind:KIND.zebra,osm:false,x:p[0],z:p[1]})
  }
  for(const c of out){c.stops=stopsOf(c);c.paint=paintedKind(c.kind)}
  return out
}
// The junction lights (jams-rules.js stopLines) a crossing belongs to: within the junction's box and LIT m. Its walk
// heads and its cycle then rule the crossing; it gets no lights and no sign of its own.
export const LIT=14
export const litBy=(c,signals)=>signals.find(s=>!s.mid&&Math.hypot(s.x-c.x,s.z-c.z)<s.box+LIT)||null

// ---- Lights out on a street. A crossing with lights away from a junction's: a cycle of its own on the shared clock
// (as a junction's, jams-rules.js CYCLE, its offset from where it lies), the street's traffic phase 0 with a stop
// line, a pole and a light for each way it is driven, the walkers phase 1 with a walk head on each kerb facing the
// other. In the shape of stopLines(), so signals.js runs it as any junction.
export function lightsOf(c,offset=offsetAt(c.x,c.z)){
  const {way}=c,{p,dir}=pointAt(way.line,c.s),[dx,dz]=dir,w=way.width,half=Math.abs(c.far-c.near)/2
  const arms=[]
  for(const {sign,at} of c.stops){
    const q=pointAt(way.line,at).p,hx=-dx*sign,hz=-dz*sign,points=[],leg=legOf(way,sign)
    for(let n=lanesOf(leg),j=0;j<n;j++){const side=laneOffset(leg,j);points.push({x:q[0]-hz*side,z:q[1]+hx*side,y:0,stop:GO.red,hx,hz})}
    const sides=points.map(o=>(o.x-q[0])*-hz+(o.z-q[1])*hx),kerb=w/2+.7
    arms.push({phase:0,points,line:{x:q[0],z:q[1],hx,hz,lo:Math.min(...sides)-1.8,hi:Math.max(...sides)+1.8},pole:{x:q[0]-hz*kerb,z:q[1]+hx*kerb,a:Math.atan2(-hx,-hz),width:w,over:!!c.way.bridge}})
  }
  const walks=[1,-1].map(side=>{const [ox,oz]=across(dir,side*(w/2+.9));return {phase:0,x:p[0]+ox,z:p[1]+oz,a:Math.atan2(dz*side,-dx*side)}})
  const len=half+1.5,cls=roadClass(way)
  return {x:p[0],z:p[1],name:way.name||'',offset,split:cls==='main'?.6:.55,arms,lead:cls,cross:'street',
    axis:{dx,dz},roads:[{dx,dz,width:w,phase:0,len},{dx:-dx,dz:-dz,width:w,phase:0,len}],walks,box:w/2+3,mid:true,crossing:c,half,hw:w/2}
}
// Whether a walker at x, z stands on the kerb of lights' crossing s (lightsOf): beside the crossing, off the road.
// Only there does it wait for the green walker; one coming over another carriageway never stops in the road.
export function atKerb(s,x,z){
  const ox=x-s.x,oz=z-s.z,along=Math.abs(ox*s.axis.dx+oz*s.axis.dz),across=Math.abs(-ox*s.axis.dz+oz*s.axis.dx)
  return along<s.half+3&&across>=s.hw&&across<s.hw+4
}
export const offsetAt=(x,z)=>hash('ülekäik:'+Math.round(x)+','+Math.round(z))%CYCLE
// The crossings with lights within GROUP m of each other (the halves of a crossing over a dual carriageway, the
// crossings round a junction the game has no lights for) keep one cycle: the offset of the one furthest west, then
// north, among them, so every tile that has them agrees and walkers never see one half green and the other red.
export const GROUP=40
export function groupOffset(c,list){
  let lead=c
  for(const o of list)if(lightsKind(o.kind)&&Math.hypot(o.x-c.x,o.z-c.z)<GROUP&&(o.x<lead.x||o.x===lead.x&&o.z<lead.z))lead=o
  return offsetAt(lead.x,lead.z)
}

// ---- The sign. At an unsignalled zebra the sign 611 (back to back with its mirror 612) on a pole on each kerb, at
// the edge of the crossing the traffic on that side comes to, facing it. None where another carriageway covers the spot.
export const SIGN={kerb:.55,edge:.3}
export function signSpots(c,covered=()=>null){
  const {way}=c,{p,dir}=pointAt(way.line,c.s),half=Math.abs(c.far-c.near)/2,o=way.width/2+SIGN.kerb,out=[]
  // Right of heading +dir is the kerb of the traffic going along the line; it comes from the low end.
  for(const side of [1,-1]){
    const facing=way.oneway?1:side,along=-(half+SIGN.edge)*facing,[ox,oz]=across(dir,side*(o+flareAt(way,c.s,-side)))
    const x=p[0]+dir[0]*along+ox,z=p[1]+dir[1]*along+oz
    // B1808: nor in the lane of its own street, where that turns back on itself (a bus loop): the post is solid.
    if(covered(x,z,way,-.3)||covered(x,z,{bridge:way.bridge},.3))continue
    out.push({x,z,a:Math.atan2(-dir[0]*facing,-dir[1]*facing)})
  }
  return out
}

// ---- Walkers. A crossing as walkers use it: its middle, the street's heading, half the carriageway and half its
// length, and whether it lies out on a street (no junction).
export const walkOf=c=>{const {p,dir}=pointAt(c.way.line,c.s);return {x:p[0],z:p[1],dx:dir[0],dz:dir[1],hw:c.way.width/2+(c.way.flare?Math.max(flareAt(c.way,c.s,1),flareAt(c.way,c.s,-1)):0),half:Math.abs(c.far-c.near)/2,mid:!c.j,id:Math.round(p[0])*7919+Math.round(p[1])}}
// Where a walker crossing at w steps off on one side (s +1 right of the heading): on the pavement by the kerb.
export const KERB=.7
export const kerbOf=(w,s)=>[w.x-w.dz*s*(w.hw+KERB),w.z+w.dx*s*(w.hw+KERB)]
// The share of walkers whose way runs past a crossing out on a street that cross over there (traffic.js walkerPath
// cross), by the walker's seed and the crossing: the same walker always does.
export const OVER=.4
// How far along a walker's leg (traffic.js walk legs: from, to, width) it crosses over at a crossing out on the
// street, or null.
export function switchAt(leg,list,seed){
  if(!(leg.width>=5))return null
  const [x0,z0]=leg.from,ux=leg.to[0]-x0,uz=leg.to[1]-z0,len=Math.hypot(ux,uz)
  if(len<8)return null
  let best=null
  for(const w of list){
    if(!w.mid)continue
    const d=((w.x-x0)*ux+(w.z-z0)*uz)/len,off=Math.abs((w.x-x0)*uz-(w.z-z0)*ux)/len
    if(off>1.5||d<3||d>len-3||Math.abs(ux/len*w.dx+uz/len*w.dz)<.9)continue
    if(unit(seed*31+w.id)>=OVER)continue
    if(best===null||d<best)best=d
  }
  return best
}
// How far a walker goes out of its way for a crossing: one within REROUTE m along the street from where it would
// step onto the carriageway.
export const REROUTE=30
// A walker's path (traffic.js walkerPath, a closed list of [x, z]) that keeps to the crossings: each piece of it on a
// carriageway (onRoad(x, z), streets.js asphalt()) that takes it over a street with a crossing within REROUTE m goes by
// that crossing instead: along the kerb to it, over it and back along the other kerb. Where no crossing is near it
// crosses where it is (a small street, a junction without paint). hit(x, z): where a wall stands; a way round that
// would go through one is left as it was.
export function viaCrossings(points,list,onRoad,hit=()=>false,step=.5){
  if(!list.length||points.length<2)return points
  let path=points
  for(let pass=0;pass<4;pass++){
    const next=reroute(path,list,onRoad,hit,step)
    if(next===path)break
    path=next
  }
  return path
}
function reroute(points,list,onRoad,hit,step){
  const samples=[]
  for(let k=1;k<points.length;k++){
    const [x,z]=points[k-1],[u,v]=points[k],n=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/step))
    for(let i=0;i<n;i++)samples.push({x:x+(u-x)*i/n,z:z+(v-z)*i/n,k})
  }
  samples.push({x:points.at(-1)[0],z:points.at(-1)[1],k:points.length-1,end:true})
  const on=samples.map(q=>!!onRoad(q.x,q.z))
  const out=[];let copied=0,changed=false
  for(let i=1;i<samples.length;i++){
    if(!on[i]||on[i-1])continue
    let v=i;while(v+1<samples.length&&on[v+1])v++
    if(v+1>=samples.length)break
    const A=samples[i-1],B=samples[v+1],M=samples[(i+v)>>1],w=pick(A,B,M,list)
    i=v
    if(!w)continue
    const sa=Math.sign((A.x-w.x)*-w.dz+(A.z-w.z)*w.dx),ka=kerbOf(w,sa),kb=kerbOf(w,-sa)
    if(blocked([[A.x,A.z],ka,kb,[B.x,B.z]],hit))continue
    // The path's own corners up to A's piece, then A, the crossing's kerbs, B, and on from B's piece.
    for(let k=copied;k<A.k;k++)out.push(points[k])
    out.push([A.x,A.z],ka,kb,[B.x,B.z])
    copied=B.k;changed=true
  }
  if(!changed)return points
  for(let k=copied;k<points.length;k++)out.push(points[k])
  return out
}
// The crossing a piece on the road from A to B (M its middle) should take: one whose street it goes over (A and B on
// either side of it) within REROUTE m along the street, nearest first; none when it already goes over one.
function pick(A,B,M,list){
  let best=null,bd=Infinity
  for(const w of list){
    const side=q=>(q.x-w.x)*-w.dz+(q.z-w.z)*w.dx,along=q=>(q.x-w.x)*w.dx+(q.z-w.z)*w.dz
    const sa=side(A),sb=side(B)
    if(Math.sign(sa)===Math.sign(sb)||Math.abs(side(M))>w.hw+2)continue
    const d=Math.abs(along(M))
    if(d>REROUTE)continue
    if(Math.abs(along(A))<w.half+1&&Math.abs(along(B))<w.half+1)return null // on it already
    if(d<bd){bd=d;best=w}
  }
  return best
}
function blocked(line,hit){
  for(let k=1;k<line.length;k++){
    const [x,z]=line[k-1],[u,v]=line[k],n=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/.5))
    for(let i=0;i<=n;i++)if(hit(x+(u-x)*i/n,z+(v-z)*i/n))return true
  }
  return false
}

// B2136: whether x, z lies on a crossing of the list or at one of its ends.
export function zebraAt(list,x,z){
  for(let i=0;i<list.length;i++){const w=list[i],dx=x-w.x,dz=z-w.z;if(Math.abs(dx*w.dx+dz*w.dz)<w.half+.6&&Math.abs(dz*w.dx-dx*w.dz)<w.hw+1.5)return true}
  return false
}

// ---- Giving way. At an unsignalled zebra (or one whose lights flash at night) the traffic stops before it while a
// walker is on it or will be within LOOK s, both ways, and goes on once it is clear. The walkers' places come from
// their routes on the shared clock, so every player's traffic stops for the same walker at the same moment. A car
// whose middle is within YIELD_GO m of the line goes on (it could not stop): spacing.js clearance `stop`.
export const LOOK=2,YIELD_GO=3.2,BEFORE=1.6
// Whether walkers (each {x, z, nx, nz}: where it is now and LOOK s later) hold the traffic at crossing w (walkOf).
export function holds(w,walkers){
  const inside=(x,z)=>{
    const a=(x-w.x)*w.dx+(z-w.z)*w.dz,c=(x-w.x)*-w.dz+(z-w.z)*w.dx
    return Math.abs(a)<w.half+.6&&Math.abs(c)<w.hw+.2
  }
  return walkers.some(q=>inside(q.x,q.z)||inside(q.nx,q.nz))
}
// The points where the traffic waits before crossing c: the middle of each lane coming to it, BEFORE m short of the
// stripes, as stop line points ({x, z, y, stop, zebra}; y set by the caller).
export function waitPoints(c){
  const {way}=c,{dir}=pointAt(way.line,c.s),lo=Math.min(c.near,c.far),hi=Math.max(c.near,c.far)
  const out=[]
  for(const sign of way.oneway?[-1]:[1,-1]){
    const q=pointAt(way.line,sign>0?hi+BEFORE:lo-BEFORE).p,hx=-dir[0]*sign,hz=-dir[1]*sign,leg=legOf(way,sign)
    for(let n=lanesOf(leg),j=0;j<n;j++){const side=laneOffset(leg,j);out.push({x:q[0]-hz*side,z:q[1]+hx*side,y:0,stop:YIELD_GO,zebra:true,hx,hz})}
  }
  return out
}

// ---- A tile's crossings, from the list streets.js lays (merge, round the tile) and the junction lights within reach
// (jams-rules.js stopLines, lit): lights of their own for the tile's crossings with lights away from a junction's
// (lightsOf), the zebras where the traffic gives way ({c, w, points}, also those lights' crossings at night, lit), the
// signs of the unsignalled zebras, and every crossing as walkers use it (walkOf). own(x, z): the tile's own spot.
export function plan(list,lit,own,covered=()=>null){
  const lights=[],yields=[],signs=[],walks=[]
  for(const c of list){
    walks.push(walkOf(c))
    if(!own(c.x,c.z))continue
    const by=litBy(c,lit)
    if(by)continue
    if(lightsKind(c.kind)){
      const s=lightsOf(c,groupOffset(c,list))
      lights.push(s)
      yields.push({c,w:walkOf(c),points:waitPoints(c),lit:s})
    }else if(c.paint){
      yields.push({c,w:walkOf(c),points:waitPoints(c),lit:null})
      signs.push(...signSpots(c,covered).filter(q=>!harbourGround(q.x,q.z))) /* B2320: not in the way to a ferry */
    }
  }
  return {lights,yields,signs,walks}
}
