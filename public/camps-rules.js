// B1572: the military camps of the made-up Tõuksivägi (parody-names.js army) in Paldiski and Tapa, and the air base at
// Ämari (karl.s): a fence round each with a gate on its road, guards at the gate and on beats along the fence, a hole
// in the fence, a supply truck that drives in on a timetable, a tank in Paldiski and Tapa and a jet at Ämari. The
// guards see in a cone (angle and distance, not through houses, less far in the dark or when one stands still); what
// they half see fills a meter over their head (? then !), and a full one sounds the alarm: the gate shuts and they
// shoot. Pure rules, so node tests can import them; camps-art.js builds the fence and the tank, camps.js and tank.js
// play it. No real unit, insignia, flag or symbol anywhere.
import {headingOf} from './facing.js'
import {army} from './parody-names.js'
import {night} from './ambience-rules.js'
import {hangars} from './plane-rules.js'

export const olive=0x4f5b33
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
// The camps. fence: the closed outline in world metres (projection.js), drawn inside the OSM area and clear of the
// houses and the roads outside it; gate: a point on one of its edges where the camp road crosses; hole: a point on
// another edge, away from the gate. patrols: beats the guards walk to and fro, inside and clear of the houses. tank,
// plane: where they stand ({x, z, a}, a the heading, nose to -z as every vehicle). truck: the supply truck's way
// from a road outside through the gate to its stand inside.
// Paldiski: the fenced south part of „Paldiski sõjaväelinnak“ (OSM way 83710110, landuse=military, barrier=fence),
// its gate by the checkpoint at Rae põik 1 (OSM way 88271172, military=checkpoint; lift gate node 2342065659).
// Tapa: the vehicle park inside „Tapa Kaitseväelinnak“ (OSM way 150567961), on the camp road that goes on from the
// checkpoint at the end of Loode tänav (OSM node 2140127922, military=checkpoint), where its supply truck comes from.
// Ämari: the hangar apron of „Ämari lennuväli“ (OSM way 203260935, aeroway=aerodrome, military=airfield; apron way
// by the hangars), its gate on the service road from Kolonel J. A. Vellerindi tee; the jet takes off along taxiway E.
export const camps=[
  {id:'paldiski',town:'Paldiski',name:'Paldiski linnak',
    fence:[[-37118,11038],[-36948,11044],[-36932,11108],[-36812,11190],[-36806,11232],[-36830,11298],[-36950,11292],[-37018,11274],
      [-37055,11244],[-37062,11208],[-37106,11188],[-37126,11160],[-37128,11060]],
    gate:{x:-37090,z:11195.27},hole:{x:-37098,z:11038.71},
    patrols:[[[-37112,11055],[-37116,11150]],[[-37048,11222],[-37040,11245],[-36990,11270],[-36932,11278]],[[-36848,11197],[-36818,11218],[-36830,11250]]],
    tank:{x:-37105,z:11095,a:-Math.PI/2},
    truck:[[-37112,11215],[-37098,11203],[-37090,11195.27],[-37080,11186],[-37040,11183]]},
  {id:'tapa',town:'Tapa',name:'Tapa linnak',
    fence:[[69398,20098],[69636,20040],[69648,20176],[69412,20186]],
    gate:{x:69476,z:20079.03},hole:{x:69560,z:20179.73},
    patrols:[[[69412,20102],[69625,20048]],[[69420,20178],[69638,20168]]],
    tank:{x:69445,z:20125,a:0},
    truck:[[69463,20021],[69472,20062],[69476,20079.03],[69479,20092],[69490,20140]]},
  {id:'amari',town:'Ämari',name:'Ämari lennubaas',
    fence:[[-29665,20240],[-29600,20140],[-29380,20085],[-29372,20250],[-29385,20400],[-29640,20378]],
    gate:{x:-29427,z:20396.37},hole:{x:-29654.13,z:20300},
    patrols:[[[-29630,20368],[-29445,20386]],[[-29590,20150],[-29395,20100]]],
    plane:hangars.find(q=>q.key==='plane2'),
    truck:[[-29318,20358],[-29416,20416],[-29422,20406],[-29427,20396.37],[-29436,20380],[-29452,20340]]}
].map(c=>({...c,unit:army.units[c.id]}))
export const campOf=id=>camps.find(c=>c.id===id)
export const tankId=c=>'tank:'+c.id
export const fenceHigh=2.6,gateWide=8,holeWide=1.5

