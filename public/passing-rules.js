// B1324: the Doppler effect. Cars, buses, trams and other players' rides that pass the player are heard with their
// engine and tyres, higher while they come closer and lower once they are past. Pure, for passing.js and the tests.
import {profiles,enginePitch,engineLevel,rpm} from './sound.js'
import {voiceOf,layers} from './engine-voices-rules.js'

// The speed of sound in air at about 20 °C, m/s.
export const sound=343
// The pitch heard from a source at (sx,sz) moving at (svx,svz) by a listener at (lx,lz) moving at (lvx,lvz):
// f'/f = (c + listener's speed towards the source) / (c - source's speed towards the listener).
export function doppler(sx,sz,svx,svz,lx,lz,lvx,lvz){
  const dx=lx-sx,dz=lz-sz,d=Math.hypot(dx,dz)
  if(d<.01)return 1
  const ux=dx/d,uz=dz/d,towards=svx*ux+svz*uz,listener=-(lvx*ux+lvz*uz)
  const f=(sound+Math.max(-.8*sound,Math.min(.8*sound,listener)))/(sound-Math.max(-.8*sound,Math.min(.8*sound,towards)))
  return Math.max(.6,Math.min(1.6,f))
}
// Speed from where a thing was: smoothed, and started again after a jump (a new tile, a respawn, a teleport)
// so that a jump is never heard as a whoosh. q is the last state or undefined; t in seconds. Buses and trams move
// in steps, so the velocity (vx,vz, for the Doppler effect) is smoothed over about a third of a second and the
// speed the engine is tuned by (s) over about a second, so that it does not flip between two gears.
export function follow(q,x,z,t){
  const dt=q?t-q.t:0
  if(!q||dt<=0||dt>.5||Math.hypot(x-q.x,z-q.z)>Math.max(2,dt*70))return {x,z,t,vx:0,vz:0,s:0,fresh:true}
  const k=1-Math.exp(-dt*3),vx=(x-q.x)/dt,vz=(z-q.z)/dt,nx=q.vx+(vx-q.vx)*k,nz=q.vz+(vz-q.vz)*k
  return {x,z,t,vx:nx,vz:nz,s:q.s+(Math.hypot(nx,nz)-q.s)*(1-Math.exp(-dt*1.2)),fresh:false}
}
// Heard within `far` metres, the nearest `voices` of them; nothing piles up beyond that.
export const far=70,voices=3
// What an engine sounds like: buses and coaches as trucks, a tram has no engine, only wheels; any other type
// as its own profile (sound.js) or else a car.
export const engineOf=(type,kind)=>kind==='tram'?'':kind==='bus'||kind==='coach'?'Truck':profiles[type]?type:'Car'
// Close by about as loud as the player's own engine heard from the seat, gone at `far`.
export const fall=m=>m>=far?0:Math.min(1,1/(1+Math.max(0,m-3)/7))*Math.min(1,(far-m)/20)
// B1611: the engine voice of a passing vehicle (engine-voices-rules.js): a bus or a coach is a big diesel.
export const soundOf=(type,kind)=>{const e=engineOf(type,kind);return e?voiceOf(kind==='bus'||kind==='coach'?'Bus':e):null}
// How hard a passing engine works, not known from outside: a steady light load.
export const cruising=.35
// One passing vehicle at m metres moving at speed: engine {hz, twin, wave, cutoff, level} and tyres {hz, level},
// before the Doppler factor and the muffling. A tram's wheels are louder; nothing at rest but an idling engine.
// B1611, the cheaper version of the player's engine: the cycle wave of its type at `cycle` Hz (tone: 0 for an
// electric motor), and one more layer, `extra`: a diesel's knock clicks at the cycle rate, or an electric motor's
// whine ({wave: 'knock' | 'whine' | '', hz, level}).
export function voice(type,kind,speed,m){
  const e=engineOf(type,kind),s=Math.abs(speed),near=fall(m),spec=profiles[e]
  let engine={hz:0,twin:1,wave:'sine',cutoff:400,level:0,kind:'',type:'',cycle:0,firing:0,tone:0,extra:{wave:'',hz:0,level:0}}
  if(spec){
    const v=soundOf(type,kind),r=rpm(e,s),L=layers(v,r,cruising)
    const extra=v.electric?{wave:'whine',hz:L.whine.hz,level:L.whine.level}:v.clatter?{wave:'knock',hz:L.cycle,level:.25*L.clatter.level}:{wave:'',hz:0,level:0}
    engine={hz:enginePitch(e,s),twin:spec.twin,wave:spec.wave,cutoff:v.cutoff*(.6+.8*r),level:engineLevel(e,s)*near*2.2,
      kind:v.kind,type:v.type,cycle:L.cycle,firing:L.firing,tone:L.tone,extra}
  }
  const roll=Math.min(1,(s/18)**2)*(kind==='tram'?.5:.28)*near
  return {engine,tyres:{hz:500+s*28,level:roll}}
}
// From inside a closed ride everything outside is quieter and dull (chats-rules.js closed()).
export const muffle=(m,glass)=>Math.min(glass?900:12000,1500+9000/(1+m/15))
// The nearest `voices` of list [{id,x,z,...}] within far metres of (x,z), skipping `skip` (the player's own ride).
export function nearest(list,x,z,skip=()=>false){
  return list.map(q=>({q,d:Math.hypot(q.x-x,q.z-z)})).filter(o=>o.d<far&&!skip(o.q,o.d)).sort((a,b)=>a.d-b.d).slice(0,voices)
}
