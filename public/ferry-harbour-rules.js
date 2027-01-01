// B2320: the ferry harbours: where their waiting lanes, booths and quays are (ferry-harbour-data.js), who waits there in a car at which
// moment, and what somebody with or without a ticket has to do next. All of it follows from the server's clock alone, as the ferries do, so
// every player sees the same cars. Pure rules; ferry-harbour.js draws the harbours, ferry-queue.js the cars and ferry.js sells the tickets.
//
// In the frame of a yard s are metres back from its stop line and w metres to the right, both as seen by who waits there.
import {yards as placed} from './ferry-harbour-data.js'
import {lines,berths,layout,lower,raise,ramp,ferry,departures,clock,fares} from './ferry-rules.js'
import {smooth,measured,along} from './ways.js'
import {hashAt} from './snow-bank-rules.js'

export const LANE=3.5,CAR=6.2 // metres: a lane's width, and what a waiting car takes of it
export const yards=berths.map((b,i)=>{
  const q=lines[b.line],o=placed[b.harbour+':'+q.id],a=o.a,f=[-Math.sin(a),-Math.cos(a)],big=q.size==='big'
  // Two islands with a booth where there are five lanes or more, one where there are fewer; a lane passes on each side of each.
  const islands=o.lanes>=5?[-4.4,4.4]:[0],gates=o.lanes>=5?[-7.2,-1.7,1.7,7.2]:[-2.8,2.8]
  // The lanes kept clear for the players' cars; the clock's cars take the others.
  const free=o.lanes>=5?[2,3]:[o.lanes>2?2:1],taken=Array.from({length:o.lanes},(_,k)=>k+1).filter(k=>!free.includes(k))
  return {...o,i,berth:b,q,a,f,r:[-f[1],f[0]],big,half:o.lanes*LANE/2,wide:Math.max(o.lanes*LANE/2,o.lanes>=5?9:5.2),islands,gates,free,taken,
    end:o.long+o.plaza,booth:o.long+o.plaza*.55,arm:o.long+o.plaza*.55-5,rows:Math.floor((o.long-2)/CAR),name:b.name,line:q.id}
})
export const inYard=(y,s,w)=>({x:y.at[0]-y.f[0]*s+y.r[0]*w,z:y.at[1]-y.f[1]*s+y.r[1]*w})
export const ofYard=(y,x,z)=>{const dx=x-y.at[0],dz=z-y.at[1];return {s:-(dx*y.f[0]+dz*y.f[1]),w:dx*y.r[0]+dz*y.r[1]}}
export const laneAt=(y,n)=>(n-(y.lanes+1)/2)*LANE
// The lane at a point of the waiting ground, 0 off it.
export function laneOf(y,x,z){const {s,w}=ofYard(y,x,z);return s>-3&&s<y.long+3&&Math.abs(w)<y.half?Math.ceil((w+y.half)/LANE):0}
// Whether a point lies on a harbour's own ground, with `m` metres more round it.
export const onGround=(y,x,z,m=0)=>{const {s,w}=ofYard(y,x,z);return s>-4-m&&s<y.end+4+m&&Math.abs(w)<(s>y.long-2?y.wide+.8:y.half)+1+m||onQuay(y,x,z)||apartFrom(y.lead,x,z)<4+m||apartFrom(y.come,x,z)<4+m||!!y.pave&&apartFrom(y.leave,x,z)<3.5+m}
// Whether a place is on some harbour's ground: nothing of the city stands there, no tree and no traffic sign.
export function harbourGround(x,z){
  for(const y of yards)if(Math.abs(y.at[0]-x)<190&&Math.abs(y.at[1]-z)<190&&(onGround(y,x,z,2)||Math.hypot(x-y.house.x,z-y.house.z)<y.house.w*.7+3))return true
  return false
}