// ---- Geometry.
export function inside(c,x,z){
  let k=false
  for(let i=0,j=c.fence.length-1;i<c.fence.length;j=i++){
    const [xi,zi]=c.fence[i],[xj,zj]=c.fence[j]
    if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)k=!k
  }
  return k
}
export const middle=c=>{const n=c.fence.length;return {x:c.fence.reduce((s,q)=>s+q[0],0)/n,z:c.fence.reduce((s,q)=>s+q[1],0)/n}}
export const edges=c=>c.fence.map((a,i)=>[a,c.fence[(i+1)%c.fence.length]])
// Where a point lies on the fence: the nearest edge, how far along it (t metres from its start), the edge's direction
// (ux, uz) and the normal into the camp (nx, nz).
export function onFence(c,{x,z}){
  let best=null
  for(const [i,[a,b]] of edges(c).entries()){
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len,t=clamp((x-a[0])*ux+(z-a[1])*uz,0,len)
    const off=Math.hypot(a[0]+ux*t-x,a[1]+uz*t-z)
    if(!best||off<best.off){
      let nx=-uz,nz=ux
      const px=a[0]+ux*t,pz=a[1]+uz*t
      if(!inside(c,px+nx*.5,pz+nz*.5)){nx=-nx;nz=-nz}
      best={i,t,len,off,ux,uz,nx,nz,x:px,z:pz}
    }
  }
  return best
}
// The fence as straight pieces of at most step metres, with the gate and the hole left open: [x0, z0, x1, z1].
export function pieces(c,step=6){
  const gate=onFence(c,c.gate),hole=onFence(c,c.hole),out=[]
  for(const [i,[a,b]] of edges(c).entries()){
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]),cuts=[]
    if(gate.i===i)cuts.push([gate.t-gateWide/2,gate.t+gateWide/2])
    if(hole.i===i)cuts.push([hole.t-holeWide/2,hole.t+holeWide/2])
    let runs=[[0,len]]
    for(const [u,v] of cuts)runs=runs.flatMap(([s,e])=>v<=s||u>=e?[[s,e]]:[[s,u],[v,e]].filter(([p,q])=>q-p>.05))
    for(const [s,e] of runs){
      const n=Math.ceil((e-s)/step-1e-9)
      for(let k=0;k<n;k++){
        const f0=(s+(e-s)*k/n)/len,f1=(s+(e-s)*(k+1)/n)/len
        out.push([a[0]+(b[0]-a[0])*f0,a[1]+(b[1]-a[1])*f0,a[0]+(b[0]-a[0])*f1,a[1]+(b[1]-a[1])*f1].map(v=>Math.round(v*100)/100))
      }
    }
  }
  return out
}
// The gate: its middle on the fence, along the fence (ux, uz), into the camp (nx, nz) and the heading a guard has who
// looks out of it (a, as figures and vehicles face -z).
export function gateOf(c){
  const g=onFence(c,c.gate)
  return {...g,out:Math.atan2(g.nx,g.nz),in:Math.atan2(-g.nx,-g.nz)}
}
// Two guards stand inside the gate, one each side of the road, and look out.
export function posts(c){
  const g=gateOf(c)
  return [-1,1].map(s=>({x:g.x+g.nx*3+g.ux*s*(gateWide/2+.6),z:g.z+g.nz*3+g.uz*s*(gateWide/2+.6),a:g.out}))
}
// The guard booth beside the gate, inside the fence.
export function booth(c){
  const g=gateOf(c)
  return {x:g.x+g.nx*2.2-g.ux*(gateWide/2+2.6),z:g.z+g.nz*2.2-g.uz*(gateWide/2+2.6),a:Math.atan2(g.ux,g.uz),w:2.4,d:2.4,h:2.7}
}
const length=line=>line.slice(1).reduce((s,q,i)=>s+Math.hypot(q[0]-line[i][0],q[1]-line[i][1]),0)
// Along a line s metres from its start: {x, z, a} with a the heading of one who walks on along it (back: towards
// its start).
export function along(line,s,back=false){
  s=clamp(s,0,length(line))
  for(let i=1;i<line.length;i++){
    const [x0,z0]=line[i-1],[x1,z1]=line[i],l=Math.hypot(x1-x0,z1-z0)
    if(s<=l||i===line.length-1){
      const f=l?clamp(s/l,0,1):0,dx=(x1-x0)*(back?-1:1),dz=(z1-z0)*(back?-1:1)
      return {x:x0+(x1-x0)*f,z:z0+(z1-z0)*f,a:headingOf(dx,dz)}
    }
    s-=l
  }
}
// A guard on a beat walks it to and fro at pace m/s; guards share a beat a half turn apart. t in seconds.
export const pace=1.15
export function beat(line,t,phase=0){
  const l=length(line),round=2*l,s=((t*pace+phase*round)%round+round)%round
  return s<=l?along(line,s):along(line,round-s,true)
}
// Guards at the gate turn their heads to and fro across the road.
export const look=(a,t,i)=>a+.55*Math.sin(t*.7+i*2.1)

