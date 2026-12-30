// B977: Estonian traffic signs by the streets, from the map and from the general rules where it has none. The kinds of
// sign, where they stand (on the kerb at the right of the traffic they are for, facing it, several on one pole, not too
// many), and how the traffic obeys a give way or a stop sign at a junction without lights. Pure, for road-signs.js,
// road-art.js, signals.js, server/signs.mjs and the tests.
//  - Give way (221) and stop (222) on a side road where it meets a main one at a junction B1190 has no lights for: from
//    the map (highway=give_way and stop, traffic_sign EE:221/222), else derived where the side road is a lower class or
//    clearly narrower than the road it meets. Two equal streets keep the rule of the right hand: no sign.
//  - Speed limit (361) where a mapped limit begins that differs from the one before, the number from speeding-rules.js
//    (the street's maxspeed from the map, else 50 in a built-up area and 90 out of one), so the sign and the fine always
//    agree; a default is implied. A limit other than the town's is repeated every PLACE.repeat m along a long stretch.
//  - One-way street (550) where it starts, no entry (311) facing those at its far end, the end of it (551) where the
//    same street goes on two-way. Not on a dual carriageway's halves, a ring or a slip road.
//  - Speed camera ahead (B1695): 150 m before each of the map's cameras (speed-checks-rules.js warnings).
//  - No stopping (371) and no parking (372) where the map bans it along a street, and where it has a sign node.
import {pointAt,nearest,lengthOf} from './road-joins.js'
import {flareAt} from './street-edge-rules.js' // B1746
import {lanesOf,laneOffset} from './traffic.js'
import {roadClass,GO,stopBack,LINK} from './jams-rules.js'
import {seen} from './cycle-ways-rules.js'
import {parkSeen} from './half-parking-rules.js'
import {mappedAt} from './speeding-rules.js'
import {late,finish} from './build-steps.js'

export const SIGN={give:0,stop:1,noEntry:2,limit:3,noStop:4,noPark:5,oneway:6,onewayEnd:7,camera:8}
export const CODE=['221','222','311','361','371','372','550','551','kaamera']
// The order on a shared pole, top first: who goes first above what is allowed, then the rest.
export const ORDER=[SIGN.stop,SIGN.give,SIGN.noEntry,SIGN.oneway,SIGN.onewayEnd,SIGN.camera,SIGN.limit,SIGN.noStop,SIGN.noPark]
// kerb: metres past the carriageway's edge; low: the lowest plate's lower edge; plate: its size; gap: between plates;
// share: signs this close with the same facing go on one pole; dedupe: one sign of a kind per direction within this;
// repeat: a limit's repeaters at most this often; most: plates on one pole.
export const PLACE={kerb:.55,low:2.1,plate:.62,gap:.08,share:2.2,dedupe:15,repeat:500,most:3}
// The limits there are plates for (a mapped one between is drawn as the nearest).
export const LIMITS=[5,10,15,20,25,30,40,50,60,70,80,90,100,110,120]
export const plateLimit=v=>LIMITS.reduce((b,l)=>Math.abs(l-v)<Math.abs(b-v)?l:b,LIMITS[0])

const key=([x,z])=>x+','+z // traffic.js network
const cars=list=>(list||[]).filter(e=>e.width>=5&&!e.way?.passage)
// With the service roads (4 m): a mapped sign may stand where one comes out onto a street.
const roads=list=>(list||[]).filter(e=>e.width>=4&&!e.way?.passage)
// How many of them are that wide (B2302: counted, for most nodes are bends of one street).
const several=(list,least)=>{let n=0;for(let i=0;i<list.length;i++)if(list[i].width>=least&&!list[i].way?.passage)n++;return n}
// A spot by the road at x, z for traffic heading hx, hz on a carriageway w wide: on the kerb to its right (side -1:
// its left), out m past the edge, the face of the sign towards the traffic.
export function spotAt(x,z,hx,hz,w,side=1,out=PLACE.kerb){
  const k=side*(w/2+out)
  return {x:x-hz*k,z:z+hx*k,a:Math.atan2(-hx,-hz)}
}
// The same at s metres along a way for its traffic going dir (+1 along the line, -1 back).
export function kerbSpot(way,s,dir,side=1,out=PLACE.kerb){
  const len=lengthOf(way.line),{p,dir:d}=pointAt(way.line,Math.max(0,Math.min(len,s)))
  return {...spotAt(p[0],p[1],d[0]*dir,d[1]*dir,way.width+2*flareAt(way,Math.max(0,Math.min(len,s)),-side*dir),side,out),way}
}

