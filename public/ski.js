// Skis and a snowboard on the real Estonian ski slopes (B845). Pure rules, shared with the relay and tests.
// public/slopes-data.js comes from tools/fetch-slopes.mjs: OSM piste:type=downhill ways and lifts, lon/lat.
import data from './slopes-data.js' // (not .json: Firefox imports that in no worker, and the tiles were built on the page)
import {project} from './projection.js'
import {feelOf,loaded,lift,launch,pop,rotate,judge,after,near,wrap,ease} from './ski-tricks-rules.js'
import {stops} from './ski-access.js'

// Ride types that glide instead of drive. They are not vehicles: nothing parks, seats or revs.
export const gear={Ski:{label:'skis'},Board:{label:'snowboard'}}
export const skiing=type=>typeof type==='string'&&Object.hasOwn(gear,type)
// B1065: the quiet song of a run (ski-music.js): its file on the server's media folder, its peak level and the seconds
// it takes to fade in and out; songLevel is the level a frame later, towards the peak while skiing, to silence after.
export const song={url:'/media/ski.mp3',peak:.22,rise:2,fall:3}
export const songLevel=(level,on,dt)=>Math.max(0,Math.min(song.peak,level+(on?song.peak/song.rise:-song.peak/song.fall)*dt))
const G=9.81
// The snow under the skis (B1887: what differs between skis and a board is in ski-tricks-rules.js feel). deep is the snow
// off the piste, rough grass or tarmac; a wall over `wall` m/s is a wipeout, a landing as judged there; absorb: metres
// the legs take up before the skis leave the ground.
export const snow={deep:[.13,.011],rough:.45,pushTop:6,carve:.075,skid:3.4,wall:6,top:30,absorb:.1}
// Piste widths by difficulty: real Estonian slopes run 25–40 m wide.
const widths={novice:34,easy:32,intermediate:28,advanced:24}
const metres=line=>line.reduce((s,p,i)=>i?s+Math.hypot(p[0]-line[i-1][0],p[1]-line[i-1][1]):0,0)
// Distance from (x,z) to a polyline, and how far along it the nearest point lies.
export function along(line,x,z){
  let best=Infinity,at=0,run=0
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[c,d]=line[i],dx=c-a,dz=d-b,len=Math.hypot(dx,dz)||1e-9
    const f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(len*len))),e=Math.hypot(a+dx*f-x,b+dz*f-z)
    if(e<best){best=e;at=run+f*len}
    run+=len
  }
  return {d:best,at}
}
// The point d metres up a lift line, heading towards the top.
export function liftAt(line,d){
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[c,e]=line[i],len=Math.hypot(c-a,e-b)
    if(d<=len||i===line.length-1){
      const f=Math.max(0,Math.min(1,d/(len||1)))
      return {x:a+(c-a)*f,z:b+(e-b)*f,a:Math.atan2(a-c,b-e)}
    }
    d-=len
  }
}
// A ride lasts at most about 20 s, so long chair lifts run faster than the real 2–5 m/s.
export const liftSpeed=lift=>Math.max(3.5,lift.length/20)
// The lift ends: OSM draws aerialways from the bottom station up.
export const seat=kind=>kind==='chair_lift'?{cable:7,y:4.6}:kind==='magic_carpet'?{cable:.2,y:.2}:{cable:3.6,y:0}
export const areas=data.areas.map(a=>{
  const pistes=a.pistes.map(q=>({...q,line:q.line.map(project),width:widths[q.level]||28})).map(q=>({...q,length:metres(q.line)}))
  const lifts=a.lifts.map(q=>({...q,line:q.line.map(project)})).map(q=>({...q,length:metres(q.line)}))
  const main=lifts.reduce((b,l)=>l.length>b.length?l:b)
  // The rental hut stands beside the longest lift's bottom station, the ski bus stop by the road there (B1889).
  const [x,z]=main.line[0],[u,v]=main.line[1],len=Math.hypot(u-x,v-z),dx=(u-x)/len,dz=(v-z)/len
  const hut={x:x-dx*5+dz*9,z:z-dz*5-dx*9,a:Math.atan2(-dx,-dz)}
  const stop={x:stops[a.name][0],z:stops[a.name][1]}
  const all=[...pistes,...lifts].flatMap(q=>q.line)
  return {name:a.name,pistes,lifts,hut,stop,
    x:all.reduce((s,p)=>s+p[0],0)/all.length,z:all.reduce((s,p)=>s+p[1],0)/all.length}
})
export const nearestArea=(x,z,r=700)=>areas.find(a=>Math.hypot(a.x-x,a.z-z)<r)
// Snow lies on the pistes, along the lifts and around the hut. Elsewhere skis drag.
export function onSnow(area,x,z){
  if(!area)return false
  if(Math.hypot(area.hut.x-x,area.hut.z-z)<18)return true
  return area.pistes.some(q=>along(q.line,x,z).d<q.width/2+2)||area.lifts.some(q=>along(q.line,x,z).d<8)
}
// The bottom station within reach, if any.
export const station=(area,x,z,r=4)=>area?.lifts.find(q=>Math.hypot(q.line[0][0]-x,q.line[0][1]-z)<r)

