// B2320: the ferry harbours: where their waiting lanes, booths and quays are (ferry-harbour-data.js), who waits there in a car at which
// moment, and what somebody with or without a ticket has to do next. All of it follows from the server's clock alone, as the ferries do, so
// every player sees the same cars. Pure rules; ferry-harbour.js draws the harbours, ferry-queue.js the cars and ferry.js sells the tickets.
//
// In the frame of a yard s are metres back from its stop line and w metres to the right, both as seen by who waits there.
import {yards as placed} from './ferry-harbour-data.js'
import {lines,berths,lower,raise,ramp,ferry,departures,clock,fares} from './ferry-rules.js'
import {smooth} from './ways.js'

export const LANE=3.5 // metres: a lane's width
export const yards=berths.map((b,i)=>{
  const q=lines[b.line],o=placed[b.harbour+':'+q.id],a=o.a,f=[-Math.sin(a),-Math.cos(a)],big=q.size==='big'
  // Two islands with a booth where there are five lanes or more, one where there are fewer; a lane passes on each side of each.
  const islands=o.lanes>=5?[-4.4,4.4]:[0],gates=o.lanes>=5?[-7.2,-1.7,1.7,7.2]:[-2.8,2.8]
  // The lanes kept clear for the players' cars; the clock's cars take the others.
  const free=o.lanes>=5?[2,3]:[o.lanes>2?2:1],taken=Array.from({length:o.lanes},(_,k)=>k+1).filter(k=>!free.includes(k))
  return {...o,i,berth:b,q,a,f,r:[-f[1],f[0]],big,half:o.lanes*LANE/2,wide:Math.max(o.lanes*LANE/2,o.lanes>=5?9:5.2),islands,gates,free,taken,
    end:o.long+o.plaza,booth:o.long+o.plaza*.55,arm:o.long+o.plaza*.55-5,name:b.name,line:q.id}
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
// B2387: where people on foot go between the quay's edge and the ramp. The road to the ramp is a bridge on the map and would have its railing along
// the quay too, with those who wait behind it (deck-ribbon.js asks by the place alone, as a tile in a worker has to).
export function passage(x,z){
  for(const y of yards)if(Math.abs(y.berth.x-x)<60&&Math.abs(y.berth.z-z)<60){const {u,v}=quayOf(y.berth,x,z),w=y.crosses?Math.abs(v):v*y.foot;if(u>bar.u-1&&u<bar.u+9.5&&w>bar.half-1&&w<quayHalf(y)+1)return true}
  return false
}

// ---- The ways the cars take, each smoothed once.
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
// B2387: on foot from the bar of the ramp to the door of the terminal, clear of every lane and of the ways of those who come and leave (found once, by a
// search over the ground of each harbour). side: of the quay, as v goes. crosses: it has to go over the way of the
// cars: then they come off on the other side of the quay and stand there till the last car is aboard (y.hold: where).
const feet={
  'virtsu:VK':{side:-1,way:[[-70223.6,96324.8]]},
  'kuivastu:VK':{side:1,way:[[-76937.1,96455.9]]},
  'rohukyla:RH':{side:1,crosses:true,way:[[-74903,59354],[-74868.1,59337.2]]},
  'heltermaa:RH':{side:1,way:[[-96621.1,63578.5]]},
  'rohukyla:RS':{side:-1,way:[[-74792,59523],[-74763,59503.3]]},
  'sviby:RS':{side:-1,crosses:true,way:[[-81207,52148],[-81209,52144],[-81212,52121],[-81209.9,52110.4],[-81197.3,52110.9],[-81190.2,52133.7]]},
  'munalaid:MK':{side:1,way:[[-34757,134906],[-34753,134876.1]]},
  'kihnu:MK':{side:-1,crosses:true,way:[[-40502,144755],[-40501,144756],[-40509,144760],[-40546.1,144772.1],[-40549.9,144763],[-40513.1,144748.4]]}
}
// B2320: who goes on foot (transit-folk-rules.js): their side of the quay (as v goes), the green path inland from the ramp, and where they
// wait: by the edge, out of the way of the cars.
for(const y of yards){
  const q=feet[y.berth.harbour+':'+y.line],h=y.house,l=-h.d/2-.2,m=h.w/2-1.3;y.foot=q.side;y.walk=[...q.way,[h.x+m*Math.cos(h.a)+l*Math.sin(h.a),h.z-m*Math.sin(h.a)+l*Math.cos(h.a)]]; // and in at the door
  y.crosses=!!q.crosses;y.wait=[];y.hold=[]
  for(const s of [y.foot,-y.foot])for(let u=bar.u+2;u<bar.u+12;u+=1.2)for(const e of [.9,2,3.1]){
    const q=quayPoint(y,u,s*(quayHalf(y)-e));if(Math.min(...[y.lead,y.come,y.leave].map(l=>apartFrom(l,q.x,q.z)))<3.6)continue
    if(y.wait.length<8)y.wait.push(P(q));else if(y.crosses&&y.hold.length<10)y.hold.push(P(q))
  }
}
// The line people on foot keep to, from the ramp to the door of the terminal.
export const footway=y=>[[.6,2.9],[bar.u+1,3.4],...y.crosses?[[bar.u+5,6]]:[]].map(([u,v])=>P(quayPoint(y,u,y.foot*v))).concat(y.walk)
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