// ---- The quay. The game's ground slopes into the sea over some 25 m, so at each berth a concrete quay stands on it, as high as the
// ferry's deck but for a hand's breadth, and runs out inland at 1:20 (level: true: not at all, where the sea is on both sides). The water stays outside its edge.
export const quay={long:40,flat:10,fall:.05,lip:.12,paving:.036}
const quayOf=(b,x,z)=>{const dx=x-b.x,dz=z-b.z;return {u:-(dx*b.d[0]+dz*b.d[1]),v:dx*b.d[1]-dz*b.d[0]}}
export const quayHalf=y=>lines[y.berth.line].beam/2+1.5
const onQuay=(y,x,z)=>{const {u,v}=quayOf(y.berth,x,z);return u>=0&&u<=quay.long&&Math.abs(v)<=quayHalf(y)}
// Metres over the sea of its top at a point; null off it.
export function quayTop(y,x,z){
  const {u,v}=quayOf(y.berth,x,z)
  return u<0||u>quay.long||Math.abs(v)>quayHalf(y)?null:lines[y.berth.line].deck-quay.lip-(y.level?0:quay.fall)*Math.max(0,u-quay.flat)
}
export const quayPoint=(y,u,v)=>({x:y.berth.x-y.berth.d[0]*u+y.berth.d[1]*v,z:y.berth.z-y.berth.d[1]*u-y.berth.d[0]*v})
export const quayFrame=(y,x,z)=>quayOf(y.berth,x,z)
// For a tile of the city (300 m, its middle at x, z): the harbours that may reach into it, or null. quayHeight() is the ground there.
export function quaysAt(x,z){const l=yards.filter(y=>Math.abs(y.berth.x-x)<360&&Math.abs(y.berth.z-z)<360);return l.length?l:null}
export function quayHeight(list,x,z,ground,datum){
  for(const y of list){const h=quayTop(y,x,z);if(h!==null&&h-datum>ground)return h-datum}
  return ground
}
// Asked for a place alone: a tile in a worker does not know its harbours.
export function quayAt(x,z){for(const y of yards)if(Math.abs(y.berth.x-x)<360&&Math.abs(y.berth.z-z)<360&&onQuay(y,x,z))return true;return false}
// Where the bar across the way to the ramp is, metres inland from the ferry's end, and how wide it opens.
export const bar={u:ramp+4,half:4}

