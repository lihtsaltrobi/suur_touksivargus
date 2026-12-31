// B2114: the cab of a lorry from the inside: where one sits, what the gearbox, the retarder, the indicators and the needles do, how the
// pennant swings and which mirror is drawn next. Pure, for cab.js, cab-art.js, cab-mirror.js and the tests (tests/cab.test.mjs).
import {gearing,vehicles} from './motion.js'

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=2*Math.PI
// The cab's own frame: x right, y up from its floor, z back from its front. at: where that is in the lorry (its front faces -z).
const low=(front)=>({y:.86,z:front}),high=front=>({y:1.06,z:front})
export const lorries={Truck:low(-4.1),BinLorry:low(-4.1),Rig:high(-3.04),Timber:high(-4.64)}
export const isLorry=type=>Object.hasOwn(lorries,type)
export const EYE={x:-.42,y:1.5,z:1.3}
// The two mirrors: the left one behind the pillar, in the side window; the right one stands forward on its arm, or it would be out of the picture.
export const MIRRORS=[{side:-1,x:-1.43,y:1.42,z:.12,w:.27,h:.5,turn:.5},{side:1,x:1.33,y:1.46,z:-.5,w:.34,h:.56,turn:-.72}]
// How the head turns: as far as one sees the bunk over the shoulder. A look to the side leans a little that way.
export const NECK=2.7
export function gaze(look,pitch){
  const yaw=clamp(look,-NECK,NECK),side=Math.sin(yaw)
  return {yaw,pitch:clamp(-Math.atan(pitch-.126)*.8-.1,-1.05,.75),x:EYE.x-side*.09,y:EYE.y,z:EYE.z-(1-Math.cos(yaw))*.07}
}
// G: straight ahead, the right mirror, the left one, and round again. looked: seconds since the driver turned the head himself.
export const glances=[0,-.62,.5]
// Backing, both mirrors have to be in the picture: the view widens by this many degrees.
export const wider=(speed,was,dt)=>was+((speed<-.05?10:speed>1.5?0:was>5?10:0)-was)*(1-Math.exp(-dt*3))

// ---- The gearbox by hand.
export const gearsOf=type=>vehicles[type].gears
// The gear the automatic would drive in at that speed.
export function fitting(type,speed){
  const g=gearing(vehicles[type]);let n=1;while(n<g.length&&Math.abs(speed)>g[n-1]*.8)n++;return n
}
export const shifted=(type,gear,by)=>clamp(gear+by,1,gearsOf(type))
// Pulling away or crawling in too high a gear: the engine labours, and after STALL seconds it chokes. That is a jerk and a cough: the gear
// that fits goes in by itself.
export const LUG=.2,STALL=1.4
export function labour(s,{type,gear,speed,pedal},dt){
  const g=gearing(vehicles[type]),low=gear>1&&pedal>.2&&Math.abs(speed)/g[gear-1]<LUG
  s.t=low?(s.t||0)+dt:0
  if(s.t<STALL)return null
  s.t=0;return {choke:true,gear:fitting(type,speed)}
}
// What the driver is told: shift up near the limiter, down when it labours.
export const advice=(type,gear,speed)=>{const g=gearing(vehicles[type]),r=Math.abs(speed)/g[gear-1];return r>.96&&gear<g.length?1:gear>1&&r<.36?-1:0}

// ---- The retarder: 0 to 3 and round again.
export const nextStep=n=>(n+1)%4
export const retardWords=['Aeglusti väljas','Aeglusti 1 · hoiab veidi','Aeglusti 2 · hoiab mäest alla','Aeglusti 3 · hoiab kõvasti']

// ---- The indicators. side: 1 left, -1 right (as the wheel turns), 0 none. They go off once the turn is made and the wheel is straight again.
export const BLINK=.72,TURNED=.5
export const lit=t=>t%BLINK<BLINK*.5
export const point=(s,side)=>s.side===side?{side:0,turned:0,t:0}:{side,turned:0,t:0}
export function indicate(s,{turn,steer,speed},dt){
  if(!s.side)return s
  s.t+=dt;s.turned=Math.max(0,s.turned+turn*s.side)
  // (A change of lane is no turn: that is forgotten after a while on the move.)
  if(s.turned>TURNED&&Math.abs(steer)<.15||s.t>30&&speed>8){s.side=0;s.turned=s.t=0;s.off=true}
  return s
}