// A skier's state: x,y,z,a (the way they go: forward is -sin a,-cos a), speed, vy and air, and since B1887 the rest:
// yaw, tilt and flip are the skis' angles to that way (ski-tricks-rules.js rotate), sw riding backwards, edge the lean
// into a turn, skid how much the skis slide, load the jump held, wobble seconds left after a sloppy landing.
export const fresh=()=>({vy:0,air:false,yaw:0,tilt:0,flip:0,spinV:0,flipV:0,sw:false,edge:0,skid:0,side:1,load:0,late:0,wobble:0,squash:0,
  airT:0,nose:0,tail:0,grab:0,yaw0:0,lockSide:false,lockLean:false})
// One frame of gliding, in steps of at most 1/120 s so it goes alike at any frame rate. steer > 0 is left; push skates,
// brake turns the skis across, jump is Space held, lean > 0 forwards (a flip in the air), grab 0, 1 (nose) or 2 (tail).
// height(x,z) is the ground; blocked(x,z,y) a wall. surface: true groomed snow, 'deep' beside it, false grass or tarmac.
// Returns {crash, land}: the impact speed when the skier falls, else 0; and a judged landing with what was done in the air.
export function glide(s,input,dt,height,blocked=()=>false,surface=true,type='Ski'){
  if(s.yaw===undefined)Object.assign(s,{...fresh(),...s})
  const n=Math.max(1,Math.ceil(dt*120-.01)),out={crash:0,land:null},k=feelOf(type)
  for(let i=0;i<n&&!out.crash;i++){
    const r=stepOn(s,input,dt/n,height,blocked,surface,k)
    if(r){out.crash=r.crash||0;out.land=r.land||out.land}
  }
  return out
}
function takeOff(s,{steer=0,lean=0},popped){
  Object.assign(s,{air:true,airT:0,nose:0,tail:0,flip:0,flipV:0,spinV:0,yaw0:near(s.yaw,Math.PI),
    late:popped?0:pop.late,lockSide:!popped&&!!steer,lockLean:!popped&&!!lean})
}
function limit(s,height){
  const dx=-Math.sin(s.a),dz=-Math.cos(s.a),at=d=>height(s.x+dx*d,s.z+dz*d)
  s.vy=launch(s.vy,s.speed,(at(16)-at(10))/6)
}
function leap(s,input,height){
  s.vy=Math.max(s.vy,0)+lift(s.load);s.load=0
  if(!s.air)takeOff(s,input,true)
  s.late=0;s.lockSide=s.lockLean=false
  limit(s,height)
}
function stepOn(s,input,dt,height,blocked,surface,k){
  const {steer=0,push=0,brake=0,jump=false}=input
  const dx=-Math.sin(s.a),dz=-Math.cos(s.a),h0=height(s.x,s.z)
  let v=Math.max(0,s.speed||0)
  s.wobble=Math.max(0,s.wobble-dt);s.squash*=1-ease(7,dt)
  if(!s.air){
    // The slope from a metre back, so the drop behind a kicker's lip does not pull before the skier is over it.
    const grade=Math.max(-3,Math.min(3,h0-height(s.x-dx,s.z-dz))),cos=1/Math.sqrt(1+grade*grade),deep=surface==='deep'
    s.edge+=((s.wobble>0?.4:1)*steer-s.edge)*ease(k.quick,dt)
    // Edges bite less at speed; standing still, the skier steps round. Past the grip the skis skid: wider and slower.
    const rate=s.edge*k.turn/(1+v*k.wide)*(brake?1.25:1),slip=Math.max(0,Math.min(1,(Math.abs(rate)*v-k.grip)/8))
    if(Math.abs(s.edge)>.15)s.side=Math.sign(s.edge)
    // The skis' angle to the way they go: a little into the turn, across it when braking, 180° round when backwards.
    if(s.sw&&v<2)s.sw=false
    const base=s.sw?(s.yaw<0?-Math.PI:Math.PI):0,braking=brake&&v>.6
    const want=base+(braking?s.side*1.3:s.edge*(.08+.5*slip))
    s.yaw+=wrap(want-s.yaw)*ease(k.quick*.8,dt)
    const across=Math.abs(Math.sin(s.yaw))
    s.skid=Math.min(1,Math.max(slip,across))*Math.min(1,v/3)
    v-=G*grade*cos*dt
    v-=(deep?snow.deep[0]:surface?k.friction:snow.rough)*G*cos*dt+(deep?snow.deep[1]:k.drag*(s.load>.1?.8:1))*v*v*dt
    v-=(brake?k.brake*Math.max(.35,across):0)*dt+(snow.carve*Math.abs(s.edge)*v+snow.skid*slip)*dt
    if(push&&v<snow.pushTop)v+=k.push*push*dt
    s.a+=rate*(1-.3*slip)*dt
    s.tilt+=(Math.atan(grade)-s.tilt)*ease(12,dt)
  }else v-=k.drag*.6*v*v*dt
  v=Math.max(0,Math.min(snow.top,v))
  // The jump. In the air Space held over the lip may still be let go for a moment.
  if(jump){if(!s.air||s.late>0)s.load=s.air?s.load:loaded(s.load,dt)}
  else if(s.load>0&&(!s.air||s.late>0)){s.speed=v;leap(s,input,height)}
  if(s.air&&!(s.late>0))s.load=Math.max(0,s.load-4*dt)
  s.late=Math.max(0,s.late-dt)
  const x=s.x+dx*v*dt,z=s.z+dz*v*dt,h1=height(x,z)
  if(blocked(x,z,s.y)){
    s.speed=0
    return v>snow.wall?{crash:v}:null
  }
  s.x=x;s.z=z;s.speed=v
  s.vy=Math.max(-60,s.vy-G*dt);s.y+=s.vy*dt
  if(!s.air){
    // The body flies on by itself: once it is clear of the ground by more than the legs take up, the skis are off.
    // So a crest or a lip taken fast gives air, by the same measure at any frame rate.
    if(s.y-h1>snow.absorb){takeOff(s,input,false);limit(s,height);return null}
    if(s.y<=h1){
      const up=h1-h0
      s.y=h1
      // A bank steeper than about 50° or ground that changed under the skis stops them; it never throws them up.
      if(up>1.3*v*dt+.01){s.speed*=.8;s.vy=0}
      else s.vy=Math.max(-25,Math.min(25,up/dt))
    }
    return null
  }
  const wx=s.x-dx,wz=s.z-dz
  rotate(s,input,dt,k,Math.atan(Math.max(-1.5,Math.min(1.5,h1-height(wx,wz)))))
  if(s.y>h1)return null
  // Landing: what hurts is the speed into the slope, not along it, and skis that point the wrong way.
  const grade=height(x+dx*.5,z+dz*.5)-height(x-dx*.5,z-dz*.5),steep=Math.max(-3,Math.min(3,grade)),surfaceVy=steep*v
  const into=Math.max(0,(surfaceVy-s.vy)/Math.sqrt(1+steep*steep)),spin=s.yaw-s.yaw0
  const off={yaw:near(s.yaw,Math.PI)-s.yaw,pitch:wrap(s.flip+s.tilt-Math.atan(steep)),into}
  const land={verdict:judge(off),into,air:s.airT,spin,flip:s.flip,nose:s.nose,tail:s.tail,sw:Math.abs(Math.round(s.yaw/Math.PI))%2===1}
  Object.assign(s,{air:false,y:h1,vy:Math.max(-25,Math.min(25,surfaceVy)),grab:0,late:0,sw:land.sw,yaw:wrap(s.yaw),tilt:wrap(s.tilt+s.flip),flip:0,spinV:0,flipV:0,
    squash:Math.min(1,into/9)})
  if(land.verdict==='bad'){s.speed=0;return {crash:Math.max(1,into),land}}
  if(land.air<.3&&into<4)return null
  s.speed=Math.min(snow.top,after(land.verdict,v,into,land.air))
  if(land.verdict==='sloppy')s.wobble=.9
  return {land}
}
// Where the snow under (x,z) counts as: groomed on the piste, deep beside it (anywhere on the hill in winter), else false.
export function surfaceAt(area,x,z,winter=false){
  if(!area)return false
  if(onSnow(area,x,z))return true
  return winter||area.pistes.some(q=>along(q.line,x,z).d<q.width/2+9)?'deep':false
}
// At the foot of a piste (its last 25 m) or by a lift's bottom station: the run is over.
export const atBottom=(area,x,z)=>!!area&&(!!station(area,x,z,14)||area.pistes.some(q=>{const {d,at}=along(q.line,x,z);return d<q.width/2+4&&at>q.length-25}))
