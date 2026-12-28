// B1513: Finnish tourists in Tallinn. A tipsy group sings in front of the karaoke bar by the Viru hotel (in the game
// Karaoke Hölsinki, the place 111438 of the map) and inside it a singer stands on a small stage; between Rotermann,
// Porto Franco and the harbour others pull two-wheeled hand trolleys stacked with crates of long drink and gin to
// the ferry terminals. Everything comes from the shared clock and fixed routes, so every player sees the same
// people at the same place. The names, brands and lines are made up (parody-names.js); the songs are no real songs.
// Pure, for finns.js and the tests.
import {headingTo} from './facing.js'
import {hash} from './chats-rules.js'
import {ferries,dwells,period} from './ships-rules.js'
import {cityMinutes} from './clock.js'
import {finns as names} from './parody-names.js'

const frac=n=>(n>>>0)/4294967296
const mod=(a,n)=>(a%n+n)%n
export const brands=names.brands

// ---- The karaoke bar. Its door (places.js frontageFor) faces west onto the square in front of the Viru hotel;
// out: the way out of the door, along: along the wall (to the south). The group stands a few metres out.
export const karaoke={id:111438,name:names.bar,door:{x:1149.6,z:203.5,a:-1.604}}
export const isKaraoke=place=>!!place&&(place.id===karaoke.id||/karaoke\s+h[öo]lsinki/i.test(place.name||''))
const out={x:Math.sin(karaoke.door.a),z:Math.cos(karaoke.door.a)},along={x:out.z,z:-out.x}
export const frame={out,along}
// A point u metres out of the door and v along the wall.
export const spot=(u,v)=>({x:karaoke.door.x+out.x*u+along.x*v,z:karaoke.door.z+out.z*u+along.z*v})
// The bar's sign on a pole by the door: the one who hugs it stands on its square side.
export const pole=spot(2.3,2.9)
// How many stand outside at the city's minute: few by day, more in the evening, most at night, a few left at dawn.
export function crowdSize(minutes){
  const h=mod(minutes,1440)/60
  if(h>=21||h<3)return 6
  if(h>=18)return 5
  if(h>=15)return 4
  return 3
}
// Inside: the singer always, one to three listeners in front of the stage.
export const listeners=minutes=>Math.max(1,crowdSize(minutes)-3)
// Who does what outside, by place in the group: the lead singer, the one on the kerb, the one hugging the pole,
// then the swaying chorus. x, z, a (a figure looks along -sin a, -cos a, as in staff-rules.js).
const facing=headingTo
export function member(k){
  const centre=spot(4.6,.2)
  if(k===0){const p=spot(4.4,-.9);return {role:'sing',...p,a:facing(p,spot(4.9,1.2))}}
  if(k===1){const p=spot(6.6,-2.6);return {role:'kerb',...p,a:facing(p,spot(3,-3.6))}}
  if(k===2){const p=spot(2.75,2.9);return {role:'hug',...p,a:facing(p,pole)}}
  const turn=[.6,2.1,3.5][k-3]??k,r=1.25,p={x:centre.x+Math.cos(turn)*r,z:centre.z+Math.sin(turn)*r}
  return {role:'sway',...p,a:facing(p,centre)}
}
// The Estonian who waits on the square and rolls his eyes at them.
export const local={...spot(9.5,-7.5),a:facing(spot(9.5,-7.5),spot(4.6,.2))}

// ---- The lines. Bubbles change in spans of `span` seconds; in each, one or two of the group may speak.
export const lines={...names.lines.fi,...names.lines.et}
export const span=3.5
// The line of member k (of size) at t seconds, or ''. The singer sings most spans; the rest now and then; every
// 40 s the whole group toasts for three seconds and one of them says so.
export function said(k,size,t,seed=0){
  const n=Math.floor(t/span),h=hash(seed*7919+n,k*131+size)
  if(toasting(t))return k===mod(Math.floor(t/40),size)?lines.toast[mod(Math.floor(t/40),lines.toast.length)]:''
  const role=k<3?['sing','kerb','hug'][k]:'sway'
  if(role==='sing')return h%5<3?lines.song[(h>>>4)%lines.song.length]:''
  if(h%7!==0)return ''
  const list=role==='kerb'?lines.kerb:role==='hug'?lines.hug:lines.shout
  return list[(h>>>5)%list.length]
}
export const toasting=t=>mod(t,40)<3
// The local's line, every 12 s, two times in three.
export function grumble(t,seed=0){
  const n=Math.floor(t/12),h=hash(seed+n,4242)
  return mod(t,12)<4.5&&h%3?lines.local[(h>>>3)%lines.local.length]:''
}

