// B1395: Tallinn airport by the shared clock. Planes come in from the west over the lake, turn off at the far end of
// the runway, taxi back to their own stand at the terminal, are pushed out again and take off to the east. Every
// player sees the same plane in the same place. Pure rules; airport.js draws them.
import {runway,taxiways,aprons} from './airport-data.js'
import {smooth,measured,along,runs,reached} from './ways.js'
export {runway,taxiways,aprons}

export const width=45
const [wx,wz,ex,ez]=runway,slope=(ez-wz)/(ex-wx)
const centre=x=>[x,wz+(x-wx)*slope]
// Metres: length, wing span, height of the tail, and where the main wheels stand behind the middle. Names are made up.
export const kinds={
  jet:{length:37.6,span:34.4,high:12.2},prop:{length:27.2,span:27,high:7.8},
  small:{length:15.8,span:15.6,high:4.6},freighter:{length:37.6,span:34.4,high:12.2}
}
// ---- Where nothing may grow or stand: the runway with its strip, the taxiways and the aprons.
const box=[3740,2180,7760,3110]
const gap=(x,z,a,b,u,v)=>{const dx=u-a,dz=v-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a-f*dx,z-b-f*dz)}
function within(ring,x,z){
  let odd=false
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
    const a=ring[i],b=ring[i+1],u=ring[j],v=ring[j+1]
    if((b>z)!==(v>z)&&x<a+(u-a)*(z-b)/(v-b))odd=!odd
  }
  return odd
}
export function airside(x,z,more=0){
  if(x<box[0]||x>box[2]||z<box[1]||z>box[3])return false
  if(gap(x,z,...runway)<width/2+(more||60))return true
  if(aprons.some(r=>within(r,x,z)))return true
  return taxiways.some(([w,...q])=>{for(let i=2;i<q.length;i+=2)if(gap(x,z,q[i-2],q[i-1],q[i],q[i+1])<w/2+(more||12))return true;return false})
}
export const paved=(x,z)=>x>box[0]&&x<box[2]&&z>box[1]&&z<box[3]&&(gap(x,z,...runway)<width/2||aprons.some(r=>within(r,x,z))||
  taxiways.some(([w,...q])=>{for(let i=2;i<q.length;i+=2)if(gap(x,z,q[i-2],q[i-1],q[i],q[i+1])<w/2)return true;return false}))

// ---- Stands along the pier: the north side nose south, the south side nose north.
const north=2293.8,south=2538.8
const stand=(x,side,kind)=>side==='N'?{x,z:2400-4-26+kinds[kind].length/-2,a:Math.PI,side}:{x,z:2436+4+20+kinds[kind].length/2,a:0,side}
// offset in seconds: searched for, so that planes keep clear of each other all the way (tests/airport.test.mjs).
export const flights=[
  {name:'TÕUKS AIR',kind:'jet',look:0,at:[3895,'N'],offset:0},
  {name:'LAHEMAA LENNUD',kind:'prop',look:1,at:[3854,'N'],offset:1082},
  {name:'TÕUKS AIR',kind:'jet',look:0,at:[3856,'S'],offset:940},
  {name:'PILVEVEDU',kind:'jet',look:2,at:[3898,'S'],offset:1420},
  {name:'PÕHJAKONN',kind:'jet',look:3,at:[3937,'S'],offset:368},
  {name:'LAHEMAA LENNUD',kind:'prop',look:1,at:[3935,'N'],offset:508}
]
// Planes that stay where they are.
export const parked=[
  {name:'LAHEMAA LENNUD',kind:'prop',look:1,x:3814,z:2400-30-13.6,a:Math.PI},{name:'PILVEVEDU',kind:'jet',look:2,x:3815,z:2478.8,a:0},
  {name:'KASTIVEDU',kind:'freighter',look:4,x:4180,z:2318,a:0},{name:'PÕHJAKONN',kind:'jet',look:3,x:4250,z:2318,a:0},
  {name:'',kind:'small',look:5,x:4500,z:2330,a:Math.PI/2},{name:'',kind:'small',look:6,x:4500,z:2362,a:Math.PI/2},{name:'',kind:'small',look:5,x:4500,z:2394,a:Math.PI/2},
  {name:'',kind:'small',look:6,x:5560,z:2486,a:0},{name:'',kind:'small',look:5,x:5590,z:2486,a:0}
].map((q,i)=>({...q,...kinds[q.kind],id:'s'+i,alt:0,pitch:0,bank:0,speed:0,doing:'seisab',standing:true}))