// ---- Junctions. The arms of node k: each street out of it (service roads too), followed through nodes where only it
// goes on (up to 60 m, as jams-rules.js stopLines), with its heading out (dx, dz), class, width and whether traffic comes
// in by it.
const rankOf=a=>({main:2,arterial:1,street:0}[a.cls]??0)*10+a.width
export function armsOf(nodes,k){
  const [x,z]=k.split(',').map(Number),arms=[]
  for(const e of roads(nodes.get(k))){
    const segs=[];let run=0,edge=e,at=k
    for(;;){
      const fwd=edge.ka===at,near=fwd?edge.a:edge.b,far=fwd?edge.b:edge.a
      segs.push({edge,near,far,start:run});run+=edge.len
      const nk=fwd?edge.kb:edge.ka,there=roads(nodes.get(nk))
      if(run>=60||there.length!==2)break
      edge=there[0]===edge?there[1]:there[0];at=nk
      if(segs.some(s=>s.edge===edge))break
    }
    const arm={e,segs,run,width:e.width,way:e.way,cls:roadClass(e.way),in:!e.oneway||e.ka!==k}
    const p=alongArm(arm,Math.min(run,15)),d=Math.hypot(p.x-x,p.z-z)||1
    arm.dx=(p.x-x)/d;arm.dz=(p.z-z)/d;arm.rank=rankOf(arm)
    arms.push(arm)
  }
  return arms
}
// The point d metres out along an arm, the piece it lies on and the heading in towards the node there.
export function alongArm({segs},d){
  const s=segs.find(s=>d<s.start+s.edge.len)||segs.at(-1),len=s.edge.len,f=Math.max(0,Math.min(1,(d-s.start)/len))
  return {s,x:s.near[0]+(s.far[0]-s.near[0])*f,z:s.near[1]+(s.far[1]-s.near[1])*f,hx:(s.near[0]-s.far[0])/len,hz:(s.near[1]-s.far[1])/len}
}
// Which arms are the main road: the highest ranked one and the best one opposite it (the road goes on through), and
// which of the others give way by the rules: a car street (5 m and wider) of a lower class, or NARROWER m and more
// narrower than the narrower main arm. One coming out of a service road gives way anyway, by the law, without a sign.
export const NARROWER=1.4
export function priority(arms){
  if(arms.length<3)return {main:[],minor:[]}
  const sorted=[...arms].sort((a,b)=>b.rank-a.rank||(a.way?.name||'').localeCompare(b.way?.name||''))
  const top=sorted[0],partner=sorted.find(a=>a!==top&&a.dx*top.dx+a.dz*top.dz<-.5)
  const main=partner?[top,partner]:[top],floor=Math.min(...main.map(a=>a.rank))
  return {main,minor:arms.filter(a=>!main.includes(a)&&a.width>=5&&a.rank<=floor-NARROWER)}
}
// The give way and stop signs at the junctions without lights (lit: jams-rules.js stopLines and the crossings' own
// lights) whose node own(x, z) holds: {signs, rules}. A sign {kind, osm, spot(d, out)}: where it stands d m further out
// along its arm. A rule {kind, x, z, box, line, points, main, stood}: the points where the side road's traffic waits
// (stop line points, y set by the caller) for signals.js, the line's middle and heading in, the main arms' headings out.
// mapped: the map's sign nodes [[x, z, kind]...]; a give way or stop node goes to the arm it lies by within REACH m of a
// node, and wins over the rules there (also on a main arm, as the map says).
export const REACH=35
export const junctionSigns=(...a)=>finish(junctionSigning(...a))
// B1982: in steps (build-steps.js): up to 30 ms where the streets are many.
export function* junctionSigning(nodes,lit=[],own=()=>true,mapped=[]){
  const junctions=[]
  let n=0
  for(const k of nodes.keys()){
    if(++n%16===0&&late())yield
    const list=nodes.get(k)
    if(typeof k!=='string'||several(list,4)<3||several(list,5)<2)continue
    const [x,z]=k.split(',').map(Number)
    if(lit.some(s=>Math.hypot(s.x-x,s.z-z)<s.box+8))continue
    junctions.push({k,x,z,arms:null})
  }
  const told=new Map()
  for(const [px,pz,kind] of mapped){
    if(kind!==SIGN.give&&kind!==SIGN.stop)continue
    if(late())yield
    let best=null,bd=REACH
    for(const j of junctions){
      const d=Math.hypot(px-j.x,pz-j.z)
      if(d>=bd)continue
      j.arms??=armsOf(nodes,j.k)
      for(const arm of j.arms){
        if(!arm.in||(px-j.x)*arm.dx+(pz-j.z)*arm.dz<0)continue
        const line=[...arm.segs.map(s=>s.near),arm.segs.at(-1).far]
        if(nearest(line,[px,pz]).g<arm.width/2+6){best=arm;bd=d}
      }
    }
    if(best)told.set(best,Math.max(told.get(best)??-1,kind===SIGN.stop?1:0))
  }
  const signs=[],rules=[]
  for(const j of junctions){
    if(!own(j.x,j.z))continue
    if(late())yield
    j.arms??=armsOf(nodes,j.k)
    const {main,minor}=priority(j.arms)
    for(const arm of j.arms){
      if(!arm.in||arm.run<LINK)continue
      const t=told.get(arm),kind=t===1?SIGN.stop:t===0||minor.includes(arm)?SIGN.give:null
      if(kind==null)continue
      const others=j.arms.filter(a=>a!==arm&&(!main.length||main.includes(a)||!minor.includes(a)))
      const cross=Math.max(7,...others.map(a=>a.width)),back=stopBack(cross,arm.run)
      const {s,x:sx,z:sz,hx,hz}=alongArm(arm,back),e=s.edge
      const leg={from:s.far,to:s.near,width:e.width,oneway:e.oneway,lanes:e.lanes,cycle:seen(e,s.far),park:parkSeen(e,s.far)},points=[] // B1618
      for(let n=lanesOf(leg),i=0;i<n;i++){const side=laneOffset(leg,i);points.push({x:sx-hz*side,z:sz+hx*side,y:0,stop:GO.red,hx,hz})}
      rules.push({kind,x:j.x,z:j.z,box:Math.max(...j.arms.map(a=>a.width))/2+3,line:{x:sx,z:sz,hx,hz},points,
        main:others.map(a=>({dx:a.dx,dz:a.dz})),stood:new Map()})
      signs.push({kind,osm:t!=null,x:sx,z:sz,arm:{segs:arm.segs,width:arm.width},back})
    }
  }
  return {signs,rules}
}