// ---- The ways the cars take, each smoothed once.
const line=points=>measured(smooth(points))
const P=({x,z})=>[x,z]
for(const y of yards){
  y.tip=P(quayPoint(y,ramp+1,0))
  y.lead=[P(inYard(y,0,0)),...y.out,y.tip]
  y.leave=[y.tip,...y.off]
  y.come=[...y.way,P(inYard(y,y.end,0))]
  // The ticket machines for who walks: by the terminal's door and beside the booths, each with the way its front looks.
  const h=y.house,f=[-Math.sin(h.a),-Math.cos(h.a)],m=inYard(y,y.end-2,y.side*(y.wide+2.7))
  y.machines=[{x:h.x+f[0]*(h.d/2+.9)+f[1]*-(h.w/2-3.4),z:h.z+f[1]*(h.d/2+.9)+f[0]*(h.w/2-3.4),a:h.a},{x:m.x,z:m.z,a:y.a+(y.side>0?Math.PI/2:-Math.PI/2)}]
}
// Where the timetable by the booths stands and the sign for the way in, each looking at who comes.
for(const y of yards){
  const [n,o]=y.board,[m,k]=y.sign,[a,b]=y.way,c=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...c)
  y.board={...inYard(y,y.end+n,y.side*(Math.sign(o)*y.wide+o)),a:y.a}
  y.sign={x:a[0]+(c[0]*m-c[1]*k)/l,z:a[1]+(c[1]*m+c[0]*k)/l,a:Math.atan2(-c[0],-c[1])}
}
// B2320: who goes on foot (transit-folk-rules.js): their side of the quay (as v goes), the green path inland from the ramp, and where they
// wait: by the edge, out of the way of the cars.
for(const y of yards){
  const l=smooth(y.lead),o=y.side*3.1;y.foot=-y.side
  y.walk=[...l.map(([x,z],j)=>{const [a,b]=l[Math.max(0,j-1)],[c,d]=l[Math.min(l.length-1,j+1)],k=Math.hypot(c-a,d-b)||1;return [x-(d-b)/k*o,z+(c-a)/k*o]}).filter(([x,z],j)=>j%4===0&&Math.hypot(x-y.tip[0],z-y.tip[1])>6).reverse(),...[6,18].map(m=>P(inYard(y,m,y.side*(y.half+.5))))]
  y.wait=[]
  for(const s of [y.foot,-y.foot])for(let u=bar.u+2;u<bar.u+12;u+=1.2)for(const e of [.9,2,3.1]){const q=quayPoint(y,u,s*(quayHalf(y)-e));if(y.wait.length<8&&apartFrom(y.lead,q.x,q.z)>3.6&&apartFrom(y.come,q.x,q.z)>3.6)y.wait.push(P(q))}
}
// Metres from a point to a line of points.
export function apartFrom(points,x,z){
  let best=Infinity
  for(let i=1;i<points.length;i++){const [a,b]=points[i-1],dx=points[i][0]-a,dz=points[i][1]-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));best=Math.min(best,Math.hypot(x-a-dx*f,z-b-dz*f))}
  return best
}
// ---- The hours of a harbour. Seconds after a ferry came in: first its own cars drive off, then the lanes are let on one by one, those
// of the players' cars last and until the ramp goes up.
export function hours(q){
  const big=q.size==='big',most=big?18:7,step=big?3:3.4,open=big?80:46
  return {most,offStep:big?2.6:3,off:lower+3,step,open,mine:open+most*step+3,shut:q.dock-raise}
}
// What the lights over the lanes of a yard say at time t: {ferry, leaves, since (seconds it has lain here), lanes: [on, …]}, ferry null
// while none lies there.
export function gateState(y,t){
  const {q}=y,h=hours(q),next=departures(q,y.berth.end,t,1)[0],s=ferry(q,next.k,t),here=s.doing==='kai'&&s.at===y.berth.end,since=here?q.dock-s.leaves:-1
  const on=here&&since>=h.open&&since<h.shut
  const of=n=>{const k=y.taken.indexOf(n);if(k<0)return on&&since>=h.mine;const l=y.taken.length,a=h.open+Math.floor(h.most*k/l)*h.step,b=h.open+Math.floor(h.most*(k+1)/l)*h.step;return here&&since>=a-2&&since<b}
  return {ferry:here?s:null,next,since,on,lanes:Array.from({length:y.lanes},(_,k)=>of(k+1)),opens:next.time-q.dock+h.open,mine:next.time-q.dock+h.mine,shuts:next.time-raise}
}

