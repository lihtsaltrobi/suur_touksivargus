// B1695: speed checks, pure, for the page (speeding.js, traffic-stop.js, speed-cameras.js), the server (server/fines.mjs)
// and the tests. One police car in ten carries a radar; seen by it 20 km/h over the limit (speeding-rules.js margin) the
// player is signalled to stop, and one who does gets a fine and no star. The fixed cameras stand where the map has them
// (server/speed-cameras.json) and send a fine by post.
import {margin,mappedAt} from './speeding-rules.js'
import {pointAt,nearest,lengthOf} from './road-joins.js'
import {kerbSpot,SIGN} from './signs-rules.js'

// ---- The radar: one car in ten by its id, so every player sees the same ones.
export const RADAR={share:10,range:60}
export function hasRadar(id){
  let h=2166136261
  for(const c of String(id))h=Math.imul(h^c.charCodeAt(0),16777619)
  h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909)
  return ((h^h>>>16)>>>0)%RADAR.share===0
}

// ---- The fine in euros for so many km/h over the limit: the law's steps in the game's prices (an arrest costs 30, a ride
// without a ticket 40, and a first visit starts with 250).
export const STEPS=[[30,40],[40,80],[60,150],[Infinity,300]]
export const fineFor=over=>over>margin?STEPS.find(([most])=>over<=most)[1]:0
// A claim of a speed (km/h) and a limit as {over, fine}, or null when it is no speeding or out of shape.
export function judge(kmh,limit){
  if(!Number.isFinite(kmh)||!Number.isSafeInteger(limit)||limit<5||limit>130||kmh>450)return null
  const over=Math.round(kmh)-limit,fine=fineFor(over)
  return fine?{over,fine}:null
}

// ---- The traffic stop. A stop goes follow (blue lights behind the player) → halt (the player stands, the police car
// pulls up and the officer walks over) → talk (at the window) → the fine. next() takes one step of dt seconds; o:
//   speed   of the player's vehicle, m/s (0 on foot)      off    metres from that vehicle (0 in it)
//   gap     metres from the police car to the player      there  whether the officer has reached the player
//   wanted  whether there are stars now                   lost   the police car is gone (stolen, wrecked, unloaded)
//   dead, water, game  the player died, is in the water, went into a minigame       inside  went into a room
// It answers null while the stop goes on, else how it ends: 'fine', 'flee' (a star and the chase), 'chase' (there are stars
// already: just the chase) or 'over' (they let it be).
export const STOP={signal:25,far:180,beside:9,still:.6,moves:2,settle:.8,drives:.7,arrive:40,talk:6,early:4}
export const begin=()=>({phase:'follow',t:0,still:0,moved:0,since:0})
export function next(s,dt,o){
  s.t+=dt;s.since+=dt
  if(o.dead||o.water||o.game)return 'over'
  if(o.wanted)return 'chase'
  if(o.inside)return 'flee'
  const speed=Math.abs(o.speed||0),beside=o.off<=STOP.beside,still=speed<STOP.still&&beside
  if(o.lost)return still||s.phase!=='follow'?'over':'flee'
  if(s.phase==='follow'){
    s.still=still?s.still+dt:0
    if(s.still>=STOP.settle){s.phase='halt';s.since=0;s.moved=0;return null}
    return !still&&s.t>=STOP.signal||!beside||s.t>STOP.early&&o.gap>STOP.far?'flee':null
  }
  // Stopped, but off again: a little rolling is nothing, and until the officer comes there is the time of the signal.
  s.moved=speed>STOP.moves?s.moved+dt:0
  if(!beside)return 'flee'
  if(s.moved>=STOP.drives){
    if(s.phase==='talk'||s.t>=STOP.signal)return 'flee'
    s.phase='follow';s.still=0;return null
  }
  if(s.phase==='halt'){
    if(o.there){s.phase='talk';s.since=0}
    else if(s.since>=STOP.arrive)return 'over'
    return null
  }
  return s.since>=STOP.talk?'fine':null
}
// The police car behind the player: how far it goes this frame towards its spot d metres off, age seconds into the stop,
// the player at speed m/s. It gathers way, closes in, and brakes evenly for the spot.
export const FOLLOW={gap:9,stop:7,from:8,per:5,over:8,top:50,brake:3.5}
export function followPace(d,speed,age){
  const v=Math.abs(speed||0)
  return Math.min(FOLLOW.top,FOLLOW.from+FOLLOW.per*Math.max(0,age),v+Math.min(FOLLOW.over,Math.sqrt(2*FOLLOW.brake*Math.max(0,d))))
}
// Behind the player (x, z, a: 0 looks along -z) by m metres, r to its right.
export const behind=(q,m,r=0)=>({x:q.x+Math.sin(q.a)*m+Math.cos(q.a)*r,z:q.z+Math.cos(q.a)*m-Math.sin(q.a)*r})
// Whether the car is on the player's way ahead, where it must not cut in: it waits until the player is past.
export function ahead(player,x,z){
  const dx=x-player.x,dz=z-player.z
  return -Math.sin(player.a)*dx-Math.cos(player.a)*dz>0
}
export const words={
  signal:(kmh,limit)=>'Politsei: pea kinni! Kiirus '+kmh+' km/h, lubatud '+limit,
  goal:(kmh,limit)=>'POLITSEI · peatu tee ääres · sõitsid '+kmh+' km/h, lubatud '+limit,
  wait:'POLITSEI · oota autos politseinikku',
  hello:(kmh,limit)=>'Tere! Sõitsid '+kmh+', lubatud on '+limit+'.',
  slip:fine=>'Trahv €'+fine+'. Sõida rahulikult!',
  take:fine=>'Võta trahv kohe vastu · €'+fine,
  paid:(took,kmh,limit)=>'Trahv €'+took+' · '+kmh+' km/h, lubatud '+limit,
  camera:(over,took)=>'Kiiruskaamera: +'+over+' km/h, trahv €'+took,
  flee:'Sa ei peatunud · politsei ajab sind taga'
}