// ---- Speed limits. defaultAt(x, z): the limit without a mapped one there (speeding-rules.js: 50 in a built-up area,
// else 90). The limit on a way at s: the mapped one (mappedAt), else the default. A sign {kind, value, way, dir, s}
// AHEAD m into each mapped stretch whose limit differs from the one before it for the traffic that meets it, at a way's
// start judged against the street it goes on from straight behind it.
export const AHEAD=8
export function limitSpots(ways,nodes,defaultAt){
  const out=[],eff=(w,s)=>{const m=mappedAt(w,s);return {v:m??defaultAt(...pointAt(w.line,s).p),mapped:m!=null}}
  for(const way of ways){
    if(way.width<5||way.line?.length<2||way.passage)continue
    const len=lengthOf(way.line)
    if(len<AHEAD*2)continue
    const cuts=new Set([0,len])
    for(const [a,b] of way.limits||[]){if(a>0&&a<len)cuts.add(a);if(b>0&&b<len)cuts.add(b)}
    const marks=[...cuts].sort((a,b)=>a-b)
    for(const dir of way.oneway?[1]:[1,-1]){
      const list=dir>0?marks:[...marks].reverse(),start=dir>0?way.line[0]:way.line.at(-1)
      const h=pointAt(way.line,dir>0?0:len).dir.map(v=>v*dir)
      let before=null,straight=-.7
      for(const e of cars(nodes.get(key(start)))){
        if(e.way===way)continue
        const far=e.ka===key(start)?e.b:e.a,l=Math.hypot(far[0]-start[0],far[1]-start[1])||1,dot=((far[0]-start[0])*h[0]+(far[1]-start[1])*h[1])/l
        if(dot<straight){straight=dot;before=eff(e.way,nearest(e.way.line,start).s)}
      }
      for(let i=0;i+1<list.length;i++){
        const from=list[i],to=list[i+1],piece=Math.abs(to-from)
        if(piece<1)continue
        const now=eff(way,(from+to)/2)
        // A change into a mapped limit. Back to a default it is implied (the town's 50 at its sign, the 90 past it), so
        // a sign only ever shows the limit of the stretch it stands on.
        if(before&&before.v!==now.v&&now.mapped&&piece>AHEAD){
          out.push({kind:SIGN.limit,value:now.v,way,dir,s:from+dir*AHEAD})
          if(now.mapped&&now.v!==50)for(let d=PLACE.repeat;d<piece-PLACE.repeat/4;d+=PLACE.repeat)out.push({kind:SIGN.limit,value:now.v,way,dir,s:from+dir*(AHEAD+d),repeat:true})
        }
        before=now
      }
    }
  }
  return out
}