// ---- The clock's own cars. Those of one departure: how many, which, their lane and row, when each comes to the yard, when it drives on
// and where it stands on the deck. Every number is hashed from the departure, so it is the same for everybody.
const styles=['Car','Estate','SUV','Car','Crossover','Estate','Coupe']
const colours=[0xd9d9d4,0x2b2f36,0x8a1f24,0x3d5a80,0x9aa0a6,0xf2f2ee,0x1f4d3a,0x6b6f75,0xc4a13a,0x5b3a5e]
export const SPEED=6.5,PULL=2 // m/s and m/s²: how they drive in a harbour
export function tripOf(y,time){
  const {q}=y,h=hours(q),seed=Math.round(time/7.5),r=(k,n)=>hashAt(seed%100003,k*17+y.i*131,n),L=y.taken.length
  // Fewer by night (22–6 on the city's clock), never none.
  const hour=+clock(time).slice(0,2),share=hour>=22||hour<6?.45:1
  const count=Math.max(2,Math.min(L*y.rows,Math.round(h.most*share*(.62+.38*r(1,3)))))
  // They come to the yard from soon after the ferry before has taken its own until a little before this one lets them on.
  const from=time-q.headway-q.dock+h.mine+20,to=time-q.dock+h.open-30,cars=[]
  for(let i=0;i<count;i++){
    const lane=y.taken[i%L],row=Math.floor(i/L)
    // Of one lane all drive on before the next.
    const order=y.taken.slice(0,i%L).reduce((n,_,k)=>n+Math.ceil((count-k)/L),0)+row
    cars.push({i,lane,row,order,type:styles[Math.floor(r(i+3,5)*styles.length)],color:colours[Math.floor(r(i+3,7)*colours.length)],
      come:from+(to-from)*(i+.15+.7*r(i+3,9))/count,gate:y.gates[Math.floor(r(i+3,11)*y.gates.length)],load:time-q.dock+h.open+order*h.step})
  }
  return {key:y.i+'@'+Math.round(time),y,q,time,k:departures(q,y.berth.end,time-1,1)[0].k,end:y.berth.end,other:yards.find(o=>o.berth.line===y.berth.line&&o.berth.end!==y.berth.end),cars}
}
// Where the n-th car let on stands on the deck, [u, v] with u towards the end it came from: the furthest first, the middle lane left free.
export function deckSpot(q,n){
  const v=layout(q.size).lanes.filter(v=>v),k=n%v.length,row=Math.floor(n/v.length)
  // Stagger the inner pair to give the narrower five-lane deck door clearance.
  return [-(q.length/2-(q.size==='big'?15:9.5))+row*CAR+(k>=2?1.8:0),v[k===0?0:k===1?v.length-1:k===2?1:2]]
}
// s metres of L driven t seconds after starting from rest and stopping at the end; and how long the whole takes.
export const driveTime=L=>L>SPEED*SPEED/PULL?L/SPEED+SPEED/PULL:2*Math.sqrt(L/PULL)
export function driven(L,t){
  const T=driveTime(L);if(t<=0)return 0;if(t>=T)return L
  const up=Math.min(SPEED/PULL,T/2);if(t<up)return PULL*t*t/2;if(t>T-up)return L-PULL*(T-t)**2/2;return PULL*up*up/2+SPEED*(t-up)
}
const PAY=4 // seconds at the booth
function waysOf(trip,c){
  if(c.ways)return c.ways
  const {y,q}=trip,w=laneAt(y,c.lane),slot=1.5+CAR/2+c.row*CAR,b=y.berth
  const deck=(berth,u,v)=>[berth.x+berth.d[0]*(q.length/2+1-u)+berth.d[1]*v,berth.z+berth.d[1]*(q.length/2+1-u)-berth.d[0]*v] // u towards the quay
  const [u,v]=deckSpot(q,c.order),o=trip.other
  const toBooth=line([...y.way,P(inYard(y,y.end+1,c.gate)),P(inYard(y,y.booth+.5,c.gate))])
  const toSlot=line([P(inYard(y,y.booth+.5,c.gate)),P(inYard(y,y.arm-1,c.gate)),P(inYard(y,y.long-3,w)),P(inYard(y,slot+.01,w))])
  const board=line([P(inYard(y,slot,w)),P(inYard(y,1,w)),...y.out,y.tip,deck(b,q.length/2-2,0),deck(b,q.length/2-16>u+4?q.length/2-16:u+4,v),deck(b,u,v)])
  // Ashore over the other end's ramp: what was towards the quay it came from is now away from the quay there.
  const ashore=line([deck(o.berth,-u,-v),deck(o.berth,Math.max(-u+4,q.length/2-16),-v),deck(o.berth,q.length/2-2,0),...o.leave])
  return c.ways={toBooth,toSlot,board,ashore}
}
const face=(way,s)=>{const [a,b]=along(way,Math.max(0,s-1.3)),[u,v]=along(way,Math.min(way.length,s+1.3));return Math.atan2(a-u,b-v)}
const at=(way,s,more)=>{const [x,z]=along(way,s);return {x,z,a:face(way,s),...more}}
// Where car c of a trip is at time t: null before it comes and once it is away; else {x, z, a, rests} on the ground, with deck: true on the
// ferry while that lies at a quay, or {deck: true, u, v, back} at sea: its place on the deck (u towards the mainland end where back).
// fade: 0…1, how much of it is there while it comes or goes.
export function carAt(trip,c,t){
  const {q,y}=trip
  if(t<c.come)return null
  const {toBooth,toSlot,board,ashore}=waysOf(trip,c),t1=driveTime(toBooth.length)
  if(t<c.load){
    const e=t-c.come
    if(e<t1+PAY)return at(toBooth,driven(toBooth.length,e),{rests:false,fade:Math.min(1,e)})
    const f=e-t1-PAY,s=driven(toSlot.length,f);return at(toSlot,s,{rests:s>=toSlot.length,fade:1})
  }
  const onto=driveTime(board.length)
  if(t<c.load+onto){const s=driven(board.length,t-c.load);return at(board,s,{rests:false,fade:1,deck:s>board.length-deckPart(q)})}
  const [u,v]=deckSpot(q,c.order),land=trip.time+q.sail,leave=land+hours(q).off+c.order*hours(q).offStep
  if(t<leave)return {deck:true,u,v,rests:true,fade:1}
  const e=t-leave,T=driveTime(ashore.length)
  if(e>=T)return null
  const s=driven(ashore.length,e);return at(ashore,s,{rests:false,fade:Math.min(1,(T-e)/1.5),deck:s<deckPart(q)})
}
const deckPart=q=>q.length-12
// The place on a ferry s (ferry-rules.js) of a car with deck place u, v of a trip that began at `end`, in the ferry's own frame.
export const deckFrame=(end,u,v)=>end?{u,v}:{u:-u,v:-v}
// The departures whose cars may be about at time t, for the yard y: the next one, the one after it, and the last two that have sailed.
export function tripTimes(y,t){const d=departures(y.q,y.berth.end,t,2).map(d=>d.time),n=Math.ceil((y.q.sail+120)/y.q.headway);for(let k=1;k<=n;k++)d.push(d[0]-k*y.q.headway);return d}

