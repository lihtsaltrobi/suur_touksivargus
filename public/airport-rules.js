// B1395: Tallinn airport by the shared clock. B1575: the planes fly a timetable of real destinations (flights-rules.js):
// they take off and land on runway 08 or 26, whichever points to where they fly, taxi between the runway and their own
// stands at the pier, and are gone beyond the horizon in between. Every player sees the same plane in the same place.
// Pure rules; airport.js draws them.
import {runway,taxiways,aprons} from './airport-data.js'
import {smooth,measured,along,runs,reached} from './ways.js'
import {fleet,bearing,board,minute,cityDay,weekdayOf,midnight,perMinute,daySeconds} from './flights-rules.js'
import {lanes,indoors} from './hangar-rules.js' // B2278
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
  if(indoors(x,z,2)||aprons.some(r=>within(r,x,z)))return true
  return taxiways.some(([w,...q])=>{for(let i=2;i<q.length;i+=2)if(gap(x,z,q[i-2],q[i-1],q[i],q[i+1])<w/2+(more||12))return true;return false})
}
export const paved=(x,z)=>x>box[0]&&x<box[2]&&z>box[1]&&z<box[3]&&(gap(x,z,...runway)<width/2||indoors(x,z,2)||aprons.some(r=>within(r,x,z))||
  taxiways.some(([w,...q])=>{for(let i=2;i<q.length;i+=2)if(gap(x,z,q[i-2],q[i-1],q[i],q[i+1])<w/2)return true;return false}))

// ---- Stands along the pier: the north side nose south, the south side nose north.
const north=2293.8,south=2538.8
const stand=(x,side,kind)=>side==='N'?{x,z:2400-4-26+kinds[kind].length/-2,a:Math.PI,side}:{x,z:2436+4+20+kinds[kind].length/2,a:0,side}
// Planes that wait for whoever flies them (plane.js): the freighter and the three little ones. B2152: the airliners that only
// stood about are gone (rob #23850).
export const parked=[
  {id:'s2',name:'KASTIVEDU',kind:'freighter',look:4,x:4180,z:2318,a:0},
  {id:'s4',name:'',kind:'small',look:5,x:4500,z:2330,a:Math.PI/2},{id:'s5',name:'',kind:'small',look:6,x:4500,z:2362,a:Math.PI/2},{id:'s6',name:'',kind:'small',look:5,x:4500,z:2394,a:Math.PI/2}
].map(q=>({...q,...kinds[q.kind],alt:0,pitch:0,bank:0,speed:0,doing:'seisab',standing:true}))

// ---- B1575: the six planes at the pier fly the timetable in flights-rules.js. Each stands at its own stand, is
// pushed out, taxis to whichever end of runway 08/26 points towards its destination, takes off, turns onto the
// great circle there and is gone beyond the horizon; later it comes in from the same side, lines up, lands and taxis
// back to its stand.
export const stands=[[3895,'N'],[3854,'N'],[3856,'S'],[3898,'S'],[3937,'S'],[3935,'N']]
export const flights=fleet.map((f,i)=>({...f,at:stands[i]}))
const toRunway=[[4004,2542],[4020,2560],[4029,2588],[4029.5,2622],[4051,2653.5],[4108.6,2710],[4134,2734],[4168,2749],[4215,centre(4215)[1]],[4260,centre(4260)[1]]]
const fromNorth=[[3905,north],[3960,2300],[4012,2311],[4034,2337],[4050,2371],[4051,2430],[4051,2494],[4046,2548],[4034,2585],...toRunway.slice(3)]
const turnOff=[[6480,centre(6480)[1]],[6528,centre(6528)[1]],[6572,2727],[6598,2700],[6603.5,2650],[6601,2588],[6584,2558],[6545,2542.8],[6400,2543.6],[5877,2547.3],[5185,2552],[4899,2553.9]]
const toSouth=[[4520,2557],[4300,2558],[4096,2559],[4045,2550.3],[3999,2541.5],[3975,south]]
// Runway 26 (B1575): out across the apron to its north-east corner, down the taxiway there and along taxiway A to its
// east end, onto the runway facing west. In from the east, off along the fast turn-off and back along A, to the north
// stands up the taxiway past the pier's head, so that the two streams meet only on the stretch of A east of the apron.
const across=[[4140,2383],[4330,2381.5],[4398,2383.5],[4428,2410],[4431,2470],[4436,2527],[4462,2551],[4520,2557],[4811.6,2554.5],[5534.3,2549.6],[6400,2543.6],
  [6545,2542.8],[6584,2558],[6601,2588],[6603.5,2650],[6598,2700],[6572,2727],[6528,centre(6528)[1]],[6480,centre(6480)[1]]]
