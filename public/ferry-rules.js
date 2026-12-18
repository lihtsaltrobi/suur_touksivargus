// B1512: the island ferries of the made-up Praamipraam AS: Virtsu–Kuivastu (Muhu and Saaremaa), Rohuküla–Heltermaa
// (Hiiumaa), Rohuküla–Sviby (Vormsi) and Munalaid–Kihnu, on the mapped ferry ways (ferry-data.js). Each ferry sails
// by a timetable that follows from the server clock alone, so every player sees the same ferry in the same place.
// The ferries are double-ended: they never turn, they sail back stern first, and a car parked on the deck keeps its
// place on it ([line, ferry, u, v, turn] in the deck's own frame). Pure rules; ferry.js draws them and lets one aboard.
import {routes} from './ferry-data.js'
import {smooth,measured,along} from './ways.js'
import {ferries as names} from './parody-names.js'

export const company=names.company
// Euros: on foot, or with any vehicle (car, van, motorbike, scooter, bicycle).
export const fares={foot:3,car:10}
export const fare=vehicle=>vehicle?fares.car:fares.foot
// Metres. The car deck stands this high over the sea; the ramp at each end reaches this far onto the quay.
export const sizes={big:{length:100,beam:20,deck:2.45},small:{length:52,beam:13,deck:2.2}}
export const ramp=7
// What stands on the deck, in its own frame (u to the island end, v to the right; heights over the deck): the ramp
// opening at each end, the drawn-in ends (taper), the passenger house on the right, the bridge high across the middle
// (cars drive under it) on one column on the left. ferry-art.js draws it and ferry.js makes it solid.
export function layout(size){
  const {length:L,beam:B}=sizes[size],big=size==='big',wide=big?5.2:3.4,long=big?.22:.18
  return {open:B*.5,taper:big?8:5,ramp,
    house:{u0:-long*L,u1:long*L,v0:B/2-.3-wide,v1:B/2-.3,h:big?5.8:4.6},
    bridge:{u0:-3,u1:3,base:big?7.4:6.2,top:big?10:8.4},
    column:{v:-B/2+.9,w:1.2}}
}
// Seconds: the ramp goes down this long after the ferry is in, and comes up this long before it leaves.
export const lower=12,raise=17
// The way runs on 60 m into the land at each end; a ferry gathers speed at 0.05 m/s² and lies 1 m off the quay.
const ext=60,accel=.05,gap=1
// Harbour ends: the allative for the board ("Järgmine praam Kuivastusse 14:30") and shift, metres along the way
// from the mapped terminal to where the ferry's end lies at the quay (negative: further in). The game's ground
// model has 25 m cells and lays the quay edge out as a slope, so some ferries lie a little further in.
export const harbours={
  virtsu:{name:'Virtsu',to:'Virtsusse',island:'',shift:0},
  kuivastu:{name:'Kuivastu',to:'Kuivastusse',island:'Muhu',shift:-28},
  rohukyla:{name:'Rohuküla',to:'Rohukülla',island:'',shift:0},
  heltermaa:{name:'Heltermaa',to:'Heltermaale',island:'Hiiumaa',shift:-42},
  sviby:{name:'Sviby',to:'Svibysse',island:'Vormsi',shift:-18},
  munalaid:{name:'Munalaid',to:'Munalaiule',island:'',shift:-24},
  kihnu:{name:'Kihnu',to:'Kihnusse',island:'Kihnu',shift:0}
}
// sail and dock in seconds, so a round trip (period) is 2 × (dock + sail). first: seconds into the UTC day when the
// first ferry leaves the mainland. The crossings take about as long as the real ones at about the real speed.
export const lines=[
  {id:'VK',ends:['virtsu','kuivastu'],size:'big',look:0,sail:1200,dock:600,first:0},
  {id:'RH',ends:['rohukyla','heltermaa'],size:'big',look:1,sail:4500,dock:900,first:0},
  {id:'RS',ends:['rohukyla','sviby'],size:'small',look:2,sail:2100,dock:600,first:2700},
  {id:'MK',ends:['munalaid','kihnu'],size:'small',look:3,sail:3000,dock:600,first:0}
].map((q,i)=>build(q,i))

