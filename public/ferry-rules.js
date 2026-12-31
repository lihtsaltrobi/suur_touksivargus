// B1512: the island ferries of the made-up Praamipraam AS: Virtsu–Kuivastu (Muhu and Saaremaa), Rohuküla–Heltermaa
// (Hiiumaa), Rohuküla–Sviby (Vormsi) and Munalaid–Kihnu, on the mapped ferry ways (ferry-data.js). Each ferry sails
// by a timetable that follows from the server clock alone, so every player sees the same ferry in the same place.
// The ferries are double-ended: they never turn, they sail back stern first, and a car parked on the deck keeps its
// place on it ([line, ferry, u, v, turn] in the deck's own frame). Pure rules; ferry.js draws them and lets one aboard.
import {routes} from './ferry-data.js'
import {smooth,measured,along} from './ways.js'
import {cityTime,cityMinutes,dayMs} from './clock.js'
import {ferries as names} from './parody-names.js'

export const company=names.company
// Euros: on foot, or with any vehicle (car, van, motorbike, scooter, bicycle).
export const fares={foot:3,car:10}
export const fare=vehicle=>vehicle?fares.car:fares.foot
// Metres. The car deck stands this high over the sea; the ramp at each end reaches this far onto the quay.
export const sizes={big:{length:100,beam:20,deck:2.45},small:{length:52,beam:13,deck:2.2}}
export const ramp=7
// B2320: what stands on the deck, in its own frame (u to the island end, v to the right; heights over the deck). The car deck runs from
// end to end under the white house: a casing along each side holds that up (u: half its length, v0..v1 from the middle), the house's floor
// is at roof.base and its bridge on top. The bulwarks are `wall` high and rise to `bow` at the drawn-in ends (taper), which are open over
// the ramp. lanes: the middles of the lanes painted on the deck. ferry-art.js draws it and ferry.js makes it solid.
export function layout(size){
  return size==='big'?{open:12,taper:8,ramp,wall:2.4,bow:3.6,lanes:[-6.4,-3.2,0,3.2,6.4],
    casing:{u:29,v0:8.4,v1:10,h:5.2},roof:{u:31,base:5.2,top:10.6},bridge:{u:4.5,base:10.6,top:13.4}}
    :{open:8,taper:5,ramp,wall:1.3,bow:2.2,lanes:[-3.4,0,3.4],
    casing:{u:9,v0:5.1,v1:6.5,h:4.6},roof:{u:10,base:4.6,top:5.2},bridge:{u:3.4,base:5.2,top:7.8}}
}
// Seconds: the ramp goes down this long after the ferry is in, and comes up this long before it leaves.
export const lower=12,raise=17
// The way runs on 60 m into the land at each end; a ferry lies 1 m off the quay. B2320: it gathers speed at `easy` m/s² up to
// `slow` m/s (17 knots) and keeps to that until it is `coast` metres off, so that near land it goes as a ferry does. Past that, where
// nothing shows how fast it goes, it speeds up at `brisk`, so nobody waits longer than eleven minutes for the other side.
const ext=60,gap=1,easy=.12,slow=9,coast=1000,brisk=1
const tSlow=slow/easy,sSlow=slow*slow/2/easy,tCoast=tSlow+(coast-sSlow)/slow
// Harbour ends: the allative for the board ("Järgmine praam Kuivastusse 14:30") and shift, metres along the way
// from the mapped terminal to where the ferry's end lies at the quay (negative: further in). The game's ground
// model has 25 m cells and lays the quay edge out as a slope, so some ferries lie a little further in.
export const harbours={
  virtsu:{name:'Virtsu',to:'Virtsusse',island:'',shift:0},
  kuivastu:{name:'Kuivastu',to:'Kuivastusse',island:'Muhu',shift:0},
  rohukyla:{name:'Rohuküla',to:'Rohukülla',island:'',shift:0},
  heltermaa:{name:'Heltermaa',to:'Heltermaale',island:'Hiiumaa',shift:0},
  sviby:{name:'Sviby',to:'Svibysse',island:'Vormsi',shift:0},
  munalaid:{name:'Munalaid',to:'Munalaiule',island:'',shift:0},
  kihnu:{name:'Kihnu',to:'Kihnusse',island:'Kihnu',shift:0}
}
// B2320: every: a ferry leaves each end this often, in city minutes (1.875 real seconds each): about every 8 real minutes to the big
// islands and 12 to the small ones. None of them goes into the city's day of 1440 minutes nor into another's, so every departure of
// a day has its own time on the clock. sail: seconds across; how long a ferry lies at the quay follows from its number of sisters.
// first: seconds into the UTC day when the first ferry leaves the mainland; that of Vormsi's is chosen so that it crosses the way of
// Hiiumaa's between two of them (tests/ferry.test.mjs).
export const cityMinute=dayMs/1440000
export const lines=[
  {id:'VK',ends:['virtsu','kuivastu'],size:'big',looks:[0,1,2],every:250,sail:460,first:0},
  {id:'RH',ends:['rohukyla','heltermaa'],size:'big',looks:[1,2,3,0],every:260,sail:660,first:210},
  {id:'RS',ends:['rohukyla','sviby'],size:'small',looks:[4,5],every:390,sail:500,first:300},
  {id:'MK',ends:['munalaid','kihnu'],size:'small',looks:[6,5,4],every:370,sail:660,first:200}
].map((q,i)=>build(q,i))