// ---- One-way streets. Not where another one-way runs the other way within DUAL m beside it (a dual carriageway).
export const DUAL=30,ONEWAY_IN=6
export function onewaySpots(ways,nodes){
  const out=[],ones=ways.filter(w=>w.oneway&&w.width>=5&&w.line?.length>1&&!w.passage)
  for(const way of ones){
    const len=lengthOf(way.line),a=way.line[0],b=way.line.at(-1)
    if(len<25||way.link||Math.hypot(a[0]-b[0],a[1]-b[1])<30)continue // a slip road, a ring
    const mid=pointAt(way.line,len/2)
    if(ones.some(o=>o!==way&&dualOf(o,mid)))continue
    // At an end: no street at all (the data ends), the same one-way going on straight, or a two-way one going on.
    const end=(p,out)=>{
      const k=key(p),h=pointAt(way.line,out?len:0).dir,list=cars(nodes.get(k)).filter(e=>e.way!==way)
      if(!list.length)return {cut:true}
      let same=false,two=null
      for(const e of list){
        const from=e.ka===k,far=from?e.b:e.a,l=Math.hypot(far[0]-p[0],far[1]-p[1])||1,dot=((far[0]-p[0])*h[0]+(far[1]-p[1])*h[1])/l*(out?1:-1)
        if(dot<.8)continue
        if(e.oneway&&from===out)same=true
        else if(!e.oneway)two=e
      }
      return {same,two}
    }
    const first=end(a,false),last=end(b,true)
    if(!first.cut&&!first.same)out.push({kind:SIGN.oneway,way,dir:1,s:ONEWAY_IN})
    if(!last.cut&&!last.same){
      out.push({kind:SIGN.noEntry,way,dir:-1,s:len-ONEWAY_IN})
      if(last.two?.way?.name&&last.two.way.name===way.name)out.push({kind:SIGN.onewayEnd,way,dir:1,s:len-ONEWAY_IN})
    }
  }
  return out
}
function dualOf(o,{p,dir}){
  const n=nearest(o.line,p)
  if(n.g>DUAL)return false
  const d=pointAt(o.line,n.s).dir
  return d[0]*dir[0]+d[1]*dir[1]<-.8
}