function build(q,i){
  const route=routes[q.id],{length:L,beam:B,deck}=sizes[q.size]
  const out=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/l,(b[1]-a[1])/l]}
  const dA=out(route[0],route[1]),dB=out(route.at(-1),route.at(-2))
  // The way runs on into the land at both ends, so a ferry lying further in still has a way under it.
  const way=measured(smooth([[route[0][0]-dA[0]*ext,route[0][1]-dA[1]*ext],...route,[route.at(-1)[0]-dB[0]*ext,route.at(-1)[1]-dB[1]*ext]]))
  const edge=[ext+harbours[q.ends[0]].shift,way.length-ext-harbours[q.ends[1]].shift],from=edge[0]+L/2+gap,to=edge[1]-L/2-gap,span=to-from
  // Gathers speed at `accel`, keeps the cruising speed and slows down in time: the whole crossing takes `sail`.
  const root=q.sail**2-4*span/accel
  if(!(root>0))throw Error(q.id+': too far to sail in '+q.sail+' s')
  const cruise=(q.sail-Math.sqrt(root))*accel/2
  const ships=names.ships[q.id]
  return {...q,i,route,way,edge,from,to,span,cruise,length:L,beam:B,deck,ships,period:2*(q.dock+q.sail),keep:ships.length>1?40:0}
}
const mod=(a,n)=>(a%n+n)%n
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
// Metres sailed and the speed, t seconds after leaving.
export function run(q,t){
  const a=accel,v=q.cruise,up=v/a,T=q.sail
  if(t<=0)return {s:0,speed:0}
  if(t>=T)return {s:q.span,speed:0}
  if(t<up)return {s:a*t*t/2,speed:a*t}
  if(t>T-up)return {s:q.span-a*(T-t)**2/2,speed:a*(T-t)}
  return {s:v*v/(2*a)+v*(t-up),speed:v}
}
// The middle of the ferry s metres from its mainland berth, with `side` metres to the right of the way (looking
// towards the island). Two ferries of one line keep to their own starboard side, so they pass 80 m apart.
function spot(q,s,side){
  const at=q.from+s,[x,z]=along(q.way,at),[x0,z0]=along(q.way,at-3),[x1,z1]=along(q.way,at+3),l=Math.hypot(x1-x0,z1-z0)||1
  return [x+(z0-z1)/l*side,z+(x1-x0)/l*side]
}
function pose(q,s,dir){
  const side=s2=>dir*q.keep*ease(Math.min(s2,q.span-s2)/600),r=q.length*.3
  const [x,z]=spot(q,s,side(s)),[bx,bz]=spot(q,s-r,side(s-r)),[fx,fz]=spot(q,s+r,side(s+r))
  // a as everywhere in the game: 0 north, the island end (u) forward along (-sin a, -cos a).
  return {x,z,a:Math.atan2(bx-fx,bz-fz)}
}
// Where ferry k of line q is at time t (server seconds) and what it is doing. doing: 'kai' at a quay, 'merel' at sea.
// at: the end it lies at (0 mainland, 1 island), dir: 1 sailing to the island, -1 back. leaves: seconds until it leaves
// its quay; arrives: seconds until it is in. ramps: how far down each end's ramp is (1 down, 0 up).
export function ferry(q,k,t){
  const ph=mod(t-q.first-k*q.period/q.ships.length+q.dock,q.period),info={line:q.i,id:q.id+k,k,name:q.ships[k],size:q.size,look:q.look,length:q.length,beam:q.beam,deck:q.deck}
  const quay=(end,since)=>({...info,...pose(q,end?q.span:0,0),speed:0,doing:'kai',at:end,dir:0,leaves:q.dock-since,arrives:0,
    ramps:end?[0,down(since,q.dock)]:[down(since,q.dock),0],departs:t+q.dock-since})
  if(ph<q.dock)return quay(0,ph)
  if(ph<q.dock+q.sail){const e=ph-q.dock,r=run(q,e);return {...info,...pose(q,r.s,1),speed:r.speed,doing:'merel',at:null,dir:1,leaves:0,arrives:q.sail-e,ramps:[0,0],departs:t-e,from:0,to:1}}
  if(ph<2*q.dock+q.sail)return quay(1,ph-q.dock-q.sail)
  const e=ph-2*q.dock-q.sail,r=run(q,e)
  return {...info,...pose(q,q.span-r.s,-1),speed:-r.speed,doing:'merel',at:null,dir:-1,leaves:0,arrives:q.sail-e,ramps:[0,0],departs:t-e,from:1,to:0}
}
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
    const base=q.first+k*q.period/q.ships.length+(end?q.sail+q.dock:0)
    let time=base+Math.ceil((t-base)/q.period)*q.period
    for(let m=0;m<n;m++,time+=q.period)list.push({time,name:q.ships[k],to:harbours[q.ends[1-end]].name,toward:harbours[q.ends[1-end]].to})
  }
  return list.filter(d=>d.time>t).sort((a,b)=>a.time-b.time).slice(0,n)
}
// A moment in server seconds as Tallinn wall-clock HH:MM: the ferries keep real time, as the coaches do.
const tallinn=new Intl.DateTimeFormat('et-EE',{timeZone:'Europe/Tallinn',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
export const clock=s=>tallinn.format(new Date(s*1000))
export function nextText(q,end,t){
  const d=departures(q,end,t,1)[0]
  return 'Järgmine praam '+d.toward+' '+clock(d.time)
}
// The trip one paid for: the ferry and the moment it leaves.
export const tripKey=s=>s.id+'@'+Math.round(s.departs)
