// Skis and a snowboard on the real Estonian ski slopes (B845). Pure rules, shared with the relay and tests.
// public/slopes.json comes from tools/fetch-slopes.mjs: OSM piste:type=downhill ways and lifts, lon/lat.
import data from './slopes.json' with {type:'json'}
import {project} from './projection.js'

// Ride types that glide instead of drive. They are not vehicles: nothing parks, seats or revs.
export const gear={Ski:{label:'skis'},Board:{label:'snowboard'}}
export const skiing=type=>typeof type==='string'&&Object.hasOwn(gear,type)
// B1065: the quiet song of a run (ski-music.js): its file on the server's media folder, its peak level and the seconds
// it takes to fade in and out; songLevel is the level a frame later, towards the peak while skiing, to silence after.
export const song={url:'/media/ski.mp3',peak:.22,rise:2,fall:3}
export const songLevel=(level,on,dt)=>Math.max(0,Math.min(song.peak,level+(on?song.peak/song.rise:-song.peak/song.fall)*dt))
const G=9.81
// friction is snow on wax, drag air at speed; brake a snowplough or edge stop, push skating on the flat.
export const snow={friction:.05,rough:.45,drag:.0034,brake:6,push:2.4,pushTop:4.5,turn:1.9,carve:.16,jump:4.6,crash:8.5,wall:6,top:30,lip:.15}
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
  const pistes=a.pistes.map(q=>({...q,line:q.line.map(project),width:widths[q.level]||28}))
  const lifts=a.lifts.map(q=>({...q,line:q.line.map(project)})).map(q=>({...q,length:metres(q.line)}))
  const main=lifts.reduce((b,l)=>l.length>b.length?l:b)
  // The rental hut stands beside the longest lift's bottom station, the ski bus stop next to it.
  const [x,z]=main.line[0],[u,v]=main.line[1],len=Math.hypot(u-x,v-z),dx=(u-x)/len,dz=(v-z)/len
  const hut={x:x-dx*5+dz*9,z:z-dz*5-dx*9,a:Math.atan2(-dx,-dz)}
  const stop={x:hut.x-dx*6,z:hut.z-dz*6,a:Math.atan2(-dx,-dz),name:a.name,label:a.name}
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

// One step of gliding. s holds x,y,z,a (heading, forward is -sin a,-cos a), speed, vy and air.
// height(x,z) is the ground; blocked(x,z,y) a wall. snowy false means skis on grass or tarmac.
// Returns {crash} with the impact speed when the skier falls, else crash 0.
export function glide(s,{steer=0,push=0,brake=0,jump=false},dt,height,blocked=()=>false,snowy=true){
  const dx=-Math.sin(s.a),dz=-Math.cos(s.a),h0=height(s.x,s.z)
  const grade=(height(s.x+dx*.5,s.z+dz*.5)-height(s.x-dx*.5,s.z-dz*.5))
  const cos=1/Math.sqrt(1+grade*grade),sin=grade*cos
  let v=Math.max(0,s.speed||0)
  if(!s.air){
    v-=G*sin*dt
    v-=(snowy?snow.friction:snow.rough)*G*cos*dt+snow.drag*v*v*dt
    v-=(brake?snow.brake:0)*dt+snow.carve*Math.abs(steer)*v*dt
    if(push&&v<snow.pushTop)v+=snow.push*dt
  }else v-=snow.drag*v*v*dt
  v=Math.max(0,Math.min(snow.top,v))
  // Edges bite less at speed; standing still, the skier steps round.
  s.a+=steer*snow.turn*(s.air?.35:1)/(1+v*.05)*dt
  const x=s.x+dx*v*dt,z=s.z+dz*v*dt,h1=height(x,z)
  if(blocked(x,z,s.y)){
    s.speed=0
    return {crash:v>snow.wall?v:0}
  }
  s.x=x;s.z=z;s.speed=v
  if(!s.air){
    // Off a lip the ground falls away faster than gravity pulls: take off. A jump adds lift.
    const vy0=s.vy||0,y1=h0+vy0*dt-G*dt*dt/2
    if(jump){s.air=true;s.vy=vy0+snow.jump;s.y=h0+s.vy*dt;return {crash:0}}
    if(h1<y1-snow.lip){s.air=true;s.y=y1;s.vy=vy0-G*dt;return {crash:0}}
    s.y=h1;s.vy=Math.max(-25,Math.min(25,(h1-h0)/dt))
    return {crash:0}
  }
  s.vy-=G*dt;s.y+=s.vy*dt
  if(s.y>h1)return {crash:0}
  // Landing: what hurts is the speed into the slope, not along it.
  const surface=(height(x+dx*.5,z+dz*.5)-height(x-dx*.5,z-dz*.5))*v
  const into=(surface-s.vy)*cos
  s.air=false;s.y=h1;s.vy=surface
  if(into>snow.crash){s.speed=0;return {crash:into}}
  s.speed=v*(1-.25*Math.max(0,into)/snow.crash)
  return {crash:0}
}