// ---- Parking bans along a street (way.park, server/signs.mjs lay): the sign at the start of each run for its side.
export const PARK_MIN=25
export function parkSpots(ways){
  const out=[]
  for(const way of ways){
    if(!way.park||way.width<5)continue
    for(const [a,b,code] of way.park){
      if(b-a<PARK_MIN)continue
      const right=code&3,left=code>>2&3,kindOf=v=>v===2?SIGN.noStop:SIGN.noPark
      if(right)out.push({kind:kindOf(right),way,dir:1,s:a+2})
      if(left)out.push(way.oneway?{kind:kindOf(left),way,dir:1,side:-1,s:a+2}:{kind:kindOf(left),way,dir:-1,s:b-2})
    }
  }
  return out
}

// ---- The map's other sign nodes (no entry, parking bans, one-way): on the street they stand by, for the traffic on
// that side; one on the carriageway itself only where its direction is plain (a one-way street).
export function pointSpots(mapped,ways){
  const out=[],roads=ways.filter(w=>w.width>=5&&w.line?.length>1&&!w.passage)
  for(const [x,z,kind] of mapped){
    if(kind===SIGN.give||kind===SIGN.stop)continue
    let best=null
    for(const w of roads){const n=nearest(w.line,[x,z]);if(n.g<w.width/2+8&&(!best||n.g<best.n.g))best={w,n}}
    if(!best)continue
    const {w,n}=best,{dir:d}=pointAt(w.line,n.s),right=(x-n.p[0])*-d[1]+(z-n.p[1])*d[0]>0
    if(n.g<w.width/2-.3){
      if(w.oneway)out.push({kind,way:w,dir:kind===SIGN.noEntry?-1:1,s:n.s,osm:true})
    }else if(kind===SIGN.noEntry&&w.oneway)out.push({kind,way:w,dir:-1,side:right?-1:1,s:n.s,osm:true})
    else out.push(right?{kind,way:w,dir:1,s:n.s,osm:true}:w.oneway?{kind,way:w,dir:1,side:-1,s:n.s,osm:true}:{kind,way:w,dir:-1,s:n.s,osm:true})
  }
  return out
}

// ---- Placing. Each wanted sign onto a free spot (free(x, z, way): off the other carriageways, houses, posts): its own,
// else up to 4.5 m further back where its traffic comes from, or a little further from the kerb. Then one of a kind and
// value per direction within PLACE.dedupe m (4 times that for a limit; the map's and the junctions' first).
const SHIFTS=[0,1.5,3,4.5],OUTS=[PLACE.kerb,.95]
export const facing=(a,b)=>Math.cos(a-b)>.7
export const settle=(wanted,free)=>finish(settling(wanted,free))
// Where a junction's sign may stand: d metres further out along its arm, `out` metres further from the street.
export const onArm=({arm,back},d,out)=>{const p=alongArm(arm,back+d);return {...spotAt(p.x,p.z,p.hx,p.hz,arm.width,1,out),way:p.s.edge.way}}
export function* settling(wanted,free){ // B1982: a sign a step
  const placed=[]
  for(const w of wanted){
    if(late())yield
    let spot=null
    for(const d of SHIFTS){
      for(const out of OUTS){
        const c=w.arm?onArm(w,d,out):kerbSpot(w.way,w.s-w.dir*d,w.dir,w.side||1,out)
        if(free(c.x,c.z,c.way)){spot=c;break}
      }
      if(spot)break
    }
    if(!spot)continue
    const sign={kind:w.kind,value:w.value,x:spot.x,z:spot.z,a:spot.a,osm:!!w.osm}
    const near=w.kind===SIGN.limit||w.kind===SIGN.camera?PLACE.dedupe*4:PLACE.dedupe
    if(placed.some(o=>o.kind===sign.kind&&o.value===sign.value&&facing(o.a,sign.a)&&Math.hypot(o.x-sign.x,o.z-sign.z)<near))continue
    placed.push(sign)
  }
  return placed
}
// The poles: signs within PLACE.share m of each other facing the same way share one, up to PLACE.most plates in ORDER
// from the top; those by a crossing's sign 611 (crossings-rules.js signSpots: [{x, z, a}]) go onto its pole above it.
// Each pole {x, z, a, plates: [{kind, value, y}], top, base}: y a plate's middle and top the pole's height over the
// ground, base 1 on a 611's pole (its plate the lowest).
export const CROSSING_TOP=2.65
export function poles(signs,crossing=[]){
  const groups=[]
  for(const s of signs){
    const g=groups.find(g=>g.list.length<PLACE.most&&facing(g.a,s.a)&&Math.hypot(g.x-s.x,g.z-s.z)<PLACE.share)
    if(g)g.list.push(s)
    else groups.push({x:s.x,z:s.z,a:s.a,list:[s]})
  }
  return groups.map(g=>{
    const c=crossing.find(c=>facing(c.a,g.a)&&Math.hypot(c.x-g.x,c.z-g.z)<PLACE.share+.5)
    const list=g.list.sort((p,q)=>ORDER.indexOf(p.kind)-ORDER.indexOf(q.kind)),step=PLACE.plate+PLACE.gap
    const bottom=c?CROSSING_TOP+PLACE.gap:PLACE.low
    const plates=list.map((s,i)=>({kind:s.kind,value:s.value,y:bottom+(list.length-1-i)*step+PLACE.plate/2}))
    return {x:c?c.x:g.x,z:c?c.z:g.z,a:g.a,plates,top:bottom+list.length*step-PLACE.gap+.04,base:c?1:0}
  })
}