const outNorth=[[3960,2300],[4012,2311],[4036,2337],[4055,2366],[4078,2382]]
const outSouth=[[3984,2538.9],[4008.7,2538.3],[4022.2,2534.2],[4034.5,2525.9],[4046.2,2509.9],[4051.1,2493.3],[4051,2440],[4054.3,2413.2],[4058,2403.7],[4064.2,2397.9],[4075.7,2388.8],[4088.1,2384]]
const inNorth=[[4520,2557],[4300,2558],[4096,2559],[4074,2552],[4061,2539.9],[4052.3,2520.4],[4051.1,2493.3],[4051,2430],[4050,2371],[4034,2337],[4012,2311],[3960,2300]]
const fastOff=[[5560,centre(5560)[1]],[5502.8,2743.2],[5443.7,2741.5],[5395.7,2735.7],[5336.3,2722.1],[5282.8,2703.4],[5216.4,2670.8],[5044.6,2574.6],[5008.3,2561.7],[4977.6,2555],[4962.3,2553.5],[4899,2553.9]]
// Landing and take-off. down: where the wheels touch; up: the run before the nose lifts.
const ends={'08':{down:4480},'26':{down:ex-(4480-wx)}}
const fast=70,glide=.056,off=78,push=2.1,up=33.1**2,climb=.15,cruise=105,steep=2300,high=600
// Height above the ground over the runway line, calm at both ends of the slope.
const rise=(q,k,soft)=>q<=0?0:q<soft?k*q*q/(2*soft):k*(q-soft/2)
const limited=list=>d=>{for(const [to,v] of list)if(d<to)return v;return list.at(-1)[1]}
// Slower through bends: no more than a fifth of a radian a second.
const gently=(way,limit)=>d=>{
  const from=Math.max(0,Math.min(d-9,way.length-18)),a=along(way,from),b=along(way,from+9),c=along(way,from+18)
  return Math.min(limit(d),Math.max(2.4,1.8/Math.max(.01,Math.abs(turned(towards(a,b),towards(b,c))))))
}
const turned=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const towards=([x,z],[u,v])=>Math.atan2(x-u,z-v)
// The runway's height above the sea where planes touch it and where they leave it; heights in the air count from there.
export const level=q=>q.doing==='tõuseb õhku'?39.3:39.2
const hold=6,deg=Math.PI/180
// Runway 08's bearing (east), in radians from north; 26 is the other way.
export const heading08=Math.atan2(ex-wx,-(ez-wz))
const runwayBearing=rw=>rw==='08'?heading08:heading08+Math.PI
// Which end a plane uses. It takes off towards its destination: to the east (08) for Helsinki, Vilnius and Istanbul,
// to the west (26) for the rest. All land on 26, into Tallinn's usual south-westerly wind: they come in from where they
// flew and join the final east of the airport, those from the west after a leg past it to the north or south. (Landing
// on 08 would send them back along taxiway A against the planes taxiing out to 26.)
export const runwayFor=(place,way)=>way==='in'||Math.cos(bearing(place)*deg-heading08)<=0?'26':'08'
// A way in the air from x,z on bearing b0: straight for `first` metres, then a turn of 1.8 km radius (eased in and out)
// onto bearing b1, then straight on for `then` metres. A point every 10 m and the bend (1/m) there, right positive.
export function airway(x,z,b0,b1,first,then){
  const turn=turned(b0,b1),sign=Math.sign(turn),ramp=400,step=10
  let peak=1/1800,flat=Math.abs(turn)/peak-ramp
  if(flat<0){peak=Math.abs(turn)/ramp;flat=0}
  const far=first+2*ramp+flat+then
  const bend=s=>{s-=first;if(s<=0)return 0;if(s<ramp)return sign*peak*s/ramp;s-=ramp;if(s<flat)return sign*peak;s-=flat;return s<ramp?sign*peak*(1-s/ramp):0}
  const line=[[x,z]],bends=[0];let b=b0
  for(let s=0;s<far;s+=step){
    const k=(bend(s)+bend(s+step))/2,mid=b+k*step/2;b+=k*step
    x+=Math.sin(mid)*step;z-=Math.cos(mid)*step;line.push([x,z]);bends.push(bend(s+step))
  }
  return {...measured(line),bends}
}
const banked=(bends,s,v)=>-Math.atan(v*v*(bends[Math.round(s/10)]||0)/9.81)
// On the runway or just above it, in its strip: only one plane at a time may be there.
export const onRunway=q=>{
  if(q.alt>=40)return false
  const ux=(ex-wx)/long,uz=(ez-wz)/long,along=(q.x-wx)*ux+(q.z-wz)*uz,side=Math.abs(-(q.x-wx)*uz+(q.z-wz)*ux)
  return side<45&&along>-600&&along<long+600
}
const long=Math.hypot(ex-wx,ez-wz)
// Low over the runway's line, out to 6 km from either end: 1 flying east, -1 west. No two planes there fly towards
// each other.
const onLine=q=>{
  if(q.alt>=600||q.alt<1)return 0
  const ux=(ex-wx)/long,uz=(ez-wz)/long,along=(q.x-wx)*ux+(q.z-wz)*uz,side=Math.abs(-(q.x-wx)*uz+(q.z-wz)*ux)
  return side<300&&along>-6000&&along<long+6000?Math.sign(Math.sin(-q.a)):0
}
const r=kind=>kinds[kind].length*.18
// Nose wheel and main wheels follow the line.
function roll(way,s,kind){
  const d=r(kind),a=along(way,Math.max(0,s-d)),b=along(way,Math.min(way.length,s+d)),[x,z]=along(way,s)
  return {x,z,a:towards(a,b)}
}
// The ways of each stand: pushed back with the tail to the west, then on forwards to either end; home from taxiway A.
const ground=flights.map((f,i)=>{
  const [X,side]=f.at,s=stand(X,side,f.kind),lane=side==='N'?north:south,k=side==='N'?-1:1
  const bend=f.kind==='prop'?20:26
  const back=measured(smooth([[s.x,s.z-k*6],[s.x,s.z],[s.x,s.z+k*16],[s.x-7,lane-k*9],[s.x-bend,lane-k*.5],[s.x-bend-14,lane]]))
  let from=0;while(Math.hypot(along(back,from)[0]-s.x,along(back,from)[1]-s.z)>.2)from+=.05
  const start=[[s.x-bend-14,lane],[s.x-bend+10,lane]]
  const out={'08':[measured(smooth([...start,...(side==='N'?fromNorth:toRunway).filter(q=>q[0]>s.x+20)]))],
    '26':[measured(smooth([...start,...(side==='N'?outNorth:outSouth).filter(q=>q[0]>s.x+20),...across.slice(0,5)])),measured(smooth(across.slice(4)))]}
  const home=measured(smooth([[4899,2553.9],...(side==='N'?inNorth:toSouth).filter(q=>q[0]>s.x+38||q[0]>3965),[s.x+30,lane],[s.x+10,lane-k*3.5],[s.x+1,lane-k*16],[s.x,s.z+k*9],[s.x,s.z]]))
  return {...f,...kinds[f.kind],i,stand:s,back,from,out,home}
})
// B2278: the two planes in the maintenance hangar (hangar-rules.js) stand on stands 6 and 7, nose to the door. On each working day one of
// them, by turns, leaves in the morning for a flight to try it out, and in the evening another one comes in for its turn, so that one always
// stands there and mostly two; at the weekend nobody works. days: whose weekdays; looks: which planes, one after another. They are in no
// timetable of the terminal and sell no tickets; the tower lets them in between its flights, which fly as if these were not there.
const garage={
  6:{days:[1,3,5],looks:[0,4,7,2,3],places:['Riia','Stockholm','Oslo']},
  7:{days:[2,4],looks:[1,5,1,6],places:['Stockholm','Riia','Kopenhaagen']}
}
const morning='08:10',evening='14:30',turns=70 // after so many days it all begins again
// The n-th plane to come in on a stand, and how many had come before a day: the same for every player.
const lookOf=(q,n)=>q.looks[(n%q.looks.length+q.looks.length)%q.looks.length]
const came=(q,day)=>{const week=Math.floor((day+3)/7),w=weekdayOf(day);return week*q.days.length+q.days.filter(d=>d<w).length}
const kindOf=look=>parked.find(q=>q.look===look)?.kind||fleet.find(f=>f.look===look).kind,nameOf=look=>fleet.find(f=>f.look===look)?.name||parked.find(q=>q.look===look).name
// Straight out of the door, along the yellow line past the small hangars and down the lane to taxiway A, which leads to runway 26; back the same
// way, round the line's bend before the door, and pushed in with the tail first.
const bays=new Map()
function bay(i,look){
  const key=i+'.'+look;if(bays.has(key))return bays.get(key)
  const s=lanes[i],kind=kindOf(look),lane=[[4528,2284.2],[4460,2284.2],[4441,2291],[4430.5,2310]]
  const g={i,name:nameOf(look),kind,look,...kinds[kind],stand:{x:s.x,z:s.z,a:s.a},
    out:{'26':[measured(smooth([[s.x,s.z],[4620,s.z],[4592,s.z],[4562,(s.z+2284.2*2)/3],...lane,[4430.8,2440],across[4]])),measured(smooth(across.slice(4)))]},
    home:measured(smooth([[4899,2553.9],[4520,2557],[4462,2551],[4436,2527],[4431,2470],[4430.5,2310],[4441,2291],[4460,2284.2],[4528,2284.2],[4541,2286.6],[4551.5,2294.5],[4557,2307],[4557.5,2322],[4557.5,2336],[4557.5,2352]])),
    tug:measured(smooth([[4557.5,2352],[4557.5,s.z+24],[4563,s.z+7],[4580,s.z],[4600,s.z],[s.x,s.z]]))}
  bays.set(key,g);return g
}
const at=(g,doing,o,speed,alt=0,pitch=0,bank=0)=>({id:g.i,name:g.name,kind:g.kind,look:g.look,length:g.length,span:g.span,high:g.high,...o,speed,doing,alt,pitch,bank})
// A run of a plane over its ways: the parts one after another, each {time, at(t)}, and where it is every second.
// k: when it stops at a point where it may wait for the way ahead to clear.
function joined(parts,lead,k=Infinity){
  const time=parts.reduce((n,q)=>n+q.time,0)
  const place=t=>{for(const q of parts){if(t<q.time)return q.at(t);t-=q.time}return parts.at(-1).at(parts.at(-1).time)}
  const n=Math.ceil(time)+1,seen=new Float32Array(n*6)
  for(let i=0;i<n;i++){const q=place(i);seen.set([q.x,q.z,q.alt,onRunway(q)?1:0,Math.max(q.length,q.span)/2,onLine(q)],i*6)}
  // A second either way to spare.
  for(const k of [3,5]){const was=seen.filter((_,i)=>i%6===k);for(let i=0;i<n;i++)seen[i*6+k]=[was[i-1],was[i],was[i+1]].find(v=>v)??0}
  return {time,lead,k,place,seen}
}
// Where a run is t seconds after its start, when it waits w seconds at its holding point.
const held=(run,w,t)=>t<run.k?t:t<run.k+w?run.k:t-w
const made=new Map()
// Out: pushed back, engines started, taxied out, lined up, and off along the runway into the air. B2278: out of the hangar straight ahead.
function leaving(g,place){
  const key=g.i+'.'+g.look+'>'+place;if(made.has(key))return made.get(key)
  const rw=runwayFor(place,'out'),b=runwayBearing(rw),[first,out=first]=g.out[rw],[x,z]=along(out,out.length)
  const fly=airway(x,z,b,bearing(place)*deg,up+1300,3500),taxi=way=>runs(way,gently(way,limited([[way.length-420,way.length>2000?13:8],[way.length-60,9],[1e9,6]])),{up:.5,down:.6})
  const g0=g.back?runs({length:g.back.length-g.from},()=>1.6,{up:.25}):{time:0},g1=out===first?taxi(out):runs(first,gently(first,()=>9),{up:.5,down:.6}),g12=out===first?null:taxi(out)
  const g2=runs(fly,d=>d<up+steep?off:cruise,{up:push,to:cruise})
  const pushed=t=>{if(!g.back)return g.stand;const o=roll(g.back,g.from+reached(g0,t).s,g.kind);return {...o,a:o.a+Math.PI}}
  const parts=[
    ...g.back?[{time:g0.time,at:t=>at(g,'lükatakse välja',pushed(t),reached(g0,t).speed)}]:[],
    {time:hold,at:()=>at(g,'käivitab mootorid',pushed(g0.time),0)},
    {time:g1.time,at:t=>{const c=reached(g1,t);return at(g,'ruleerib rajale',roll(first,c.s,g.kind),c.speed)}},
    ...g12?[{time:g12.time,at:t=>{const c=reached(g12,t);return at(g,'ruleerib rajale',roll(out,c.s,g.kind),c.speed)}}]:[],
    {time:hold,at:()=>at(g,'rajal',roll(out,out.length,g.kind),0)},
    {time:g2.time,at:t=>{
      const c=reached(g2,t),over=c.s-up,o=roll(fly,c.s,g.kind)
      // Steep at first, flatter once it has its speed.
      return at(g,'tõuseb õhku',o,c.speed,rise(Math.min(over,steep),climb,420)+.08*Math.max(0,over-steep),
        over<-140?0:over<0?.09*(1+over/140):over<steep?Math.min(.2,.09+over/900*.11):Math.max(.1,.2-(over-steep)/2000*.1),banked(fly.bends,c.s,c.speed))
    }}]
  const q=joined(parts,g0.time+hold+g1.time+(g12?.time??0)+hold,g12?g0.time+hold+g1.time:Infinity);q.runway=rw;made.set(key,q);return q
}
// In: from the destination's side onto the runway's line, down and along it, off and home to the stand.
function coming(g,place){
  const key=g.i+'.'+g.look+'<'+place;if(made.has(key))return made.get(key)
  const rw=runwayFor(place,'in'),e=ends[rw],b=runwayBearing(rw),[x,z]=centre(e.down)
  // Those from behind the runway's far end fly past the airport first, on a leg 3.6 km to one side of it.
  const to=bearing(place)*deg,sky=airway(x,z,b+Math.PI,to,4500,4000+7000*Math.max(0,-Math.cos(to-b-Math.PI))),n=sky.line.length,bends=sky.bends.map((v,j)=>-sky.bends[n-1-j])
  const exit=smooth(rw==='08'?turnOff:fastOff),[u,v]=exit[0],steps=Math.ceil(Math.hypot(u-x,v-z)/10)
  const land=measured([...sky.line.slice().reverse(),...Array.from({length:steps-1},(_,m)=>[x+(u-x)*(m+1)/steps,z+(v-z)*(m+1)/steps]),...exit])
  const touch=sky.length,leave=touch+Math.hypot(u-x,v-z)
  const g3=runs(land,gently(land,d=>d<touch-6000?cruise:d<touch?fast:d<leave?Math.sqrt(400+2*(fast*fast-400)/(leave-touch)/2*(leave-d)):d<leave+300?20:13),{up:.5,down:1.5,from:cruise,to:10})
  const g4=runs(g.home,gently(g.home,d=>g.home.length-d<45?3:g.home.length-d<500?7:11),{up:.5,down:.7,from:10})
  const g5=g.tug&&runs(g.tug,()=>1.6,{up:.25})
  const parts=[
    {time:g3.time,at:t=>{
      const c=reached(g3,t),o=roll(land,c.s,g.kind),left=touch-c.s,air=left>0
      return at(g,air?'maandub':'ruleerib väravasse',o,c.speed,air?Math.min(high,rise(left,glide,260)):0,
        air?.05+.04*Math.max(0,1-left/260):c.s<touch+160?.09*(1-(c.s-touch)/160):0,air?banked(bends,c.s,c.speed):0)
    }},
    {time:g4.time,at:t=>{const c=reached(g4,t);return at(g,g5?'ruleerib angaari':'ruleerib väravasse',roll(g.home,c.s,g.kind),c.speed)}},
    ...g5?[{time:hold,at:()=>at(g,'ootab puksiiri',roll(g.home,g.home.length,g.kind),0)},
      {time:g5.time,at:t=>{const c=reached(g5,t),o=roll(g.tug,c.s,g.kind);return at(g,'lükatakse angaari',{...o,a:o.a+Math.PI},c.speed)}}]:[]]
  const q=joined(parts,timeAt(g3,touch));q.runway=rw;made.set(key,q);return q
}
// Seconds from the start of a run until it is s metres along.
function timeAt({t,d},s){const i=Math.min(t.length-1,Math.floor(s/d));return t[i]}
// Seconds into run a (started at s, waiting wa) when it comes too close to run b, or both use the runway at once; -1 if never.
function clash(a,s,wa,b,u,wb){
  const from=Math.ceil(Math.max(s,u)),to=Math.min(s+a.time+wa,u+b.time+wb),p=a.seen,q=b.seen
  for(let t=from;t<=to;t++){
    const i=Math.floor(held(a,wa,t-s))*6,j=Math.floor(held(b,wb,t-u))*6
    if(p[i+3]&&q[j+3]||p[i+5]*q[j+5]<0)return t-s
    if(Math.abs(p[i+2]-q[j+2])<40&&Math.hypot(p[i]-q[j],p[i+1]-q[j+1])<p[i+4]+q[j+4]+12)return t-s
  }
  return -1
}
// The shortest wait at the holding point that lets a run started at s pass all the others; -1 if none will do.
function fit(run,s,placed){
  for(let w=0;w<=(run.k<Infinity?240:0);w+=4){
    let ok=true
    for(const o of placed){const t=clash(run,s,w,o.run,o.start,o.wait);if(t<0)continue;if(t<run.k)return -1;ok=false;break}
    if(ok)return w
  }
  return -1
}
const turnaround=60
// A weekday's trips, seconds after midnight: when each run starts. Like a tower, later runs wait until the way is free:
// a plane waits at the gate, or circles a little longer before it comes in.
const days=new Map()
export function plan(weekday){
  if(days.has(weekday))return days.get(weekday)
  const trips=new Map(),moves=[]
  for(const e of board(weekday)){
    const g=ground[e.stand],run=e.way==='out'?leaving(g,e.place):coming(g,e.place),key=e.stand+'.'+e.trip
    if(!trips.has(key))trips.set(key,{stand:e.stand,place:e.place})
    const trip=trips.get(key);trip[e.way]={run,wish:e.minute*perMinute-run.lead}
    moves.push(trip[e.way])
  }
  moves.sort((a,b)=>a.wish-b.wish)
  const placed=[],free=new Map()
  for(const m of moves){
    const trip=[...trips.values()].find(q=>q.out===m||q.in===m),dep=trip.out===m
    let s=Math.max(m.wish,dep?free.get(trip.stand)??-1e9:trip.out.start+trip.out.run.time+trip.out.wait+20),w=-1
    for(;s<m.wish+1800&&(w=fit(m.run,s,placed))<0;s+=4);
    m.start=s;m.wait=Math.max(0,w);placed.push(m)
    if(!dep)free.set(trip.stand,s+m.run.time+turnaround)
  }
  const out=[...trips.values()].sort((a,b)=>a.out.start-b.out.start)
  days.set(weekday,out);return out
}
// B2278: the same for the hangar's two planes: placed after the day's flights, so that none of those waits for them. out and in are
// two planes: `look` of the one that leaves, `next` of the one that comes.
const served=new Map()
export function service(day){
  const key=(day%turns+turns)%turns,weekday=weekdayOf(day);if(served.has(key))return served.get(key)
  if(!Object.values(garage).some(q=>q.days.includes(weekday)))return []
  const placed=plan(weekday).flatMap(q=>[q.out,q.in]),out=[]
  const put=(run,wish)=>{
    let s=wish,w=-1
    for(;s<wish+1800&&(w=fit(run,s,placed))<0;s+=4);
    const m={run,wish,start:s,wait:Math.max(0,w)};placed.push(m);return m
  }
  for(const [id,q] of Object.entries(garage)){
    if(!q.days.includes(weekday))continue
    const stand=+id,n=came(q,key),look=lookOf(q,n),next=lookOf(q,n+1),place=q.places[n%q.places.length]
    const go=put(leaving(bay(stand,look),place),minute(morning)*perMinute)
    out.push({stand,place,look,next,out:go,in:put(coming(bay(stand,next),place),Math.max(minute(evening)*perMinute,go.start+go.run.time+go.wait+20))})
  }
  served.set(key,out);return out
}
export const hangarStands=Object.keys(garage).map(Number)
const trips=day=>[...plan(weekdayOf(day)),...service(day)]
// Which plane stands in the hangar on a stand, or stood there last, at a time (one taken from there says when, airport.js).
export function serviced(stand,time){
  const day=cityDay(time),q=service(day).find(o=>o.stand===stand),key=(day%turns+turns)%turns
  return bay(stand,q?time>=midnight(day)+q.in.start?q.next:q.look:lookOf(garage[stand],came(garage[stand],key)))
}
// What stands in the hangar at a time of the city clock: {id, name, kind, look, …}, and what goes on there next the same day: {way, name, kind, at}.
export const inHangar=(time,taken={})=>traffic(time,taken).filter(q=>hangarStands.includes(q.id)&&indoors(q.x,q.z))
export function nextService(time){
  const d=cityDay(time);let best=null
  for(const q of service(d))for(const [way,m,look] of [['out',q.out,q.look],['in',q.in,q.next]]){
    const at=midnight(d)+(way==='out'?m.start:m.start+m.run.time+m.wait)
    if(at>time&&(!best||at<best.at))best={way,at,stand:q.stand,name:nameOf(look),kind:kindOf(look)}
  }
  return best
}
// B1581: one departure of a city day, for the passenger who rides it (flight.js): seconds of the city clock when it is
// pushed back (start), when its take-off run begins (roll) and when its run is over, turned onto its course (end), and
// where it is at a time in between. null if that plane does not fly there that day.
export function departure(day,stand,place){
  const q=plan(weekdayOf(day)).find(o=>o.stand===stand&&o.place===place)
  if(!q)return null
  const {run,wait}=q.out,start=midnight(day)+q.out.start
  let t=0;while(t<run.time&&run.place(t).doing!=='tõuseb õhku')t++
  return {stand,place,name:ground[stand].name,kind:ground[stand].kind,start,roll:start+t+(t>=run.k?wait:0),end:start+run.time+wait,
    at:time=>({...run.place(Math.min(run.time,held(run,wait,Math.max(0,time-start)))),place,way:'out'})}
}
// B2152: a plane of the timetable taken from its gate at `at` (plane.js): the trip it misses, and when the next plane comes in
// for that stand: until then there is none (in the hangar a day at the most: its next one may be days away). Kept for the last ask of each stand.
const missing=new Map()
export function missed(stand,at){
  const was=missing.get(stand);if(was?.at===at)return was
  for(let d=cityDay(at)-1;d<cityDay(at)+9;d++)for(const q of trips(d))if(q.stand===stand&&midnight(d)+q.out.start>at){
    const o={at,place:q.place,start:midnight(d)+q.out.start,till:stand in garage?Math.min(at+daySeconds,midnight(d)+q.in.start):midnight(d)+q.in.start};missing.set(stand,o);return o
  }
  return {at,place:'',start:at,till:at+2700}
}
export const away=(stand,at,time)=>at!==undefined&&time>=at&&time<missed(stand,at).till
// Every plane that can be seen at this time (seconds of the city clock): place, heading, height above the ground,
// pitch (nose up) and bank. A plane between its take-off and its landing is away, and so is one that was taken: taken is
// when each stand's was, by the stand's number (B2152).
export function traffic(time,taken={}){
  const today=cityDay(time),list=[],busy=new Set()
  for(const d of [today-1,today]){
    const base=midnight(d)
    for(const q of trips(d)){
      const t0=base+q.out.start,t1=base+q.in.start,{run,wait}=q.out
      if(time<t0||time>=t1+q.in.run.time||away(q.stand,taken[q.stand],time))continue
      busy.add(q.stand)
      const o=time<t0+run.time+wait?{...run.place(held(run,wait,time-t0)),way:'out'}:time>=t1?{...q.in.run.place(time-t1),way:'in'}:null
      if(o)list.push({...o,place:q.place})
    }
  }
  for(const g of ground)if(!busy.has(g.i)&&!away(g.i,taken[g.i],time))list.push(at(g,'väravas',g.stand,0))
  for(const i of hangarStands)if(!busy.has(i)&&!away(i,taken[i],time)){const g=serviced(i,time);list.push(at(g,'hoolduses',g.stand,0))} // B2278
  return list
}
// The points that stick out furthest: nose, tail and wing tips.
export function tips({x,z,a,length,span},grow=0){
  const c=-Math.sin(a),s=-Math.cos(a),l=length/2+grow,w=span/2+grow
  return [[l,0],[-l,0],[-l*.1,w],[-l*.1,-w],[0,0],[l*.5,0],[-l*.5,0],[0,w*.5],[0,-w*.5]].map(([u,v])=>[x+c*u-s*v,z+s*u+c*v])
}