function build(q,i){
  const route=routes[q.id],{length:L,beam:B,deck}=sizes[q.size]
  const out=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/l,(b[1]-a[1])/l]}
  const dA=out(route[0],route[1]),dB=out(route.at(-1),route.at(-2))
  // The way runs on into the land at both ends, so a ferry lying further in still has a way under it.
  const way=measured(smooth([[route[0][0]-dA[0]*ext,route[0][1]-dA[1]*ext],...route,[route.at(-1)[0]-dB[0]*ext,route.at(-1)[1]-dB[1]*ext]]))
  const edge=[ext+harbours[q.ends[0]].shift,way.length-ext-harbours[q.ends[1]].shift],from=edge[0]+L/2+gap,to=edge[1]-L/2-gap,span=to-from
  const ships=names.ships[q.id],headway=q.every*cityMinute,period=ships.length*headway,dock=period/2-q.sail
  if(!(dock>=180))throw Error(q.id+': too few ferries to lie three minutes at a quay')
  // The cruising speed that brings it across in `sail`.
  let lo=slow,hi=120
  for(let n=0;n<60;n++){const v=(lo+hi)/2;if(crossing(span,v)>q.sail)lo=v;else hi=v}
  if(hi>110)throw Error(q.id+': too far to sail in '+q.sail+' s')
  return {...q,i,route,way,edge,from,to,span,cruise:hi,length:L,beam:B,deck,ships,headway,period,dock,keep:ships.length>1?40:0}
}
// Seconds across `span` metres at the cruising speed v.
function crossing(span,v){const s=(v*v-slow*slow)/2/brisk;return 2*(tCoast+(v-slow)/brisk+Math.max(-1,(span/2-coast-s)/v))}
const mod=(a,n)=>(a%n+n)%n
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
// Metres sailed and the speed, t seconds after leaving.
export function run(q,t){
  const T=q.sail,v=q.cruise
  if(t<=0)return {s:0,speed:0}
  if(t>=T)return {s:q.span,speed:0}
  if(t>T/2){const o=run(q,T-t);return {s:q.span-o.s,speed:o.speed}}
  if(t<tSlow)return {s:easy*t*t/2,speed:easy*t}
  if(t<tCoast)return {s:sSlow+slow*(t-tSlow),speed:slow}
  const e=t-tCoast,up=(v-slow)/brisk
  if(e<up)return {s:coast+slow*e+brisk*e*e/2,speed:slow+brisk*e}
  return {s:coast+(v*v-slow*slow)/2/brisk+v*(e-up),speed:v}
}
// The middle of the ferry s metres from its mainland berth, with `side` metres to the right of the way (looking
// towards the island). Two ferries of one line keep to their own starboard side from 400 m off
// the quay (B2320: one comes in soon after the other has left), so they pass 80 m apart.
function spot(q,s,side){
  const at=q.from+s,[x,z]=along(q.way,at),[x0,z0]=along(q.way,at-3),[x1,z1]=along(q.way,at+3),l=Math.hypot(x1-x0,z1-z0)||1
  return [x+(z0-z1)/l*side,z+(x1-x0)/l*side]
}
function pose(q,s,dir){
  const side=s2=>dir*q.keep*ease(Math.min(s2,q.span-s2)/400),r=q.length*.3
  const [x,z]=spot(q,s,side(s)),[bx,bz]=spot(q,s-r,side(s-r)),[fx,fz]=spot(q,s+r,side(s+r))
  // a as everywhere in the game: 0 north, the island end (u) forward along (-sin a, -cos a).
  return {x,z,a:Math.atan2(bx-fx,bz-fz)}
}
// Where ferry k of line q is at time t (server seconds) and what it is doing. doing: 'kai' at a quay, 'merel' at sea.
// at: the end it lies at (0 mainland, 1 island), dir: 1 sailing to the island, -1 back. leaves: seconds until it leaves
// its quay; arrives: seconds until it is in. ramps: how far down each end's ramp is (1 down, 0 up). hoods: the same of the hood over each end (1 up).
export function ferry(q,k,t){
  const ph=mod(t-q.first-k*q.headway+q.dock,q.period),info={line:q.i,id:q.id+k,k,name:q.ships[k],size:q.size,look:q.looks[k],length:q.length,beam:q.beam,deck:q.deck}
  const quay=(end,since)=>({...info,...pose(q,end?q.span:0,0),speed:0,doing:'kai',at:end,dir:0,leaves:q.dock-since,arrives:0,hoods:end?[0,1]:[1,0],
    ramps:end?[0,down(since,q.dock)]:[down(since,q.dock),0],departs:t+q.dock-since})
  if(ph<q.dock)return quay(0,ph)
  if(ph<q.dock+q.sail){const e=ph-q.dock,r=run(q,e);return {...info,...pose(q,r.s,1),speed:r.speed,doing:'merel',at:null,dir:1,leaves:0,arrives:q.sail-e,ramps:[0,0],hoods:hoods(q,r.s),departs:t-e,from:0,to:1}}
  if(ph<2*q.dock+q.sail)return quay(1,ph-q.dock-q.sail)
  const e=ph-2*q.dock-q.sail,r=run(q,e)
  return {...info,...pose(q,q.span-r.s,-1),speed:-r.speed,doing:'merel',at:null,dir:-1,leaves:0,arrives:q.sail-e,ramps:[0,0],hoods:hoods(q,q.span-r.s),departs:t-e,from:1,to:0}
}
// B2320: how far the hood over each end's opening is up: all the way within 40 m of its quay, closed from 160 m on.
const hood=s=>Math.max(0,Math.min(1,(160-s)/120)),hoods=(q,s)=>[hood(s),hood(q.span-s)]
const down=(since,dock)=>Math.max(0,Math.min(1,since/lower,(dock-since-5)/(raise-5)))
// Every ferry of every line at time t.
export const fleet=t=>lines.flatMap(q=>q.ships.map((_,k)=>ferry(q,k,t)))
// Getting on or off over the ramp of `end` only while it is all the way down.
export const boarding=(s,end)=>s.doing==='kai'&&s.at===end&&s.ramps[end]>=1