// ---- Obeying. A rule's side road waits while the main road's traffic comes: a car within GIVE m of the node on a main
// arm going towards it that gets there within GAP s, or one moving in the junction's box. At a stop sign the first car
// also stands still at the line for STAND s first. Every decision from the cars' places and speeds and the shared time
// (cars [{id or car: {id}, x, z, yaw, speed}], yaw 0 facing -z), nothing counted per page, so the same cars get the same answer on
// every page.
export const GIVE=40,GAP=4.5,STAND=1.2,LINE_NEAR=8,STILL=.4
export function mainComing(rule,cars){
  const {line}=rule
  for(const c of cars){
    if(c.speed<1)continue
    const ox=c.x-rule.x,oz=c.z-rule.z,d=Math.hypot(ox,oz)
    if(d>GIVE)continue
    const fx=-Math.sin(c.yaw),fz=-Math.cos(c.yaw)
    // The side road's own cars before the line are not the main road.
    if(fx*line.hx+fz*line.hz>.7&&(c.x-line.x)*line.hx+(c.z-line.z)*line.hz<1.5)continue
    if(d<rule.box)return true
    if(!rule.main.some(m=>(ox*m.dx+oz*m.dz)/d>.8))continue
    const along=-ox*fx-oz*fz
    if(along>0&&along/c.speed<GAP)return true
  }
  return false
}
// The first car coming to a rule's line: the nearest one before it heading in, its middle within LINE_NEAR m.
export function leadCar(rule,cars){
  const {x,z,hx,hz}=rule.line
  let best=null,bd=LINE_NEAR
  for(const c of cars){
    const dist=(x-c.x)*hx+(z-c.z)*hz,side=Math.abs((c.x-x)*-hz+(c.z-z)*hx)
    if(dist<-1||dist>bd||side>6||-Math.sin(c.yaw)*hx-Math.cos(c.yaw)*hz<.7)continue
    bd=dist;best=c
  }
  return best
}
// Whether a rule's line holds now (time: the shared clock, s). rule.stood keeps since when each car has stood at the
// line: the cars' own state, the same wherever the cars are the same.
export function holds(rule,cars,time){
  if(mainComing(rule,cars))return true
  if(rule.kind!==SIGN.stop)return false
  const lead=leadCar(rule,cars),id=lead&&(lead.id??lead.car?.id)
  if(!lead)return true // nobody at the line: it stands for the next one
  if(rule.stood.size>40){const was=rule.stood.get(id);rule.stood.clear();if(was!=null)rule.stood.set(id,was)}
  if(lead.speed<STILL&&!rule.stood.has(id))rule.stood.set(id,time)
  const since=rule.stood.get(id)
  return since==null||time-since<STAND
}