const toRunway=[[4004,2542],[4020,2560],[4029,2588],[4029.5,2622],[4051,2653.5],[4108.6,2710],[4134,2734],[4168,2749],[4215,centre(4215)[1]],[4260,centre(4260)[1]]]
const fromNorth=[[3905,north],[3960,2300],[4012,2311],[4034,2337],[4050,2371],[4051,2430],[4051,2494],[4046,2548],[4034,2585],...toRunway.slice(3)]
const turnOff=[[6480,centre(6480)[1]],[6528,centre(6528)[1]],[6572,2727],[6598,2700],[6603.5,2650],[6601,2588],[6584,2558],[6545,2542.8],[6400,2543.6],[5877,2547.3],[5185,2552],[4899,2553.9]]
const toNorth=[[4520,2557],[4462,2551],[4436,2527],[4431,2470],[4428,2410],[4398,2383.5],[4330,2381.5],[4140,2383],[4078,2382],[4055,2366],[4036,2337],[4012,2311],[3960,2300]]
const toSouth=[[4520,2557],[4300,2558],[4096,2559],[4045,2550.3],[3999,2541.5],[3975,south]]
// Landing and take-off. down: where the wheels touch; up: where the nose lifts.
const start=900,down=4480,fast=70,glide=.056,lined=4260,off=78,push=2.1,up=lined+33.1**2,gone=9300,climb=.15
// Height above the ground over the runway line, calm at both ends of the slope.
const rise=(q,k,soft)=>q<=0?0:q<soft?k*q*q/(2*soft):k*(q-soft/2)
const limited=list=>d=>{for(const [to,v] of list)if(d<to)return v;return list.at(-1)[1]}
// Slower through bends: no more than a fifth of a radian a second.
const gently=(way,limit)=>d=>{
  const a=along(way,Math.max(0,d-9)),b=along(way,d),c=along(way,Math.min(way.length,d+9))
  return Math.min(limit(d),Math.max(2.4,1.8/Math.max(.01,Math.abs(turned(towards(a,b),towards(b,c))))))
}
const turned=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const towards=([x,z],[u,v])=>Math.atan2(x-u,z-v)
export const period=1560
// The runway's height above the sea where planes touch it and where they leave it; heights in the air count from there.
export const level=q=>q.doing==='tõuseb õhku'?39.3:39.2
const hold=6
const plans=flights.map((f,i)=>{
  const [X,side]=f.at,s=stand(X,side,f.kind),lane=side==='N'?north:south,k=side==='N'?-1:1
  // Pushed back with the tail to the west, then on forwards.
  const bend=f.kind==='prop'?20:26
  const back=measured(smooth([[s.x,s.z-k*6],[s.x,s.z],[s.x,s.z+k*16],[s.x-7,lane-k*9],[s.x-bend,lane-k*.5],[s.x-bend-14,lane]]))
  let from=0;while(Math.hypot(along(back,from)[0]-s.x,along(back,from)[1]-s.z)>.2)from+=.05
  const out=measured(smooth([[s.x-bend-14,lane],[s.x-bend+10,lane],...(side==='N'?fromNorth:toRunway).filter(q=>q[0]>s.x+20)]))
  const fly=measured([centre(lined),centre(gone)])
  const land=measured([centre(start),...smooth(turnOff).slice(0),].flatMap((q,n,all)=>n===0?Array.from({length:60},(_,m)=>{const [x,z]=q,[u,v]=all[1];return [x+(u-x)*m/60,z+(v-z)*m/60]}):[q]))
  const home=measured(smooth([[4899,2553.9],...(side==='N'?toNorth:toSouth).filter(q=>q[0]>s.x+38||q[0]>3965),[s.x+30,lane],[s.x+10,lane-k*3.5],[s.x+1,lane-k*16],[s.x,s.z+k*9],[s.x,s.z]]))
  const go=[runs({length:back.length-from},()=>1.6,{up:.25}),runs(out,gently(out,limited([[out.length-420,8],[out.length-60,9],[1e9,5]])),{up:.5,down:.6}),
    runs(fly,()=>off,{up:push,to:off}),runs(land,d=>d<down-start?fast:d<land.length-2150?Math.max(16,Math.sqrt(Math.max(0,fast*fast-3.3*(d-(down-start))))):d<land.length-1750?8:13,{up:.5,down:1.7,from:fast,to:10}),
    runs(home,gently(home,d=>home.length-d<45?3:home.length-d<500?7:11),{up:.5,down:.7,from:10})]
  const busy=go.reduce((n,r)=>n+r.time,0)+3*hold
  return {...f,...kinds[f.kind],i,stand:s,back,from,out,fly,land,home,go,busy}
})
export const away=60 // seconds out of sight between taking off and coming in again
export const dwells=plans.map(q=>period-q.busy-away)
const r=kind=>kinds[kind].length*.18
// Nose wheel and main wheels follow the line.
function roll(way,s,kind){
  const d=r(kind),a=along(way,Math.max(0,s-d)),b=along(way,Math.min(way.length,s+d)),[x,z]=along(way,s)
  return {x,z,a:towards(a,b)}
}
// Every plane that can be seen at this time: place, heading, height above the ground, pitch (nose up) and bank.
export function traffic(time){
  const list=[]
  for(const q of plans){
    let t=((time-q.offset)%period+period)%period
    const put=(o,speed,doing,alt=0,pitch=0)=>list.push({id:q.i,name:q.name,kind:q.kind,look:q.look,length:q.length,span:q.span,high:q.high,bank:0,alt,pitch,speed,doing,...o})
    const dwell=dwells[q.i],[g0,g1,g2,g3,g4]=q.go
    if(t<dwell){put(q.stand,0,'väravas');continue}
    t-=dwell
    if(t<g0.time){const c=reached(g0,t),o=roll(q.back,q.from+c.s,q.kind);put({...o,a:o.a+Math.PI},c.speed,'lükatakse välja');continue}
    t-=g0.time
    if(t<hold){const o=roll(q.back,q.back.length,q.kind);put({...o,a:o.a+Math.PI},0,'käivitab mootorid');continue}
    t-=hold
    if(t<g1.time){const c=reached(g1,t);put(roll(q.out,c.s,q.kind),c.speed,'ruleerib rajale');continue}
    t-=g1.time
    if(t<hold){put(roll(q.out,q.out.length,q.kind),0,'rajal');continue}
    t-=hold
    if(t<g2.time){
      const c=reached(g2,t),[x,z]=along(q.fly,c.s),over=x-up,alt=rise(over,climb,420)
      put({x,z,a:towards(centre(wx),centre(ex))},c.speed,'tõuseb õhku',alt,over<-140?0:over<0?.09*(1+over/140):Math.min(.2,.09+over/900*.11));continue
    }
    t-=g2.time
    if(t<away)continue
    t-=away
    if(t<g3.time){
      const c=reached(g3,t),o=roll(q.land,c.s,q.kind),left=down-o.x,air=left>0&&c.s<down
      put(o,c.speed,air?'maandub':'ruleerib väravasse',air?rise(left,glide,260):0,air?.05+.04*Math.max(0,1-left/260):c.s<down-start+160?.09*(1-(c.s-(down-start))/160):0);continue
    }
    t-=g3.time
    if(t<g4.time){const c=reached(g4,t);put(roll(q.home,c.s,q.kind),c.speed,'ruleerib väravasse');continue}
    put(q.stand,0,'väravas')
  }
  return list
}
// The points that stick out furthest: nose, tail and wing tips.
export function tips({x,z,a,length,span},grow=0){
  const c=-Math.sin(a),s=-Math.cos(a),l=length/2+grow,w=span/2+grow
  return [[l,0],[-l,0],[-l*.1,w],[-l*.1,-w],[0,0],[l*.5,0],[-l*.5,0],[0,w*.5],[0,-w*.5]].map(([u,v])=>[x+c*u-s*v,z+s*u+c*v])
}
