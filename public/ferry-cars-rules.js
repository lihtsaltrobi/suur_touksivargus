// B2387: the cars that cross with the ferries, each ONE car from the road it comes by until it is among the traffic of the other side: which cars a
// departure has, where each waits and stands on the deck, and the ways it drives between, by its wheels (vehicle-trip.js). Left alone a car is where the
// clock has it, the same for everybody and without a word sent. Blocked, struck or late it is a small state that is stepped on from a word of whoever is
// nearest (ferry-queue.js): how far along which way, how fast, when. The clock stays its plan: it is late, never put somewhere else. Pure rules.
import {lines,layout,ramp,raise,ferry,toLocal,toWorld,departures,clock} from './ferry-rules.js'
import {yards,inYard,laneAt,quayFrame,hours,bar,LANE} from './ferry-harbour-rules.js'
import {roads} from './ferry-roads-data.js'
import {hulls} from './thing-rules.js'
import {tow,paints as heavyPaints} from './trucks-rules.js'
import {paints as carPaints} from './traffic.js'
import {mixAt} from './car-mix-rules.js'
import {drivenTrip,wayOf} from './vehicle-trip.js'
import {wrap} from './drive-rules.js'
import {smooth} from './ways.js'
import {hashAt} from './snow-bank-rules.js'

// m/s on the road and in a harbour. GAP: m between two that wait, PAY: s at the booth, HOLD: m more than its length one needs for the next to follow.
export const ROAD=14,SPEED=6.5,GAP=1.5,PAY=4
const pace=SPEED/ROAD,DECKGAP=1.5
export const other=y=>yards.find(o=>o.berth.line===y.berth.line&&o.berth.end!==y.berth.end)
// How far a vehicle reaches before and behind its middle, with what it tows.
export function reach(type){
  const l=hulls[type].size[1]/2,t=tow[type];return [l,t?Math.max(l,t.hitch+t.to):l]
}
const long=type=>{const [a,b]=reach(type);return a+b}

// ---- Which cars. A yard's mix is that of both shores: who lives here and who goes home.
const mixes=new Map()
function mixOf(y){
  let m=mixes.get(y.i);if(m)return m
  m=new Map();for(const q of [y,other(y)])for(const [type,n] of Object.entries(mixAt(...q.at)))if(hulls[type]&&carPaints[type])m.set(type,(m.get(type)||0)+n)
  mixes.set(y.i,m=[...m]);return m
}
export const kindsAt=y=>[...mixOf(y).map(q=>q[0]),'Van','Truck',...y.big?['Rig']:[]]
const picked=(m,f)=>{let sum=m.reduce((n,q)=>n+q[1],0)*f;for(const [type,n] of m)if((sum-=n)<0)return type;return m[0][0]}
const colours=type=>heavyPaints[type]||carPaints[type]
// How much a car would look like those beside it: the same body or the same paint.
const alike=(type,color,by)=>by.reduce((n,q)=>n+(q.type===type?2:0)+(q.color===color?1:0)+(q.type===type&&q.color===color?4:0),0)
function choose(y,roll,by,heavy){
  let best=null
  for(let k=0;k<14;k++){
    const type=heavy||picked(mixOf(y),roll(k*2)),list=colours(type),color=list[Math.floor(roll(k*2+1)*list.length)],n=alike(type,color,by)
    if(!best||n<best.n)best={type,color,n};if(!n)break
  }
  return best
}