// ---- The needles, each 0..1 of its dial, and the air in the brakes.
export const SPAN=2.1 // radians to each side of straight up
export const needle=k=>SPAN-2*SPAN*clamp(k,0,1)
export const TOP=120 // km/h at the end of the dial
export const dials=({speed=0,rpm=0,fuel=.7,air=1})=>[needle(Math.abs(speed)*3.6/TOP),needle(rpm*.82),needle(fuel),needle(air)]
export function airOf(s,{brake,speed},dt){
  const on=brake>.05,was=s.on;s.on=on
  s.air=clamp((s.air??1)-(on&&!was?.07:0)-(on?.02*dt:0)+(on?0:.05*dt),.45,1)
  s.fast=Math.max(Math.abs(speed),(s.fast||0)-dt*.8)
  // It sighs once when it has come to a stop.
  const stop=Math.abs(speed)<.25&&s.fast>1.2;if(stop)s.fast=0
  return stop
}
// The diesel goes down slowly with the way: a tank lasts some 600 km; under a tenth it is filled in the night by somebody else.
export const fuelOf=(k,metres)=>{const n=k-metres/600000;return n<.1?.95:n}

// ---- What hangs from the ceiling: a pendulum in two pieces that answers bends (side) and the pedals (along), in radians.
export const hang=()=>({a:[0,0],b:[0,0],va:[0,0],vb:[0,0]})
export function swing(s,side,along,dt){
  const want=[clamp(side/9.81,-.7,.7),clamp(along/9.81,-.7,.7)],h=Math.min(dt,.05)
  for(let i=0;i<2;i++){
    s.va[i]+=h*(46*(want[i]-s.a[i])-2.6*s.va[i]);s.a[i]=clamp(s.a[i]+h*s.va[i],-1,1)
    s.vb[i]+=h*(90*(s.a[i]*1.25-s.b[i])-4*s.vb[i]);s.b[i]=clamp(s.b[i]+h*s.vb[i],-1.2,1.2)
  }
  return s
}

// ---- The mirrors: one side a picture at most, each some twelve times a second; oftener while backing, seldom at a stand.
export const MIRROR={every:.085,slow:.2,reach:95,cars:6,things:70,wide:192,high:288}
export function nextMirror(s,now,{moving=true,seen=[true,true]}={}){
  const every=moving?MIRROR.every:MIRROR.slow
  let best=-1;for(let i=0;i<2;i++)if(seen[i]&&now-(s[i]??-9)>=every&&(best<0||(s[i]??-9)<(s[best]??-9)))best=i
  if(best>=0)s[best]=now
  return best
}
// Which mirrors are in the picture at all: yaw the head is turned (left positive), half: half the picture's width as an angle.
export const inSight=(yaw,half)=>MIRRORS.map(m=>{const a=Math.atan2(-(m.x-EYE.x),-(m.z-EYE.z));return Math.abs(a-yaw)<half+.14})

// ---- The small screen in the dash: four short things.
const two=n=>String(n).padStart(2,'0')
export const clock=minutes=>{const m=((Math.floor(minutes)%1440)+1440)%1440;return two(Math.floor(m/60))+':'+two(m%60)}
export const way=m=>m==null?'':m>=9950?Math.round(m/1000)+' km':(m/1000).toFixed(1).replace('.',',')+' km'
export function screen({gear=1,byHand=false,speed=0,set=null,left=null,minutes=0,retard=0,tip=0}){
  const g=gear<0?'R':Math.abs(speed)<.1&&!byHand?'N':(byHand?'':'A')+gear
  return {gear:g+(byHand&&tip?tip>0?'▲':'▼':''),set:set==null?'':Math.round(set*3.6)+' km/h',left:way(left),clock:clock(minutes),retard:retard?'R'+retard:''}
}

// ---- High beams: now and then the one who comes towards one says what he thinks.
export const flashes=['Vastutulija vilgutas · tal on ka kaugtuled','Vastutulija vilgutas · nüüd olete tuttavad','Vastutulija vilgutas · ta oskab ka','Vastutulija vilgutas · öö sai läbi','Vastutulija vilgutas · ju ta tervitas']
export function answers({ahead,side,facing},since,luck){return since>40&&ahead>18&&ahead<110&&Math.abs(side)<9&&facing<-.8&&luck<.4}

// How bright it is in there: day 0..1 outside, covered 0..1: under a bridge or in a tunnel.
export const daylight=(day,covered,cloud=0)=>(.05+.95*day)*(1-.86*covered)*(1-.35*cloud)
export const dimmer=light=>clamp(1.15-light*1.6,0,1) // the light of the dials