// ---- The deck's own frame: u metres towards the island end, v metres to the right of that.
export function toLocal(s,x,z){
  const fx=-Math.sin(s.a),fz=-Math.cos(s.a),dx=x-s.x,dz=z-s.z
  return {u:dx*fx+dz*fz,v:dx*-fz+dz*fx}
}
export function toWorld(s,u,v){
  const fx=-Math.sin(s.a),fz=-Math.cos(s.a)
  return {x:s.x+fx*u-fz*v,z:s.z+fz*u+fx*v}
}
// Whether a point lies over the deck, inside the bulwarks.
export const onDeck=(s,x,z,margin=.4)=>{const {u,v}=toLocal(s,x,z);return Math.abs(u)<s.length/2-margin&&Math.abs(v)<s.beam/2-margin}
// A vehicle left at (x, z) heading a at time t: its place on a deck, or null when it is on no ferry.
export function deckOf(x,z,a,t){
  for(const q of lines)for(let k=0;k<q.ships.length;k++){
    const s=ferry(q,k,t)
    if(Math.hypot(x-s.x,z-s.z)>q.length/2+2||!onDeck(s,x,z))continue
    const {u,v}=toLocal(s,x,z)
    return [q.i,k,+u.toFixed(2),+v.toFixed(2),+mod(a-s.a+Math.PI,2*Math.PI).toFixed(3)-+Math.PI.toFixed(3)]
  }
  return null
}
// Where a vehicle parked on a deck is at time t.
export function onBoard(d,t){
  const s=ferry(lines[d[0]],d[1],t),{x,z}=toWorld(s,d[2],d[3])
  return {x,z,a:s.a+d[4]}
}
// For the server: a deck place is five finite numbers on a real ferry, within its deck.
export function validDeck(d){
  if(!Array.isArray(d)||d.length!==5||!d.every(Number.isFinite))return false
  const q=lines[d[0]]
  return !!q&&Number.isInteger(d[0])&&Number.isInteger(d[1])&&d[1]>=0&&d[1]<q.ships.length&&Math.abs(d[2])<=q.length/2&&Math.abs(d[3])<=q.beam/2&&Math.abs(d[4])<=4
}