// ---- The hauls. A route is legs of a street's middle line, each shifted to its pavement (the left side of the
// way it is drawn is positive, as in chats-rules.js: half the carriageway and 1.15 m), or 0 on a footway. The
// lines are the game's own streets (Ahtri, Jõe, Lootsi, Uus-Sadama, Kai and the harbour's footways).
export function shifted(line,off){
  if(!off)return line.map(([x,z])=>[x,z])
  return line.map((q,i)=>{
    const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)],len=Math.hypot(b[0]-a[0],b[1]-a[1])||1
    const dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len
    return [q[0]+dz*off,q[1]-dx*off]
  })
}
const left=4.65
export const routes=[
  {id:'rotermann',shop:names.shops.rotermann,from:'Rotermanni kvartal',to:'D-terminal',kinds:['lonkero','lonkero','gini','kalja'],legs:[
    // Ahtri's south pavement from Rotermann east, over Ahtri to its north pavement, Jõe's and Lootsi's west pavement
    // north, over Uus-Sadama to its north pavement.
    [-5.6,[[1290,-165],[1324,-151],[1359,-142],[1382,-137],[1406,-134],[1452,-133],[1467,-131],[1491,-132],[1520,-137],[1569,-149],[1585,-155]]],
    [5.15,[[1585,-181],[1614,-190],[1625,-193],[1634,-196],[1647,-201]]],
    [left,[[1652,-202],[1655,-212],[1658,-223],[1661,-235],[1671,-268],[1676,-286],[1684,-318],[1689,-338],[1691,-349]]],
    [left,[[1692,-362],[1691,-378],[1690,-386],[1686,-402],[1684,-409],[1680,-420],[1673,-438],[1671,-443],[1670,-454],[1672,-465]]],
    [left,[[1680,-483],[1721,-476],[1731,-475],[1746,-474],[1753,-476],[1768,-481],[1798,-491],[1807,-495],[1814,-498],[1872,-520],[1879,-522],[1894,-526],[1908,-528]]]
  ]},
  {id:'portofranco',shop:names.shops.portofranco,from:'Porto Franco',to:'A-terminal',kinds:['lonkero','lonkero','siideri','gini'],legs:[
    // Kai's north pavement along Porto Franco, over Logi, the harbour's footway to the A-terminal.
    [left,[[1244,-544],[1261,-550],[1277,-556],[1316,-572],[1379,-598]]],
    [0,[[1399,-597],[1416,-610],[1440,-619],[1530,-655],[1535,-663],[1533,-680],[1527,-690],[1521,-694],[1504,-703],[1494,-704]]]
  ]},
  {id:'sadamaturg',shop:names.shops.sadamaturg,from:'Sadama turg',to:'D-terminal',kinds:['gini','gini','lonkero','kalja'],legs:[
    // From the harbour market over the Admiralty footbridge and along the quay to the D-terminal.
    [0,[[1466,-605],[1468,-623],[1529,-648],[1535,-646],[1532,-625],[1552,-587],[1554,-582],[1569,-540],[1576,-539],[1604,-551],
      [1629,-556],[1659,-566],[1697,-579],[1728,-591],[1757,-601],[1771,-600],[1776,-588],[1776,-578],[1783,-559],[1787,-550]]]
  ]}
].map(r=>{
  const line=r.legs.flatMap(([off,l])=>shifted(l,off)),at=[0]
  for(let i=1;i<line.length;i++)at.push(at[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]))
  return {...r,line,at,length:at.at(-1)}
})
// The point s metres along route r and the way it goes.
export function at(r,s){
  s=Math.max(0,Math.min(r.length,s))
  let a=1,b=r.at.length-1
  while(a<b){const m=a+b>>1;if(r.at[m]<s)a=m+1;else b=m}
  const [x,z]=r.line[a-1],[u,v]=r.line[a],len=r.at[a]-r.at[a-1]||1,f=(s-r.at[a-1])/len
  return {x:x+(u-x)*f,z:z+(v-z)*f,dx:(u-x)/len,dz:(v-z)/len}
}