// ---- The ticket: {line, end, paid (€), lane}. It holds for the next departure of its line from that harbour, and if one misses that, for
// the one after: it is used up when a ferry sails with one on board.
export const validFor=(k,y,price)=>!!k&&k.line===y.berth.line&&k.end===y.berth.end&&k.paid>=price
export function laneFor(y,vehicle,n=0){return vehicle?y.free[n%y.free.length]:0}
// "8 min pärast", in real minutes, for somebody who waits.
export const inMinutes=s=>s<45?'kohe':Math.round(s/60)+' min pärast'
export const when=(time,t)=>clock(time)+' ('+inMinutes(time-t)+')'
// The next step at a harbour, one short line. has: a ticket that will do; vehicle; lane: of the ticket; inLane: stands in it; g: gateState().
// When whoever holds a ticket may go on: the next ferry's hour once this one takes nobody more.
export function startsAt(y,g,t,vehicle){const opens=vehicle?g.mine:g.opens;return opens>t?opens:g.shuts<=t?opens+y.q.headway:t}
export function nextStep({y,g,t,has,vehicle,lane,inLane}){
  if(!has)return vehicle?'Osta pilet kassast · sõidukiga €'+fares.car:'Osta pilet kassast või automaadist · jalgsi €'+fares.foot
  const start=startsAt(y,g,t,vehicle),open=g.on&&(vehicle?g.lanes[lane-1]:true)
  if(open)return (vehicle?'Sõida laevale':'Mine laevale')+' · väljub '+when(g.next.time,t)
  if(vehicle&&!inLane)return 'Sõida rajale '+lane+' · pealesõit '+when(start,t)
  return (vehicle?'Oota rajal, pealesõit':'Oota kail, pealeminek')+' algab '+when(start,t)
}