// ---- What a guard sees. range in metres by day; half the angle of the cone; near: heard and seen all round.
// The dark takes up to half of the range (ambience-rules.js night), standing still a quarter, but the floodlit gate
// is lit at night; a car is seen further, a tank further still, and a tank's engine is heard all round from hear metres.
export const eye={range:26,half:55*Math.PI/180,near:3.2,hear:18,dark:.5,still:.75,car:1.35,tank:1.8,lit:14}
export const daylight=minutes=>1-night(minutes)
// light 0…1; still: standing; ride: the vehicle type or ''; lit: within the gate's floodlight.
export function reach({light=1,still=false,ride='',lit=false}={}){
  const dark=lit?1:eye.dark+(1-eye.dark)*clamp(light,0,1)
  return eye.range*dark*(still&&!ride?eye.still:1)*(ride==='Tank'?eye.tank:ride?eye.car:1)
}
// How well guard g ({x, z, a}) sees the target ({x, z}): 0 for not at all, else 1 close by down to .3 at the edge of
// its range. blocked(g, target): whether a house stands between (police.js lineOfSight over the walls).
export function sees(g,target,o={}){
  const dx=target.x-g.x,dz=target.z-g.z,d=Math.hypot(dx,dz),range=reach(o)*(o.alert?1.3:1)
  if(d>range)return 0
  if(d>(o.ride==='Tank'?eye.hear:eye.near)&&(-Math.sin(g.a)*dx-Math.cos(g.a)*dz)/d<Math.cos(o.alert?eye.half*1.5:eye.half))return 0
  if(o.blocked?.(g,target))return 0
  return 1-.7*d/range
}
// The meter over a guard's head, 0…1: what is seen fills it (a second and a half close by, some five at the edge of
// the range), and it empties slowly once nothing is.
export const meter={rise:1.4,fall:.3,ask:.25}
export const watch=(m,seen,dt)=>clamp(m+(seen>0?seen*meter.rise:-meter.fall)*dt,0,1)
export const mark=m=>m>=1?'!':m>=meter.ask?'?':''
// How much of the meter a sighting may fill: all of it inside the fence, nearly all at the gate ("Seis! Kes tuleb?"),
// none out on the road.
export const interest=(inCamp,atGate)=>inCamp?1:atGate?.95:0
export const atGate=10
// The alarm lasts hold seconds after the player was last seen; meanwhile the gate is shut (a tank breaks it open)
// and the guards who see the player shoot.
export const alarm={hold:45,fire:[.7,1.3],far:110}
export const raise=(s,now)=>({on:true,since:s?.on?s.since:now,until:now+alarm.hold*1000})
export const sounding=(s,now)=>!!s?.on&&now<s.until
export const shut=(s,now,broken=false)=>sounding(s,now)&&!broken
export const hitChance=(d,riding)=>clamp(.6-d*.009,.06,.5)*(riding?.55:1)
export const shotDamage=8
// The camp's own truck (olive) is waved through: its driver is only looked at from close by.
export const known=(ride,color)=>ride==='Truck'&&color===olive
export const knownNear=5

// ---- The supply truck: every every ms (one clock for everybody) it stands on the road outside for wait ms with its
// driver out for a smoke, drives in through the gate at speed m/s, stands at its place inside for park ms and drives
// out again the same way.
export const supply={every:180e3,wait:30e3,speed:5.5,park:40e3}
export function truckAt(c,now){
  const line=c.truck,l=length(line),drive=l/supply.speed*1000,t=((now%supply.every)+supply.every)%supply.every
  const cycle=Math.floor(now/supply.every)
  if(t<supply.wait)return {...along(line,0),phase:'wait',cycle,left:supply.wait-t}
  if(t<supply.wait+drive)return {...along(line,(t-supply.wait)/1000*supply.speed),phase:'in',cycle}
  if(t<supply.wait+drive+supply.park){const q=along(line,l);return {...q,phase:'park',cycle}}
  if(t<supply.wait+2*drive+supply.park){const s=l-(t-supply.wait-drive-supply.park)/1000*supply.speed;return {...along(line,s,true),phase:'out',cycle}}
  return {phase:'',cycle}
}
// Where one hidden in its back sits: a little behind its middle, up on the load bed.
export const bed={back:1.6,up:1.35}
// The nearest camp and whether the player is close enough for it to be built.
export const near=500
export function nearest(x,z){
  let best=null,d=Infinity
  for(const c of camps){const m=middle(c),e=Math.hypot(m.x-x,m.z-z);if(e<d){d=e;best=c}}
  return d<near?best:null
}
// The guards: two at the gate and one on each beat (a second on Paldiski's long south beat).
export function roster(c){
  const list=posts(c).map((q,i)=>({kind:'gate',i,...q}))
  c.patrols.forEach((line,i)=>list.push({kind:'beat',i:list.length,line,phase:i*.37}))
  if(c.id==='paldiski')list.push({kind:'beat',i:list.length,line:c.patrols[1],phase:.5})
  return list
}
// What they say.
export const lines={
  ask:['Seis! Kes tuleb?','Hei! Kes seal on?','Mis see oli?','Kas keegi on seal?','Seis! Parool?'],
  alarm:['Häire! Võõras linnakus!','Häire! Värav kinni!','Häire! Kõik postidele!'],
  tank:['Tank! Keegi võttis tanki!','Kilpkonn põgeneb! Häire!'],
  plane:['Lennuk! Keegi varastas lennuki!'],
  jetpack:['Jetpack! Keegi lendab jetpackiga minema!','Tõusik on läinud! Häire!'],
  lost:['Kadus ära…','Vist oli rebane.','Tundus ainult.'],
  over:['Häire lõpp. Tagasi postidele.','Korras, kõik vaikne.'],
  truck:['Tuttav veok, sõida edasi!','Muona tuli, tere-tere!']
}
export const say=(list,r)=>list[Math.floor(clamp(r,0,.999)*list.length)]