// ---- The cars of one departure. id: as the cars of the traffic have theirs (the tile, and a number no other ever has), so that plate, rust and all else
// that goes by it stay with the car when it is taken. lane, slot: where it waits, m from the stop line to its middle; order: its turn on board and ashore;
// u, v: its place on the deck, u below 0 away from this quay. come: when it starts on the road, load, leave: when it drives on board and ashore.
const KEY=10000
export const numberOf=(y,time,i)=>KEY+(Math.round(time/y.q.headway)*yards.length+y.i)*32+i
// The yard, the departure's number and the car's, of such a number; null for another.
export function ofNumber(n){
  if(!Number.isSafeInteger(n)||n<KEY)return null
  n-=KEY;const i=n%32,k=(n-i)/32,y=yards[k%yards.length];return {y,i,count:(k-k%yards.length)/yards.length}
}
// Its departure: the one whose number that is.
export function timeOf({y,count}){const t=(count-1)*y.q.headway;return departures(y.q,y.berth.end,t,3).map(d=>d.time).find(d=>Math.round(d/y.q.headway)===count)}
// How much later than one of an ordinary length the next may follow.
const after=type=>Math.max(0,long(type)-4.7)*.3
export function tripOf(y,time){
  const {q}=y,h=hours(q),seed=Math.round(time/7.5)%100003,r=(k,n)=>hashAt(seed,k*17+y.i*131,n),L=y.taken.length,key=y.i+'@'+Math.round(time)
  // Fewer by night (22–6 on the city's clock), never none.
  const hour=+clock(time).slice(0,2),share=hour>=22||hour<6?.45:1,count=Math.max(2,Math.round(h.most*share*(.62+.38*r(1,3))))
  // They are at the booths from soon after the ferry before has taken its own until a little before this one lets them on.
  const from=time-q.headway-q.dock+h.mine+20,to=time-q.dock+h.open-34,cars=[],full=Array(L).fill(1.5),rows=Array.from({length:L},()=>[])
  let heavies=0,gate=null
  for(let i=0;i<count;i++){
    const f=r(i+3,13),roll=k=>r(i+3,40+k)
    let heavy=f<.1?'Van':heavies>1?null:f<.19?'Truck':y.big&&f<.25?'Rig':null
    const l=full.indexOf(Math.min(...full)),beside=[rows[l].at(-1),...[l-1,l+1].flatMap(k=>rows[k]&&Math.abs(y.taken[k]-y.taken[l])===1?rows[k].slice(-2):[]),cars.at(-1)].filter(Boolean)
    let c=choose(y,roll,beside,heavy)
    if(full[l]+long(c.type)>y.long-1&&heavy&&heavy!=='Van'){heavy=null;c=choose(y,roll,beside,null)}
    if(full[l]+long(c.type)>y.long-1)break
    if(heavy&&heavy!=='Van')heavies++
    const lane=y.taken[l],w=laneAt(y,lane),[front,back]=reach(c.type),slot=full[l]+front;full[l]+=front+back+GAP
    // The booth on its side, but not the one the car before is still at.
    gate=[...y.gates].sort((a,b)=>Math.abs(a-w)-Math.abs(b-w)).find(g=>g!==gate)
    const car={i,type:c.type,color:c.color,lane,slot,front,back,row:rows[l].length,gate,due:from+(to-from)*(i+.25+.5*r(i+3,9))/count,ways:[]}
    car.id=Math.round(y.at[0]/300)*300+','+Math.round(y.at[1]/300)*300+','+(car.n=numberOf(y,time,i))
    rows[l].push(car);cars.push(car)
  }
  // Of one lane all drive on before the next.
  const o=layout(q.size),deep=-(o.hinge-o.taper),lanes=o.lanes.filter(v=>v).sort((a,b)=>Math.abs(b)-Math.abs(a)||a-b),fill=lanes.map(v=>deep+(y.big&&Math.abs(v)<4?1.8:0))
  // One after another they pass the stop line, and ashore the deck's door: who has further to go there sets off so much earlier, after the one before it in its lane.
  let pass=time-q.dock+h.open,off=time+q.sail+h.off,order=0
  const begun=new Map(),sets=(at,far,key)=>{const t=Math.max(at-far/SPEED-1.6,begun.get(key)??-Infinity);begun.set(key,t+1.7);return t}
  for(const c of rows.flat()){
    // The lorries keep to the inner lanes.
    let k=-1;for(let j=0;j<lanes.length;j++)if((c.type==='Van'||!heavyPaints[c.type]||!y.big||Math.abs(lanes[j])<4)&&(k<0||fill[j]<fill[k]-.01))k=j
    c.order=order++;c.u=fill[k]+c.front;c.v=lanes[k];fill[k]+=c.front+c.back+DECKGAP
    const by=cars.filter(b=>b.order<c.order&&Math.abs(b.v-c.v)<3.1&&Math.abs(b.u-c.u)<9)
    if(by.some(b=>b.type===c.type&&b.color===c.color))c.color=colours(c.type).find(p=>!by.some(b=>b.color===p))??c.color
    pass+=h.step+after(c.type)*.5;off+=h.offStep+after(c.type)*.5
    c.load=sets(pass,c.slot,'lane'+c.lane);c.leave=sets(off,q.length/2+c.u,'deck'+k)
    pass=Math.max(pass,c.load+c.slot/SPEED+1.6)+after(c.type)*.5;off=Math.max(off,c.leave+(q.length/2+c.u)/SPEED+1.6)+after(c.type)*.5
  }
  return {key,y,q,time,k:departures(q,y.berth.end,time-1,1)[0].k,end:y.berth.end,other:other(y),cars}
}
// The departures whose cars may be about at time t, for the yard y: the next two, and those that have sailed until their cars are off and away.
export function tripTimes(y,t){const d=departures(y.q,y.berth.end,t,2).map(d=>d.time),n=Math.ceil((y.q.sail+260)/y.q.headway);for(let k=1;k<=n;k++)d.push(d[0]-k*y.q.headway);return d}

