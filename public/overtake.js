// B1191 (M124): overtaking and lane changes of the traffic cars (overtake-rules.js). road-art.js indexes each tile's
// streets (laneIndex: a grid of its car streets and the no-change zones round its junctions and stop lines) and asks
// steer() every frame where a car is in its lane change; the car blinks small amber lamps on the side it goes. Nothing
// is made per frame: the lamps once per car, the first time it blinks. `overtakes` counts for the tests.
import {mover,decide,frame,reset,moving,crawl,sideBlocked,lanesAt,edgeAt,gridding,zoning,inZone,mayRound,clearPass,blink,passNeed,BOOST} from './overtake-rules.js'
import {nearbyPeople} from './spacing.js'
import {T} from './art.js'
import {loose} from './lamp-rules.js' // B2267
import {glassLamp} from './light-kit.js'
import {town,net,testApi} from './game.js'

export const overtakes={changes:0,passes:0,backs:0,aborts:0,cancels:0,refused:0}
export {mover,moving,crawl}

// A tile's index, after its lights (t.signals) are known. Zones a little past the tile, for cars looking ahead.
export function* laneIndex(t,streets){
  t.laneGrid=yield* gridding(streets,undefined,t)
  yield
  t.zones=yield* zoning(streets,t.signals||[],(x,z)=>Math.abs(x-t.x)<220&&Math.abs(z-t.z)<220)
}
const tileAt=(x,z)=>{
  if(!town?.tiles)return null
  for(const t of town.tiles.values())if(t.laneGrid&&Math.abs(x-t.x)<=150&&Math.abs(z-t.z)<=150)return t
  return null
}
// The car and its world for one decision, made once.
const cur={x:0,y:0,z:0,a:0,seat:-1,half:2.25,v:0,v0:7,gap:0,lead:null},roadOut={}
let tile=null,looked=false
// B1982: once decided the tile is let go: with no car about for a while the last one asked about stayed in the memory, taken down or not.
const done=v=>{tile=null;looked=false;return v}
const here=()=>{if(!looked){looked=true;tile=tileAt(cur.x,cur.z)}return tile}
const world={obstacles:null,get zones(){return here()?.zones||null},road(){
  const t=here();if(!t)return null
  const fx=-Math.sin(cur.a),fz=-Math.cos(cur.a),e=edgeAt(t.laneGrid,cur.x,cur.z,fx,fz)
  return e?lanesAt(e,cur.x,cur.z,fx,fz,roadOut):null
}}
const beside=[],guard=d=>{const blocked=sideBlocked(nearbyPeople(world.obstacles,cur.x,cur.z,12,beside),cur,d);beside.length=0;return blocked} // B1982: it looks no further than 12 m
const look=(p,a,half,v,v0,gap,lead,obstacles)=>{
  cur.x=p.x;cur.y=p.y;cur.z=p.z;cur.a=a;cur.half=half;cur.v=v;cur.v0=v0;cur.gap=gap;cur.lead=lead
  world.obstacles=obstacles;looked=false
}

// One frame of a car's lane change. p: where the car is now, a: its lane's heading (rotation.y), half: how far it
// reaches ahead of its middle, gap and lead: clearance() and ahead.p, v0: its own speed. Returns its shift right of
// its lane; car.mv.yaw turns the body, car.mv.boost its speed while it passes.
export function steer(car,time,dt,p,a,half,gap,lead,obstacles,v0){
  const m=car.mv,c0=m.changes,p0=m.passes,b0=m.backs,a0=m.aborts,n0=m.cancels
  look(p,a,half,car.speed||0,v0,gap,lead,obstacles);cur.seat=car.seat??-1
  decide(m,time,dt,cur,world)
  frame(m,time,car.speed||0,guard)
  if(m.changes!==c0||m.passes!==p0||m.backs!==b0||m.aborts!==a0||m.cancels!==n0){
    overtakes.changes+=m.changes-c0;overtakes.passes+=m.passes-p0;overtakes.backs+=m.backs-b0;overtakes.aborts+=m.aborts-a0;overtakes.cancels+=m.cancels-n0
  }
  lamps(car,time)
  return done(m.shift)
}
// Back in its lane at once, the lamps off (a car taken off its route, between trips, in an accident).
export function settle(car){
  const m=car.mv
  if(m&&(m.shift||m.sig||m.kind))reset(m)
  const b=car.actor.userData.blinkers
  if(b&&b.on){b.on=false;b.left.visible=b.right.visible=false}
}
// May a car go round something standing to m right of its lane (spacing.js detour)? On a two-way road over the
// centre line only with the opposing lane clear and outside the junctions, never where it has more lanes each way.
export function mayGoRound(car,lane,to,half,by,obstacles,v0){
  look(lane,lane.a,half,car.speed||0,v0,0,by,obstacles);cur.seat=car.seat??-1
  const r=world.road()
  if(!r)return done(true)
  const how=mayRound(r.info,r.right,to)
  if(how==='free')return done(true)
  const ok=how==='sight'&&!inZone(world.zones,cur.x,cur.z,-Math.sin(cur.a),-Math.cos(cur.a),passNeed(v0*BOOST,0,4.9).own*car.mv.t.sight)
    &&clearPass(car.mv,cur,world,r.info.opp[0]-r.right,by)
  if(!ok)overtakes.refused++
  return done(ok)
}