// Pulling a loaded trolley is slow: under a walker's pace. A puller may leave the shop every `gap` seconds; how
// likely is by the city's hour at the moment he leaves (shops open by day) and the ferries about to sail.
export const pace=.85,gap=45,drop=7
export function share(minutes,sailing){
  const h=mod(minutes,1440)/60
  const base=h<6?.05:h<9?.2:h<21?.32:.12
  return Math.min(.7,base+.12*sailing)
}
// Ferries at their quay that sail within 15 minutes (ships-rules.js timetable) at t seconds.
export function sailingSoon(t,within=900){
  let n=0
  ferries.forEach((f,i)=>{const u=mod(t-f.offset,period);if(u<dwells[i]&&dwells[i]-u<within)n++})
  return n
}
const byKind=new Map()
// Who is on route ri at t: [{slot, seed, brand, crates, mate, s, x, z, dx, dz, walking, drop (seconds into a
// fallen crate, or -1)}]. epoch: the server's city epoch (clock.js), so the hour is everyone's.
const off=[]
export function pullers(ri,t,epoch){
  const r=routes[ri],trip=r.length/pace+drop,first=Math.floor((t-trip)/gap)+1,last=Math.floor(t/gap),list=[]
  for(let n=first;n<=last;n++){
    const start=n*gap,seed=hash(ri*7717+n,90210)
    // B1982: whether he sets off is settled once: the hour and the ferries at the moment he leaves the shop do not change.
    const s0=(ri*97+n&63),o=off[s0]??={ri:-1,n:-1,epoch:0,goes:false}
    if(o.ri!==ri||o.n!==n||o.epoch!==epoch){o.ri=ri;o.n=n;o.epoch=epoch;o.goes=frac(seed)<share(cityMinutes(start*1000,epoch),sailingSoon(start))}
    if(!o.goes)continue
    const u=t-start-(seed>>>8)%9 // a few seconds out of step
    if(u<0)continue
    // One in four drops the top crate once on the way, somewhere in the middle, and stops to pick it up.
    const falls=(seed>>>4)%4===0,where=r.length*(.25+.5*frac(Math.imul(seed,0x9e3779b1))),stopAt=where/pace
    let s,d=-1
    if(!falls||u<stopAt)s=u*pace
    else if(u<stopAt+drop){s=where;d=u-stopAt}
    else s=(u-drop)*pace
    if(s>=r.length)continue
    const kind=r.kinds[(seed>>>12)%r.kinds.length],kinds=byKind.get(kind)??byKind.set(kind,brands.filter(b=>b.kind===kind)).get(kind)
    const q=at(r,s)
    list.push({route:ri,slot:n,seed,brand:kinds[(seed>>>16)%kinds.length].name,crates:3+(seed>>>20)%2,mate:(seed>>>22)%3===0,
      s,...q,walking:d<0,drop:d})
  }
  return list
}
// What a puller says now: a line now and then on the way, an "oops" when the crate falls.
export function shout(q,t){
  if(q.drop>=0)return q.drop<3.5?lines.oops[q.seed%lines.oops.length]:q.drop>5?lines.fixed[q.seed%lines.fixed.length]:''
  const n=Math.floor(t/5),h=hash(q.seed+n,777)
  return h%6===0?lines.haul[(h>>>3)%lines.haul.length]:''
}
// The trolley's top crate during a fall: 0 on the stack, 1 on the ground, back up as it is lifted (0..1 each).
export function fallen(d){
  if(d<0)return {down:0,lift:0,bend:0}
  if(d<.5)return {down:d/.5,lift:0,bend:0}
  if(d<2)return {down:1,lift:0,bend:0}
  if(d<4)return {down:1,lift:0,bend:(d-2)/2}
  if(d<6)return {down:1,lift:(d-4)/2,bend:1-(d-4)/2}
  return {down:1-(d-6),lift:1,bend:0}
}

// ---- Helping. E next to a walking puller: walk with him; after `helpFor` seconds together, or when he reaches
// the terminal, he thanks you with a toast and a few euros (stats.money, capped by the server like every earning).
export const helpReach=2.6,helpFor=40,stray=20
export const tip=seed=>5+seed%6