// ---- The ways. Leg 0 comes by the road to the booth, 1 goes to its place in the lane, 2 on board to its place there, 3 ashore and away by the road.
const docks=new Map()
// How a ferry lies at a yard's quay.
export function dockOf(y){
  let s=docks.get(y.i);if(!s){const d=departures(y.q,y.berth.end,1e6,1)[0];docks.set(y.i,s=ferry(y.q,d.k,d.time-y.q.dock/2))}
  return s
}
const P=({x,z})=>[x,z],onDeck=(y,u,v)=>{const s=y.berth.end?1:-1;return P(toWorld(dockOf(y),s*u,s*v))} // u towards the quay
const slowly=(points,k=pace)=>smooth(points).map(([x,z])=>[x,z,k])
const key=y=>y.berth.harbour+':'+y.line
// n: how many ferries it has missed: then it stands in the middle lane, which the clock's own leave free.
const placeOn=(y,c,n)=>n?[-(layout(y.q.size).hinge-layout(y.q.size).taper)+c.front+(c.i%3)*(y.big?7:6.5),0]:[c.u,c.v]
function lineOf(trip,c,leg,n){
  const {y}=trip,o=trip.other,w=laneAt(y,c.lane),L=y.q.length,G=(s,w)=>P(inYard(y,s,w))
  if(leg===0){const {come}=roads[key(y)];return [...come,...slowly([come.at(-1).slice(0,2),...y.way,G(y.end+1,c.gate),G(y.booth+.5,c.gate)]).slice(1)]}
  if(leg===1)return slowly([G(y.booth+.5,c.gate),G(y.arm-1,c.gate),G(Math.max(c.slot+4,y.long-4),w),...c.slot+9<y.long-4?[G(c.slot+4,w)]:[],G(c.slot,w)])
  if(leg===2){
    const [u,v]=placeOn(y,c,n),door=L/2-2,wide=y.big?16:12
    return slowly([G(c.slot,w),...c.slot>3?[G(1,w)]:[],...y.out,y.tip,onDeck(y,door,0),...door-wide>u+4?[onDeck(y,door-wide,v)]:[],onDeck(y,u+3,v),onDeck(y,u,v)])
  }
  // Ashore over the other end's ramp: what was away from the quay it came from is now towards the quay there.
  const [u,v]=placeOn(y,c,n),door=L/2-2,wide=y.big?16:12,{away}=roads[key(o)]
  const harbour=slowly([onDeck(o,-u,-v),...door-wide>-u+2?[onDeck(o,door-wide,-v)]:[],onDeck(o,door,0),...o.leave,away[0].slice(0,2)])
  // At the end it draws up at the side of the road, each a car's length before the one that went ahead.
  const way=wayOf(away),end=way.length-4-c.order*11,q={},tail=[]
  for(let m=0;m<=end;m+=m>end-34?3:Math.min(12,Math.max(3,end-33-m))){way.on(m,q);const f=Math.max(0,Math.min(1,(m-end+30)/22)),off=2.5*f*f*(3-2*f);tail.push([q.x-q.dz*off,q.z+q.dx*off,q.pace])}
  return [...harbour,...tail.slice(1)]
}
// A way driven: pose(s), speed(s) and when(s) by the metres driven, at(t) by the seconds. S metres, T seconds.
const STEP=.1
function track(line,o){
  const r=drivenTrip(line,ROAD,o),n=Math.round(r.seconds/STEP)+1,q={},x=new Float64Array(n),z=new Float64Array(n),a=new Float64Array(n),v=new Float32Array(n),s=new Float64Array(n)
  for(let i=0;i<n;i++){r.at(i*STEP,q);x[i]=q.x;z[i]=q.z;a[i]=q.a;v[i]=q.v;if(i)s[i]=s[i-1]+Math.hypot(x[i]-x[i-1],z[i]-z[i-1])*(q.v<-.01||v[i-1]<-.01?-1:1)}
  // Where it first backs out the metres go on all the same: they only count how far along its drive it is.
  for(let i=1;i<n;i++)if(s[i]<s[i-1]+1e-6)s[i]=s[i-1]+Math.max(1e-6,Math.hypot(x[i]-x[i-1],z[i]-z[i-1]))
  const S=s[n-1],seek=m=>{let lo=1,hi=n-1;while(lo<hi){const k=lo+hi>>1;if(s[k]<m)lo=k+1;else hi=k}return lo}
  const mix=(i,f,out)=>{out.x=x[i-1]+(x[i]-x[i-1])*f;out.z=z[i-1]+(z[i]-z[i-1])*f;out.a=a[i-1]+(a[i]-a[i-1])*f;out.s=s[i-1]+(s[i]-s[i-1])*f;out.v=v[i-1]+(v[i]-v[i-1])*f;return out}
  const part=(i,m)=>Math.max(0,Math.min(1,(m-s[i-1])/(s[i]-s[i-1]||1)))
  return {S,T:(n-1)*STEP,
    pose(m,out={}){const i=seek(m);return mix(i,part(i,m),out)},
    speed(m){const i=seek(m),f=part(i,m);return v[i-1]+(v[i]-v[i-1])*f},
    when(m){const i=seek(m);return (i-1+part(i,m))*STEP},
    at(t,out={}){const u=Math.max(0,Math.min(n-1,t/STEP)),i=Math.max(1,Math.min(n-1,Math.ceil(u)));return mix(i,u-i+1,out)}}
}
const round=q=>[Math.round(q.x*100)/100,Math.round(q.z*100)/100,Math.round(wrap(q.a)*1000)/1000]
// The same place for a ferry at the other end's quay: what stood on the deck at y's stands there at o's.
function across(y,o,[x,z,a]){const d=dockOf(y),e=dockOf(o),{u,v}=toLocal(d,x,z),q=toWorld(e,u,v);return [q.x,q.z,a+e.a-d.a]}
// The line of a leg from where a car stands beside it, and round something if need be. o: [m to the right, over how many m, m it first backs].
function onward(line,p,o){
  const way=wayOf(line),from=way.nearest(p[0],p[1],way.length/2,way.length),q={},out=[],off=o?.[0]||0,over=o?.[1]||0
  way.on(from,q);out.push([p[0],p[1],q.pace])
  const begin=from+(off?2:3)
  for(let m=begin;m<Math.min(way.length-.5,from+over+8);m+=1.5){way.on(m,q);const e=Math.min(1,(m-from)/5,Math.max(0,from+over-m)/6),f=Math.max(0,e);out.push([q.x-q.dz*off*f,q.z+q.dx*off*f,Math.min(q.pace,off?.3:1)])}
  let m=0;for(let i=0;i<line.length;i++){if(i)m+=Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]);if(m>from+over+9)out.push(line[i])}
  if(out.length<2||Math.hypot(out.at(-1)[0]-line.at(-1)[0],out.at(-1)[1]-line.at(-1)[1])>.01)out.push(line.at(-1))
  return out
}
// The way of a leg. st: its state where that is no longer the plan's: n ferries missed, p [x, z, a] where it set off from, o: round what.
export function wayFor(trip,c,leg,st=null){
  const n=leg>1&&st?.n||0,p=st?.p||null,o=st?.o||null
  if(!n&&!p)return c.ways[leg]??=track(lineOf(trip,c,leg,0),leg?{type:c.type,rest:true,from:starts(trip,c,leg)}:{type:c.type})
  const name=[leg,n,p,o].join();if(c.own?.name===name)return c.own.way
  const line=lineOf(trip,c,leg,n),from=p?{x:p[0],z:p[1],a:p[2]}:starts(trip,c,leg,n)
  const way=track(p?onward(line,p,o):line,{type:c.type,rest:true,from,back:o?.[2]||0});c.own={name,way};return way
}
// Where a leg of the plan begins: exactly where the one before it ended.
function starts(trip,c,leg,n=0){
  if(leg===3&&n){const y=trip.y,[u,v]=placeOn(y,c,n),[x,z]=onDeck(trip.other,-u,-v);return {x,z,a:dockOf(trip.other).a+(trip.end?0:Math.PI)+Math.PI}}
  const w=wayFor(trip,c,leg-1),q=w.pose(w.S);if(leg<3)return q
  const [x,z,a]=across(trip.y,trip.other,[q.x,q.z,q.a]);return {x,z,a}
}
export const madeWay=(c,leg)=>!!c.ways[leg]