// ---- The harbours. The berth of each line end: the mapped terminal, the way out to sea from it (d), where the ferry's
// end lies, the ramp's tip on the quay and a place a little further in.
export function berth(q,end){
  const e=q.edge[end],out=end?-1:1,[x,z]=along(q.way,e),[u,v]=along(q.way,e+out*5),l=Math.hypot(u-x,v-z)||1,d=[(u-x)/l,(v-z)/l]
  const at=k=>[x-d[0]*k,z-d[1]*k]
  return {line:q.i,end,harbour:q.ends[end],name:harbours[q.ends[end]].name,x,z,d,a:Math.atan2(d[0],d[1]),tip:at(ramp),shore:at(ramp+10)}
}
export const berths=lines.flatMap(q=>[berth(q,0),berth(q,1)])
// Where one lands after fast-forwarding to the other side: on the quay behind the ramp, facing inland. slot puts
// several things side by side.
export function landing(q,end,slot=0){
  const b=berth(q,end),side=(slot%2?1:-1)*Math.ceil(slot/2)*4.5
  return {x:b.shore[0]-b.d[1]*side,z:b.shore[1]+b.d[0]*side,a:b.a}
}
// The next departures from one end of a line after time t: [{time, name, to}], soonest first.
export function departures(q,end,t,n=3){
  const list=[]
  for(let k=0;k<q.ships.length;k++){
    // Ferry k leaves the mainland at first + k·period/ships (+ every period) and the island sail + dock later.
    const base=q.first+k*q.headway+(end?q.sail+q.dock:0)
    let time=base+Math.ceil((t-base)/q.period)*q.period
    for(let m=0;m<n;m++,time+=q.period)list.push({time,k,id:q.id+k,name:q.ships[k],to:harbours[q.ends[1-end]].name,toward:harbours[q.ends[1-end]].to})
  }
  return list.filter(d=>d.time>t).sort((a,b)=>a.time-b.time).slice(0,n)
}
// A moment in server seconds on the city's clock (B2261), as everything that has a timetable.
export {cityTime as clock}
export function nextText(q,end,t){
  const d=departures(q,end,t,1)[0]
  return 'Järgmine praam '+d.toward+' '+cityTime(d.time)
}
// B2320: for the server (leap.mjs): whether somebody was on a ferry at sea at time t0 and is on the same one at t, in seconds. What a page
// tells is up to a second old.
export function carried(a,t0,b,t){
  const on=(s,{x,z})=>{const {u,v}=toLocal(s,x,z);return Math.abs(u)<s.length/2+Math.abs(s.speed)+4&&Math.abs(v)<s.beam/2+6}
  return lines.some(q=>q.ships.some((_,k)=>{const now=ferry(q,k,t),was=ferry(q,k,t0);return (now.doing==='merel'||was.doing==='merel')&&on(now,b)&&on(was,a)}))
}
// The trip one paid for: the ferry and the moment it leaves.
export const tripKey=s=>s.id+'@'+Math.round(s.departs)