// ---- The cameras. A mapped one is [index, x, z, km/h or 0, heading...]: the headings (compass degrees, 0 north) of the
// traffic it measures, none when the map does not say: then both ways.
export const CAMERA={turn:60,lead:7,high:5,again:20,pause:5,ahead:150,near:150}
export const bearing=(dx,dz)=>(Math.atan2(dx,-dz)*180/Math.PI+360)%360
export const apart=(a,b)=>{const d=Math.abs(a-b)%360;return d>180?360-d:d}
const minds=(heads,h)=>!heads.length||heads.some(k=>apart(k,h)<=CAMERA.turn)
// Whether going from (ax, az) to (bx, bz) crosses a camera's line, CAMERA.lead m before it (they take the front), within
// reach m to its side and in a direction it measures. cam: {x, z, reach, heads}.
export function passes(cam,ax,az,bx,bz){
  const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)
  if(len<1e-6)return false
  const ux=dx/len,uz=dz/len,s0=(cam.x-ax)*ux+(cam.z-az)*uz-CAMERA.lead,s1=s0-len
  return s0>0&&s1<=0&&Math.abs((cam.x-ax)*uz-(cam.z-az)*ux)<=cam.reach&&minds(cam.heads,bearing(dx,dz))
}
// The camera of the list this step passes that may take a picture now, or null. taken: camera index -> when it last did,
// with .last the time of any (two boxes a few metres apart, one for each way, make one picture). now in seconds.
export function snapped(cams,ax,az,bx,bz,taken,now){
  if(now-(taken.last??-Infinity)<CAMERA.pause)return null
  for(const c of cams)if(now-(taken.get(c.i)??-Infinity)>=CAMERA.again&&passes(c,ax,az,bx,bz))return c
  return null
}
export function took(taken,i,now){taken.set(i,now);taken.last=now}

// Where a camera's box stands, on the street nearest to its mapped place: there, when that is beside the carriageway, else
// on the kerb at the right of the traffic it measures. free(x, z, way): off other carriageways and houses. Answers {x, z,
// a: its face to that traffic, both: it looks back too, reach, heads} or null without a street.
export function boxSpot([,x,z,kmh,...heads],ways,free=()=>true){
  let best=null
  for(const way of ways){
    if(way.width<5||!(way.line?.length>1)||way.passage)continue
    const n=nearest(way.line,[x,z])
    // Of a dual carriageway's two halves the one that goes the way it measures.
    const wrong=way.oneway&&heads.length&&!minds(heads,headingAt(way,n.s))?12:0
    // Where several meet, the one with the camera's own limit.
    const same=kmh&&mappedAt(way,n.s)===kmh?-3:0
    if(n.g<way.width/2+14&&(!best||n.g+wrong+same<best.rank))best={way,s:n.s,g:n.g,rank:n.g+wrong+same}
  }
  if(!best)return null
  const {way,s,g}=best,h=headingAt(way,s),dir=heads.length&&apart(heads[0],h)>90?-1:1
  const half=way.width/2,face=kerbSpot(way,s,dir).a,out=(q,d)=>({x:q.x,z:q.z,a:face,both:!way.oneway&&heads.length!==1,reach:d+half+1,heads})
  if(g>half+.4&&free(x,z,way))return out({x,z},g)
  for(const back of [0,3,6,10])for(const off of [1.1,.7]){
    const q=kerbSpot(way,s-back*dir,dir,1,off)
    if(free(q.x,q.z,way))return out(q,half+off)
  }
  return null
}
function headingAt(way,s){
  const {dir}=pointAt(way.line,Math.max(0,Math.min(lengthOf(way.line),s)))
  return bearing(dir[0],dir[1])
}
// The warning signs: where a street crosses the ring CAMERA.ahead m round a camera on its way towards it, for the traffic
// it measures. In the shape signs-rules.js settle() takes; the tile the spot lies in puts it up, so none comes twice.
export function warnings(cams,ways){
  const out=[]
  for(const [,x,z,,...heads] of cams)for(const way of ways){
    if(way.width<5||!(way.line?.length>1)||way.passage)continue
    let run=0
    for(let k=1;k<way.line.length;k++){
      const [ax,az]=way.line[k-1],dx=way.line[k][0]-ax,dz=way.line[k][1]-az,len=Math.hypot(dx,dz)
      if(len<.01)continue
      const ux=dx/len,uz=dz/len,m=(x-ax)*ux+(z-az)*uz,q=CAMERA.ahead**2-((x-ax)*uz-(z-az)*ux)**2
      if(q>0)for(const s of [m-Math.sqrt(q),m+Math.sqrt(q)]){
        if(s<0||s>=len)continue
        const dir=s<m?1:-1,h=bearing(ux*dir,uz*dir)
        if(way.oneway&&dir<0||!minds(heads,h)||apart(h,bearing(x-ax-ux*s,z-az-uz*s))>20)continue
        out.push({kind:SIGN.camera,way,s:run+s,dir,osm:false})
      }
      run+=len
    }
  }
  return out
}