// ---- The plan: {l: leg, s: m along it, since: s since it set off on it (below 0: it still waits), v}. null before it is on the road. A car between two legs
// stands at the beginning of the next. lead: how long the first leg takes one, so that it is at the booth when it is due.
const leads=new Map()
const lead=trip=>{let t=leads.get(trip.y.i);if(t===undefined)leads.set(trip.y.i,t=wayFor(trip,trip.cars[0],0).T);return t}
export const begins=(trip,c)=>c.due-lead(trip)
const booth=(trip,c)=>begins(trip,c)+wayFor(trip,c,0).T+PAY
export function planned(trip,c,t,out={}){
  out.n=0;out.m=0;out.p=out.o=null;out.l=0;out.s=0;out.v=0
  if(t>=c.leave)out.l=3;else if(t>=c.load)out.l=2
  const begin=out.l===3?c.leave:out.l===2?c.load:begins(trip,c);if(t<begin)return null
  let way=wayFor(trip,c,out.l),since=t-begin
  if(!out.l&&since>=way.T){out.l=1;way=null;since=t-booth(trip,c);if(since>0){way=wayFor(trip,c,1);if(since>=way.T){out.l=2;since=t-c.load}}}
  else if(out.l===2&&since>=way.T){out.l=3;since=t-c.leave}
  out.since=since
  if(since>0&&way){way.at(since,q0);out.s=Math.min(way.S,q0.s);out.v=since>=way.T?0:q0.v}
  out.done=out.l===3&&since>0&&since>=way.T
  return out
}
const q0={}