// B2136: whether a car may move d m to the right without coming into who is beside it (near: what is about it), and never nearer
// to a person than ROOM m from its middle line.
const ROOM=2.1
export function sideFree(car,p,a,half,near,d,all=Math.abs(d)){
  const c=Math.cos(a),s=Math.sin(a),on=(car.speed||0)*(all/1.8+.8) // B2388: nor to who stands where its wheels bring it over by then
  for(let i=0;i<near.length;i++){
    const q=near[i];if(q.ride||q.stop!==undefined)continue
    const x=q.x-p.x,z=q.z-p.z,right=x*c-z*s,ahead=-x*s-z*c
    if(right*d>0&&Math.abs(right)<ROOM+all&&ahead>-half-.8&&ahead<half+.8+on&&Math.abs((q.y??p.y)-p.y)<1.65)return false
  }
  look(p,a,half,car.speed||0,0,0,null,null);cur.seat=car.seat??-1
  return !sideBlocked(near,cur,d)
}

// ---- The indicators: two small amber lamps a side, beside its own head and tail lamps (B2267), on the car's own group. Local +x is
// the car's right, -z its front.
const amber=glassLamp(new T.MeshBasicMaterial({color:0xffa21a}),'beacon'),lampGeo=new T.BoxGeometry(1,1,1) // B2410
function lampsOf(car){
  let b=car.actor.userData.blinkers
  if(b)return b
  b={left:new T.Group(),right:new T.Group(),on:false}
  for(const [g,s] of [[b.left,-1],[b.right,1]]){
    for(const [x,y,z] of loose(car.type)){const m=new T.Mesh(lampGeo,amber);m.scale.set(.09,.07,.2);m.position.set(s*x,y,z);m.castShadow=false;g.add(m)}
    g.visible=false;g.name='Suunatuled';car.actor.add(g)
  }
  car.actor.userData.blinkers=b
  return b
}
// B1921: a car another page leads blinks as told: sig -1 left, 1 right, 0 off.
export function blinkAs(car,sig,time){
  const b=car.actor.userData.blinkers
  if(!sig){if(b?.on){b.on=false;b.left.visible=b.right.visible=false}return}
  const k=lampsOf(car),lit=blink(time);k.on=true
  k.left.visible=lit&&sig<0;k.right.visible=lit&&sig>0
}
function lamps(car,time){
  const m=car.mv,b=car.actor.userData.blinkers
  if(!m.sig){if(b?.on){b.on=false;b.left.visible=b.right.visible=false}return}
  const lit=blink(time-m.start+m.t.signal),k=lampsOf(car)
  const l=lit&&m.sig<0,r=lit&&m.sig>0
  if(k.left.visible!==l)k.left.visible=l
  if(k.right.visible!==r)k.right.visible=r
  k.on=true
}

// For the browser check: the cars within r of a point that are changing lanes or out of their own, and where a car is.
function laneOf(car){
  const a=car.actor,m=car.mv
  const t=tileAt(a.position.x,a.position.z),yaw=a.rotation.y,fx=-Math.sin(yaw),fz=-Math.cos(yaw)
  const e=t&&edgeAt(t.laneGrid,a.position.x,a.position.z,fx,fz),r=e&&lanesAt(e,a.position.x,a.position.z,fx,fz,{})
  return {id:car.id,x:+a.position.x.toFixed(2),z:+a.position.z.toFixed(2),lane:r?r.k:null,lanes:r?r.info.n:null,oneway:r?r.info.oneway:null,
    a:+a.rotation.y.toFixed(3),shift:m?+m.shift.toFixed(2):0,kind:m?.kind||'',sig:m?.sig||0,moving:!!m&&moving(m),lit:!!car.actor.userData.blinkers?.on,speed:+(car.speed||0).toFixed(2),type:car.type}
}
function cars(x,z,r=150,all=false){
  const out=[]
  for(const t of town.tiles.values())for(const car of t.cars){
    if(!car.mv||car.on===false||car.stolen)continue
    const q=car.actor.position
    if(Math.hypot(q.x-x,q.z-z)>r)continue
    if(all||car.mv.sig||car.mv.kind)out.push(laneOf(car))
  }
  return out
}
function find(id){for(const t of town.tiles.values())for(const car of t.cars)if(car.id===id)return laneOf(car);return null}
// The multi-lane stretches near a point: edges with two or more lanes one way, nearest first.
function roads(x,z,r=300){
  const t=tileAt(x,z),out=[]
  if(!t)return out
  const seen=new Set()
  for(const list of t.laneGrid.map.values())for(const e of list){
    if(seen.has(e))continue
    seen.add(e)
    const mx=(e.a[0]+e.b[0])/2,mz=(e.a[1]+e.b[1])/2,d=Math.hypot(mx-x,mz-z)
    if(d>r||e.len<30)continue
    const ux=(e.b[0]-e.a[0])/e.len,uz=(e.b[1]-e.a[1])/e.len,info=lanesAt(e,mx,mz,ux,uz,{})?.info
    if(info&&info.n>=2)out.push({x:mx,z:mz,d,len:e.len,width:e.width,lanes:info.n,oneway:e.oneway,name:e.way?.name||'',a:Math.atan2(-ux,-uz)})
  }
  return out.sort((a,b)=>a.d-b.d)
}
// Stops a car in its lane for so many seconds of the shared clock, as a delivery van stops (for the check).
function hold(id,seconds){for(const t of town.tiles.values())for(const car of t.cars)if(car.id===id){car.hold=net.now()/1000+seconds;return true}return false}
testApi({overtake:{stats:overtakes,cars,find,roads,hold}})