// ---- Where that is in the world now: at sea a car on the deck goes with the ferry.
const shipOf=(trip,st)=>(trip.k+st.n)%trip.q.ships.length
// Whether a place is on the deck of the ferry at yard y.
const aboardAt=(y,x,z)=>{const {u,v}=quayFrame(y,x,z);return u<-.6&&u>-y.q.length-4&&Math.abs(v)<y.q.beam}
export function poseOf(trip,c,st,t,out={}){
  const way=wayFor(trip,c,st.l,st.p||st.n?st:null);way.pose(st.s,out);out.v=st.v
  return seen(trip,st,t,out)
}
// A place in the frame of the quays to where it is now. deck: on the ferry; ship: how that is now.
export function seen(trip,st,t,out){
  const y=st.l===3?trip.other:trip.y;out.ship=null;out.deck=st.l>1&&aboardAt(y,out.x,out.z);out.yard=y
  if(!out.deck)return out
  const s=ferry(trip.q,shipOf(trip,st),t),d=dockOf(y);out.ship=s
  if(s.doing==='kai'&&s.at===y.berth.end)return out
  const {u,v}=toLocal(d,out.x,out.z),q=toWorld(s,u,v);out.x=q.x;out.z=q.z;out.a+=s.a-d.a;return out
}
// And back: a place in the world now as the state's own p.
export function kept(trip,st,t,{x,z,a}){
  const y=st.l===3?trip.other:trip.y
  if(st.l>1){
    const s=ferry(trip.q,shipOf(trip,st),t),d=dockOf(y)
    if(!(s.doing==='kai'&&s.at===y.berth.end)){const {u,v}=toLocal(s,x,z);if(Math.abs(u)<trip.q.length/2+1&&Math.abs(v)<trip.q.beam/2+1){const q=toWorld(d,u,v);return round({...q,a:a+d.a-s.a})}}
  }
  return round({x,z,a})
}

// ---- One that is not where the plan has it: {l, n, m, p, o, s, v, t}, stepped on. n: ferries missed, m: times it was carried back because it could not get off.
const UP=2.2,DOWN=7,BRAKE=3.2,BACK=1.5
const sails=(trip,st)=>trip.time+st.n*trip.q.headway,lands=(trip,st)=>sails(trip,st)+trip.q.sail+st.m*trip.q.period
export function startsAt(trip,c,st){
  const h=hours(trip.q),turn=(c.i%3)*2.5
  if(st.l===0)return begins(trip,c)
  if(st.l===1)return booth(trip,c)
  if(st.l===2)return st.n?sails(trip,st)-trip.q.dock+h.open-3+turn:c.load
  return st.n||st.m?lands(trip,st)+h.off-3+turn:c.leave
}
// Along the legs over a ramp: [the last metre before it, the first on the other side], for the whole length of the vehicle.
function narrows(trip,c,st,way){
  if(way.narrows)return way.narrows
  const y=st.l===3?trip.other:trip.y,q={};let a=null,b=way.S
  for(let m=0;m<=way.S;m+=.5){
    way.pose(m,q);const {u,v}=quayFrame(y,q.x,q.z)
    if(st.l===2){if(a===null&&u<bar.u+1.4+c.front&&Math.abs(v)<7)a=Math.max(0,m-.5);if(u<-c.back-1.4){b=m;break}}
    else{if(a===null&&u>-c.front-1.6)a=Math.max(0,m-.5);if(u>ramp+1+c.back){b=m;break}}
  }
  return way.narrows=[a??0,b]
}
const closes=(trip,st)=>(st.l===2?sails(trip,st):lands(trip,st)+trip.q.dock)-raise
// Whether it can be over the ramp from s metres on before that goes up.
const inTime=(st,way,s,b,t)=>t+Math.max(way.when(b)-way.when(s),(b-s)/SPEED)+(st.v<1?2:0)<closes_-2
let closes_=0
// h s on. room, back: m free before and behind it. Answers st.
export function step(trip,c,st,h,room=Infinity,back=Infinity){
  st.t+=h;const t=st.t
  let way=wayFor(trip,c,st.l,st.p||st.n?st:null)
  if(st.s<=0&&t<startsAt(trip,c,st)){st.v=0;return st}
  if(st.l>1){
    const [a,b]=narrows(trip,c,st,way);closes_=closes(trip,st)
    // Aboard when it lands at the other side, wherever on the deck it had to stop.
    if(st.l===2&&st.s>=b&&st.s<way.S&&t>=lands(trip,st)+hours(trip.q).off-3){const q=way.pose(st.s,{});return turnTo(st,3,round(tuple(across(trip.y,trip.other,[q.x,q.z,q.a]))))}
    if(st.s<b&&t<closes_+raise+trip.q.sail){
      if(st.s<=a+.05){
        // Before the ramp: on only if all of it gets over in time.
        if(!inTime(st,way,st.s,b,t)){
          room=Math.min(room,a-st.s+.35)
          if(t>closes_&&st.v<.05){if(st.s>.5)st.p=round(way.pose(st.s,{}));st.s=0;st.v=0;st.o=null;if(st.l===2)st.n++;else st.m++;return st}
        }
      }else if(t>closes_-3-(st.s-a)/BACK&&(st.v<.3||!inTime(st,way,st.s,b,t))){
        // Stuck on it: back to where it is out of the way.
        const least=back<.3?0:-Math.min(BACK,.2+(st.s-a)*1.5)
        st.v+=Math.max(-DOWN*h,Math.min(DOWN*h,least-st.v))
        st.s+=st.v*h;if(st.s-a<.06){st.s=a;st.v=0}
        return st
      }
    }
  }
  const limit=Math.min(st.c||99,Math.max(.7,way.speed(st.s))),free=Math.max(0,room-.35),want=Math.min(limit,Math.sqrt(2*BRAKE*free))
  st.v+=Math.max(-DOWN*h,Math.min(UP*h,want-st.v));if(free<=0&&st.v<.4)st.v=0
  if(st.v<0)st.v=0
  st.s+=Math.min(st.v*h,room<Infinity?Math.max(0,room-.05):Infinity)
  if(st.s>=way.S-.02){
    st.s=way.S;st.v=0
    if(st.l===3)st.done=true;else turnTo(st,st.l+1,null)
    if(st.l===1)st.pay=t
  }
  return st
}
const tuple=([x,z,a])=>({x,z,a})
function turnTo(st,l,p){st.l=l;st.s=0;st.v=0;st.p=p;st.o=null;return st}
// To the time t, in even steps, so that everybody who has the same word comes to the same place. free: nothing was in its way when the word was given.
export const H=.1
export function onTo(trip,c,st,t,free=true){
  for(let n=0;n<20000&&st.t+H<=t+1e-6;n++){
    // One that waits for its hour, or stands because it is blocked, needs no steps till then.
    if(st.s<=0&&st.v===0){const at=startsAt(trip,c,st);if(at>t){st.t=t;break}if(at>st.t+H)st.t=at-H/2}
    step(trip,c,st,H,free?Infinity:0,free?Infinity:0)
    if(st.done){st.t=t;break}
  }
  return st
}
// Whether a state is what the plan has: it needs no word any more.
export function onPlan(trip,c,st,t,is=planned(trip,c,t)){
  return !!is&&!st.n&&!st.m&&!st.p&&st.l===is.l&&Math.abs(st.s-is.s)<.05&&st.v<.05&&is.v<.05&&is.since<-.5
}

// ---- The word on a car in the room's state: fc:<its number> → {l, n, m, s, v, t, g: 1 it drives on, 0 it is blocked, c: m/s, no faster than who drives
// ahead of it, p, o, e: 1 it is gone from here (taken or a
// wreck)}. Small: a busy harbour has a dozen of them.
export const wordKey=c=>'fc:'+c.n
export const wordOf=(st,g,more)=>({l:st.l,s:Math.round(st.s*100)/100,v:Math.round(st.v*100)/100,t:Math.round(st.t*10)/10,g:g?1:0,...st.c&&{c:st.c},...st.n&&{n:st.n},...st.m&&{m:st.m},...st.p&&{p:st.p},...st.o&&{o:st.o},...more})
export const stateOf=q=>({l:q.l,n:q.n||0,m:q.m||0,p:q.p||null,o:q.o||null,s:q.s,v:q.v,t:q.t,...q.c&&{c:q.c}})
const num=(v,lo,hi)=>Number.isFinite(v)&&v>=lo&&v<=hi
export function validWord(key,q){
  const k=/^fc:(\d{1,13})$/.exec(key);if(!k||!q||typeof q!=='object'||Array.isArray(q)||Object.keys(q).some(k=>!'lnmpostvgec'.includes(k)||k.length>1))return false
  const at=ofNumber(+k[1]);if(!at?.y||at.i>24)return false
  return Number.isInteger(q.l)&&num(q.l,0,3)&&num(q.s,0,2000)&&num(q.v,-3,20)&&num(q.t,1e9,1e10)&&(q.g===0||q.g===1)&&[q.n,q.m].every(n=>n===undefined||Number.isInteger(n)&&num(n,0,99))&&
    (q.e===undefined||q.e===1)&&(q.c===undefined||num(q.c,.1,20))&&(q.p===undefined||Array.isArray(q.p)&&q.p.length===3&&q.p.every(Number.isFinite)&&[at.y,other(at.y)].some(y=>Math.hypot(q.p[0]-y.at[0],q.p[1]-y.at[1])<1500))&&
    (q.o===undefined||Array.isArray(q.o)&&q.o.length===3&&num(q.o[0],-6,6)&&num(q.o[1],0,60)&&num(q.o[2],0,8))
}
// s after which a word that nobody has said again may go; whoever is by says it again in time (ferry-queue.js). Of one that is gone it stays until the
// clock has that car away from the harbour over there.
export const KEEP=1500
// So many words at most, for all the harbours together.
export const MOST=40
export const wordOver=(q,t,of=null,time=0)=>q.e&&of&&time?t>time+of.y.q.sail+600:!(t-q.t<KEEP)
// When the light over each lane is green for the cars of a trip: lane -> [from, to].
export function lights(y,time){
  const out={};for(const c of tripOf(y,time).cars){const l=out[c.lane]??=[Infinity,0];l[0]=Math.min(l[0],c.load-2);l[1]=Math.max(l[1],c.load+4)}
  return out
}
