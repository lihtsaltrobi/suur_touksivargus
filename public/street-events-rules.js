// B1196 (M130): random street events in the shared world. A street musician draws a small crowd, an ice-cream van
// stops with a queue, movers carry a sofa from a van parked in the lane, a dog gets loose with its owner running
// after it, a burst water pipe floods a patch of street while two workers dig, a film crew shoots with a "Vaikust!"
// sign. They are not organised by players (that is B897, events-rules.js, the phone's Sündmused); they come from
// the shared clock, so every player near one sees the same event at the same spot doing the same thing.
//
// How the schedule works, all pure so two browsers agree without asking the server:
// - The map is cut into the 300 m city tiles (cells i,j) and those into blocks of 3×3 cells. Time is cut into
//   periods of `period` real seconds. In each block and period a hash picks up to `perBlock` cells, each of which
//   hosts an event with chance `chance`: never more than perBlock in a 900 m block at once.
// - A hosting cell gets one kind, by weight among those that fit the spots the cell has (its tile's named streets,
//   and the squares and parks of the map) and the city hour at the start. The whole event (arrive, the middle,
//   leave) fits inside its period, so one cell never has two at once.
// - A street spot lies at least `edge` m inside its cell and `clearOf` m from every square or park, and those are far
//   apart, so two events of different cells are always more than two radii apart and never share a spot. One that
//   would overlap a player-organised event (B897) nearby is left out.
// Each event: a start (people walk in from 45 m, vans drive in), a middle and an end in which all walk or drive
// off; once over, nothing of it is left within its radius.
import {open as marketOpen,square} from './market-rules.js'
import {cityMinutes,cityEpoch} from './clock.js'
import {places as meetPlaces,endOf} from './events-rules.js'
import {centres} from './throng-rules.js'

export const cell=300,block=3,edge=26,period=600,perBlock=3,chance=.8
// Drawn at once (the nearest), how far off one is looked at, and the distance within which a figure may not appear
// or vanish (sight); tail: seconds the leavers keep walking off after the end before they are taken away.
export const most=3,view=360,sight=80,tail=20,walkIn=45,driveIn=60

// The kinds. where: the spot types it can happen at; weight: how often against the others; len: the middle in real
// seconds, arrive and leave around it; hours: the city clock at the start [from, to); radius: the ground it takes.
export const kinds={
  muusik:{name:'Tänavamuusik',where:['square','park','street'],weight:3,len:240,arrive:22,leave:22,hours:[9,23],radius:10,
    line:'Tänavamuusik mängib „Mu isamaa armas“ lõõtsal, väike rahvas koguneb'},
  jaatis:{name:'Jäätiseauto',where:['street','side'],weight:2,len:180,arrive:14,leave:14,hours:[10,21],radius:12,
    line:'Jäätiseauto peatus, järjekord tekkis kohe'},
  kolimine:{name:'Kolimine',where:['side'],weight:2,len:300,arrive:14,leave:14,hours:[8,20],radius:14,
    line:'Kolimisauto seisab sõidurajal, kaks meest tassivad diivanit'},
  koer:{name:'Koer lahti',where:['side','street','park'],weight:2,len:90,arrive:10,leave:22,hours:[6,23],radius:22,
    line:'Koer Muri pääses rihma otsast, peremees jookseb järele'},
  toru:{name:'Veetoruavarii',where:['side','street'],weight:1,len:300,arrive:22,leave:24,hours:[0,24],radius:12,
    line:'Veetoru purunes, tänaval on lomp ja veevärgi mehed kaevavad'},
  film:{name:'Võttegrupp',where:['square','street','park'],weight:1,len:300,arrive:22,leave:22,hours:[8,22],radius:14,
    line:'Võttegrupp filmib, silt ütleb „Vaikust! Võte käib“'},
}
export const kindIds=Object.keys(kinds)
export const total=k=>kinds[k].arrive+kinds[k].len+kinds[k].leave

// A number from 0 up to 1 for four whole numbers, the same in every browser.
export function unit(a,b,c,d){
  let h=Math.imul((a|0)^0x9e3779b9,0x85ebca6b)
  h=Math.imul(h^(b|0)^(h>>>15),0xc2b2ae35);h=Math.imul(h^(c|0)^(h>>>13),0x27d4eb2f);h=Math.imul(h^(d|0)^(h>>>16),0x165667b1)
  h^=h>>>15;h=Math.imul(h,0x85ebca6b);h^=h>>>13
  return (h>>>0)/4294967296
}
export const cellOf=v=>Math.round(v/cell)
export const periodOf=t=>Math.floor(t/1000/period)
const blockOf=i=>Math.floor(i/block)

// ---- Where. The fixed spots: the squares and parks of the Sündmused app (B897) and the busy squares and markets of
// the street crowd (throng-rules.js), each in the cell it lies in. a: a facing, w: no street, so the kerb is at 0.
const parkIds=new Set(['toompark','kadriorg','lauluvaljak','pirita','stroomi'])
export const fixed=[]
for(const q of meetPlaces)if(q.id!=='rapla')fixed.push({x:q.x,z:q.z,a:0,w:0,type:parkIds.has(q.id)?'park':'square',name:q.name})
for(const q of centres)if((q.kind==='square'||q.kind==='market')&&!fixed.some(f=>Math.hypot(f.x-q.x,f.z-q.z)<80))
  fixed.push({x:q.x,z:q.z,a:0,w:0,type:'square',name:q.name})
const inside=(x,z,i,j)=>Math.abs(x-i*cell)<=cell/2-edge&&Math.abs(z-j*cell)<=cell/2-edge
// A fixed spot belongs to the cell it lies in, edge or not; street spots keep `clearOf` m away from all of them.
export const clearOf=60
export const fixedIn=(i,j)=>fixed.filter(q=>cellOf(q.x)===i&&cellOf(q.z)===j)
const byFixed=(x,z)=>fixed.some(q=>Math.abs(q.x-x)<clearOf&&Math.abs(q.z-z)<clearOf&&Math.hypot(q.x-x,q.z-z)<clearOf)

// The street spots of tile i,j from its ways (the same data in every browser): every `step` m along a named street,
// not on a bridge, in a passage, on a ferry or a cycle path; a wide one (≥ 7 m) is a 'street', a narrower one ≥ 4 m
// a 'side' street. x,z on the middle line, a its direction, w its width. Only points well inside the cell.
export const step=35
// rails: the tile's railway and tram lines ([[x,z],…]); a spot whose pavement lies within `railGap` m of one is left out, so
// nobody carries a sofa onto the tracks.
export const railGap=10
function toLine(line,x,z){
  let best=Infinity
  for(let k=1;k<line.length;k++){
    const [a,b]=line[k-1],dx=line[k][0]-a,dz=line[k][1]-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
    best=Math.min(best,Math.hypot(x-a-dx*f,z-b-dz*f))
  }
  return best
}
// B2388: whether another street than this way comes within CROSSING m of x, z: no hole is fenced off in the middle of a junction.
const CROSSING=17
const boxOf=w=>{let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity;for(const [x,z] of w.line){a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)}return {w,a:a-CROSSING,b:b-CROSSING,c:c+CROSSING,d:d+CROSSING}}
const crossed=(all,own,x,z)=>all.some(o=>x>o.a&&x<o.c&&z>o.b&&z<o.d&&o.w!==own&&o.w.name!==own.name&&toLine(o.w.line,x,z)<CROSSING)
// Where a kind may be.
export const suits=(kind,q)=>kinds[kind].where.includes(q.type)&&!(kind==='toru'&&q.cross)
// rob, 2.1.2027: nobody plays, films or sells ice cream beside a highway. A spot has HOUSES houses within NEAR m and its street is no
// fast one. blocks: lists of the tile's houses (the same in every browser); without them only the speed counts.
export const HOUSES=4,NEAR=60
export const lived=(blocks,x,z)=>{let n=0;for(const b of blocks){const q=b.line?.[0];if(q&&Math.abs(q[0]-x)<NEAR&&Math.abs(q[1]-z)<NEAR&&++n>=HOUSES)return true}return false}
const quick=w=>!!w.link||!!w.limits?.some(l=>l[2]>50)
export function streetSpots(ways,i,j,out=[],rails=null,blocks=null){
  const all=(ways||[]).filter(w=>w?.line?.length>1&&w.width>=4&&!w.ferry&&!w.bridge&&!w.passage).map(boxOf)
  for(const way of ways||[]){
    const line=way?.line
    if(!line||line.length<2||!way.name||way.bridge||way.passage||way.ferry||way.bike||!(way.width>=4)||quick(way))continue
    const type=way.width>=7?'street':'side'
    let run=0,next=step/2
    for(let k=1;k<line.length&&out.length<400;k++){
      const [x0,z0]=line[k-1],dx=line[k][0]-x0,dz=line[k][1]-z0,len=Math.hypot(dx,dz)
      while(len>0&&next<=run+len){
        const f=(next-run)/len,x=x0+dx*f,z=z0+dz*f
        if(inside(x,z,i,j)&&!byFixed(x,z)&&(!blocks||blocks.some(l=>lived(l,x,z)))&&!rails?.some(l=>l?.length>1&&toLine(l,x,z)<way.width/2+railGap))out.push({x:Math.round(x*10)/10,z:Math.round(z*10)/10,a:Math.round(Math.atan2(dx,dz)*1000)/1000,w:way.width,type,...crossed(all,way,x,z)&&{cross:true}})
        next+=step
      }
      run+=len
    }
  }
  return out
}
// All the spots of cell i,j: its fixed ones first, then its streets (null while its tile has not loaded).
export const spotsIn=(i,j,ways,rails,blocks)=>ways?streetSpots(ways,i,j,fixedIn(i,j),rails,blocks):null

// ---- When. Does cell i,j host an event in period n? The block's cells in the hash's order, the first perBlock.
export function hosts(i,j,n){
  const bi=blockOf(i),bj=blockOf(j),mine=unit(i,j,n,7)
  let before=0
  for(let u=0;u<block;u++)for(let v=0;v<block;v++){
    const ci=bi*block+u,cj=bj*block+v
    if((ci!==i||cj!==j)&&unit(ci,cj,n,7)<mine)before++
  }
  return before<perBlock&&unit(i,j,n,11)<chance
}
const hourOf=(t,epoch)=>cityMinutes(t,epoch)/60
const open=(k,h)=>{const [a,b]=kinds[k].hours;return h>=a&&h<b}
// A player-organised event (B897: {x, z, at, len minutes}) within 60 m whose time overlaps [start, end).
const clash=(q,start,end,busy)=>!!busy?.some(e=>!e.cancelled&&e.at<end&&endOf(e)>start&&Math.hypot(e.x-q.x,e.z-q.z)<60)
// B1688: the Christmas market fills Raekoja plats: no film crew or band stands in its huts while it is open.
const inMarket=(q,at)=>Math.hypot(q.x-square.x,q.z-square.z)<40&&marketOpen(at)
const startOf=(kind,n,u)=>(n*period+Math.floor(u*(period-total(kind)-tail)))*1000

// The event of cell i,j in period n, or null. spots: spotsIn(i,j,ways) (null: not known yet, so no event either);
// busy: the player-organised events (net.events.list). The same answer for the same arguments, anywhere.
export function eventIn(i,j,n,spots,{epoch=cityEpoch,busy=null}={}){
  if(!spots?.length||!hosts(i,j,n))return null
  const u=unit(i,j,n,19)
  const fit=kindIds.filter(k=>open(k,hourOf(startOf(k,n,u),epoch))&&spots.some(q=>suits(k,q)))
  if(!fit.length)return null
  let r=unit(i,j,n,13)*fit.reduce((s,k)=>s+kinds[k].weight,0),kind=fit.at(-1)
  for(const k of fit)if((r-=kinds[k].weight)<0){kind=k;break}
  const at=pick(kind,spots,unit(i,j,n,17)),start=startOf(kind,n,u)
  if(!at||inMarket(at,start)||clash(at,start,start+total(kind)*1000,busy))return null
  return make(kind,at,start,`${kind}:${i},${j}:${n}`,unit(i,j,n,23))
}
// One of the spots that suit kind, by u (0..1).
export function pick(kind,spots,u){
  const list=spots.filter(q=>suits(kind,q))
  return list.length?list[Math.min(list.length-1,Math.floor(u*list.length))]:null
}
// An event record. side: which side of the street it keeps to (+1 right of the direction, -1 left).
export function make(kind,at,start,id,u=.5){
  const k=kinds[kind],side=u<.5?1:-1
  return {id,kind,x:at.x,z:at.z,a:at.a,w:at.w,type:at.type,side,seed:Math.floor(u*1e6),start,
    middle:start+k.arrive*1000,leave:start+(k.arrive+k.len)*1000,end:start+total(kind)*1000}
}
// Every event of the cells within reach of x,z at time t (each cell's spots from spotsOf(i,j), null if unknown).
// out is filled and returned. An event with its tail ends inside its own period, so one period is enough.
export function eventsNear(x,z,t,spotsOf,{epoch=cityEpoch,busy=null,reach=view,out=[]}={}){
  out.length=0
  const n=periodOf(t),r=Math.ceil(reach/cell)
  for(let i=cellOf(x)-r;i<=cellOf(x)+r;i++)for(let j=cellOf(z)-r;j<=cellOf(z)+r;j++){
    const spots=spotsOf(i,j)
    if(!spots)continue
    const ev=eventIn(i,j,n,spots,{epoch,busy})
    if(ev&&t>=ev.start&&t<ev.end+tail*1000&&Math.hypot(ev.x-x,ev.z-z)<=reach)out.push(ev)
  }
  return out
}

// The nearest `most` of the events, so no more are ever drawn at once; nearest first.
export function nearest(list,x,z,n=most){
  return list.slice().sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z)||(a.id<b.id?-1:1)).slice(0,n)
}

// ---- The stage at t: 'before', 'arrive', 'on', 'leave', 'tail' (gone from the spot, the leavers still walking off)
// or 'over'; f: how far into it (0..1). out is reused.
export function stageAt(ev,t,out={stage:'',f:0}){
  const k=kinds[ev.kind]
  if(t<ev.start){out.stage='before';out.f=0}
  else if(t<ev.middle){out.stage='arrive';out.f=(t-ev.start)/(k.arrive*1000)}
  else if(t<ev.leave){out.stage='on';out.f=(t-ev.middle)/(k.len*1000)}
  else if(t<ev.end){out.stage='leave';out.f=(t-ev.leave)/(k.leave*1000)}
  else if(t<ev.end+tail*1000){out.stage='tail';out.f=(t-ev.end)/(tail*1000)}
  else{out.stage='over';out.f=1}
  return out
}
// May a browser start drawing an event it has not drawn yet? Only while its people are still far off walking in,
// or when the player is out of sight of the spot: nobody pops up in front of anyone.
export const mayShow=(stage,f,metres)=>stage==='arrive'&&f<.15||metres>sight&&(stage==='arrive'||stage==='on'||stage==='leave')
// Must a drawn event go? Over, or the player far off.
export const mustGo=(stage,metres)=>stage==='over'||stage==='before'||metres>view+40

// ---- The cast. Each role: u along the street, v across from the kerb (+ onto the pavement, - into the road), a the
// facing in the local frame (0 along the street), how it comes (from: [u,v]) and goes (to: [u,v], or from).
// kind 'van' is drawn as a van, 'dog' a dog, 'prop' a still object, the rest are people.
const P=(role,u,v,a,from,to,o={})=>({role,u,v,a,from,to:to||from,...o})
export const casts={
  muusik:[P('muusik',0,2.5,Math.PI/2,[-walkIn,3]),
    P('kuulaja',-2.2,5.2,-Math.PI/2,[-walkIn,5],[-walkIn,6]),P('kuulaja',-.6,5.9,-Math.PI/2,[walkIn,5.5]),P('kuulaja',1.2,5.6,-Math.PI/2,[walkIn,6],[walkIn,4]),
    P('kuulaja',2.6,4.9,-Math.PI/2,[-walkIn,4.5],[walkIn,5]),P('laps',.4,4.4,-Math.PI/2,[walkIn,4.5],[-walkIn,5],{small:true}),
    P('kast',.9,2.9,0,null,null,{kind:'prop',with:'muusik'})],
  jaatis:[P('auto',0,-1.3,0,[-driveIn,-1.3],[driveIn,-1.3],{kind:'van'}),P('müüja',-.45,-.34,Math.PI/2,null,null,{kind:'inside',with:'auto'}),
    P('ootaja',-.4,1.6,-Math.PI/2,[-walkIn,2],[walkIn,2]),P('ootaja',-1.4,2.1,-Math.PI/2.3,[walkIn,2.5],[-walkIn,2]),
    P('ootaja',-2.5,2.4,-Math.PI/2.6,[-walkIn,3]),P('laps',.8,1.8,-Math.PI/2,[walkIn,2],[walkIn,3],{small:true})],
  kolimine:[P('auto',0,-1.3,0,[-driveIn,-1.3],[driveIn,-1.3],{kind:'van'}),
    P('kolija',-3.6,-1.2,0,[-walkIn,2],[-walkIn,2.5],{carry:true}),P('kolija',-3.6,1,0,[walkIn,2.5],[walkIn,2],{carry:true}),
    P('diivan',-3.6,-.1,0,null,null,{kind:'prop',with:'kolija'}),P('kastid',-1.5,3.4,0,null,null,{kind:'prop',grow:true})],
  koer:[P('koer',0,1.6,0,[-walkIn,1.6],[walkIn,1.6],{kind:'dog',run:true}),P('peremees',-4,1.8,0,[-walkIn-4,1.8],[walkIn-2,1.8],{run:true})],
  toru:[P('lomp',0,-1.5,0,null,null,{kind:'prop',puddle:true}),P('purse',0,-1.5,0,null,null,{kind:'prop',spray:true}),
    P('tööline',-1.7,-2,Math.PI/2.4,[-walkIn,1.5]),P('tööline',1.9,-1.8,-Math.PI/2.4,[walkIn,1.5]),
    P('koonused',0,-1.5,0,null,null,{kind:'prop',cones:true})],
  film:[P('kaamera',0,3,Math.PI/2,null,null,{kind:'prop',with:'operaator'}),P('operaator',0,2.4,Math.PI/2,[-walkIn,3]),
    P('režissöör',1.8,2.2,Math.PI/2.4,[walkIn,3]),P('näitleja',-1,6.6,0,[-walkIn,6],[walkIn,6],{acts:true}),
    P('näitleja',1,6.6,Math.PI,[walkIn,6],[-walkIn,6],{acts:true}),P('silt',3.4,3.4,-Math.PI/2,null,null,{kind:'prop',with:'režissöör'})],
}
// Where the kerb is: half the street out from the middle line on the event's side (a square has none).
export const kerbOf=ev=>ev.w?ev.w/2:0
// B2388: round the hole in the street stand two barriers, one towards each way the cars come, and a row of cones along the carriageway: [kind, u, v]. They take
// WIDE m of it; where less than PASS m of the street would be left for the cars, all of it lies so much nearer to the pavement.
export const fence=[['barrier',-3.7,-1.45],['barrier',3.7,-1.45],['cone',-2.5,-2.75],['cone',-.85,-2.75],['cone',.85,-2.75],['cone',2.5,-2.75]]
const WIDE=2.9,PASS=3.4
export const aside=ev=>ev.kind==='toru'&&ev.w?Math.max(0,WIDE-Math.max(0,ev.w-PASS)):0
// What of an event the traffic has to go round, from the kerb: [u, v, half long, heading 0 along the street] of a vehicle's box, or a person.
export const inTheRoad={toru:{u:0,v:-1.4,half:3.95}}
// Local (u,v) to the world. out is reused.
export function toWorld(ev,u,v,out){
  const s=Math.sin(ev.a),c=Math.cos(ev.a),vv=(kerbOf(ev)+v+aside(ev))*ev.side
  out.x=ev.x+s*u+c*vv;out.z=ev.z+c*u-s*vv
  return out
}
const lerp=(a,b,f)=>a+(b-a)*f
const ease=f=>f<=0?0:f>=1?1:f*f*(3-2*f)
// A role's pose at t: x, z, a (the world heading it looks along, atan2(dx,dz); people and vans are drawn facing it),
// moving (walking or driving), shown, size 0..1 for a prop (the puddle grows and dries, the boxes pile up) and lift
// (a mover's arms up with a load). out is reused; nothing is allocated.
export function poseAt(ev,role,t,out={x:0,z:0,a:0,moving:false,shown:false,size:0,lift:0}){
  const k=kinds[ev.kind],st=stageAt(ev,t,scratch),s=(t-ev.middle)/1000,stage=st.stage
  let u=role.u,v=role.v,a=role.a,moving=false,shown=stage!=='before'&&stage!=='over',size=1,lift=0
  const come=role.from,away=role.to,van=role.kind==='van'
  if(!shown){}
  else if(role.kind==='prop'||role.kind==='inside'){
    // Props come with the van or the people that bring them, grow in as they arrive and shrink as they go.
    size=stage==='arrive'?ease((st.f-.7)/.3):stage==='on'?1:stage==='leave'?1-ease(st.f/.3):0
    if(role.puddle)size=stage==='arrive'?ease(st.f):stage==='on'?1:stage==='leave'?1-ease(st.f):0
    if(role.grow&&stage==='on')size=Math.min(1,.25+st.f)
    shown=size>0
    if(role.kind==='inside')shown=stage==='on'
    if(role.spray)shown=stage==='arrive'&&st.f>.2||stage==='on'&&st.f<.6
    if(role.with==='kolija'){shown=false;if(stage==='on'){act(ev,role,s);u=tmp.u;v=tmp.v;lift=tmp.lift;shown=lift>0}} // the load is carried
  }else if(stage==='arrive'&&come){
    const f=van?ease(st.f):Math.min(1,st.f/.9)
    u=lerp(come[0],role.u,f);v=lerp(come[1],role.v,f);moving=f<1
    if(moving)a=van?(role.u>=come[0]?0:Math.PI):Math.atan2(role.v-come[1],role.u-come[0])
  }else if((stage==='leave'||stage==='tail')&&away){
    const f=stage==='tail'?1+st.f*tail/k.leave:van?ease(st.f):st.f
    u=lerp(role.u,away[0],f);v=lerp(role.v,away[1],Math.min(1,f));moving=true
    a=van?(away[0]>=role.u?0:Math.PI):Math.atan2(away[1]-role.v,away[0]-role.u)
  }else if(stage==='on'){act(ev,role,s);u=tmp.u;v=tmp.v;a=tmp.a;moving=tmp.moving;lift=tmp.lift}
  else if(stage==='tail')shown=false
  toWorld(ev,u,v,out)
  // The local facing (0 along the street, π/2 towards the pavement side) as a world heading.
  const su=Math.sin(ev.a),cu=Math.cos(ev.a),ca=Math.cos(a),sa=Math.sin(a)*ev.side
  out.a=Math.atan2(ca*su+sa*cu,ca*cu-sa*su)
  out.moving=moving;out.shown=shown;out.size=size;out.lift=lift
  return out
}
const scratch={stage:'',f:0},tmp={u:0,v:0,a:0,moving:false,lift:0}
// What each kind does in its middle (s seconds into it), into tmp.
function act(ev,role,s){
  tmp.u=role.u;tmp.v=role.v;tmp.a=role.a;tmp.moving=false;tmp.lift=0
  if(ev.kind==='kolimine'&&(role.carry||role.with==='kolija')){
    // From the van's back door (v -1.2) to the house (v 5) and back, 16 s a round, a load on the way out.
    const q=(s%16)/16,f=q<.4?q/.4:q<.5?1:q<.9?1-(q-.5)/.4:0,off=role.with==='kolija'?1.1:role.v+1.2
    tmp.v=lerp(-1.2,5,f)+off;tmp.moving=q<.4||q>=.5&&q<.9;tmp.a=q<.5?Math.PI/2:-Math.PI/2;tmp.lift=q<.45?1:0
    if(role.with==='kolija')tmp.moving=false
  }else if(ev.kind==='koer'&&role.run){
    // The dog zigzags along the pavement, 18 m each way; the owner runs after it, a couple of seconds behind.
    const q=s-(role.kind==='dog'?0:1.2),span=18,d=((q*5.2)%(4*span)+4*span)%(4*span)
    tmp.u=d<2*span?d-span:3*span-d;tmp.v=role.v+Math.sin(q*1.7)*(role.kind==='dog'?1.2:.4);tmp.moving=true;tmp.a=d<2*span?0:Math.PI
  }else if(ev.kind==='film'&&role.acts){
    // A take: the two walk towards each other for 8 s of every 20, stand, then back to their marks.
    const q=s%20,f=q<8?q/8:q<12?1:q<16?1-(q-12)/4:0
    tmp.u=lerp(role.u,role.u*-.3,f);tmp.moving=q<8||q>=12&&q<16;tmp.a=q<12||q>=16?role.a:role.a+Math.PI
  }
  return tmp
}
// Is a take running in the film crew's middle (s seconds in)? Then the director wants quiet.
export const rolling=s=>s>=0&&s%20<12

// ---- What a player can do, and what comes of it. Each act once per event (the browser keeps which).
export const acts={
  muusik:{key:'tip',label:'Viska münt kübarasse (1 €)',cost:1,say:'Aitäh! See lugu on sulle!'},
  jaatis:{key:'buy',label:'Osta pulgajäätis (2 €)',cost:2,food:'kiosk:jäätis',say:'Palun! Ilusat päeva!'},
  kolimine:{key:'help',label:'Aita diivanit tassida',pay:5,say:'Tänks, vend! Võta viis eurot.'},
  koer:{key:'catch',label:'Püüa koer kinni',pay:3,say:'Muri! Oi, aitäh! Siin on natuke kommiraha.'},
  toru:null,
  film:{key:'extra',label:'Seisa kaadris statistina',pay:4,say:'Suurepärane statist! Siin on honorar.'},
}
export const reach=2.6
// A player disturbs an event: racing through it, or a shot nearby. What the cast says back (local to the browser).
export const disturbs=(metres,speed,shotAgo,radius)=>metres<radius&&speed>7||shotAgo>=0&&shotAgo<1.5&&metres<radius*3
export const shouts={
  muusik:'Hei! Ma mängin siin!',jaatis:'Ettevaatust, lapsed!',kolimine:'Ettevaatust, diivan!',koer:'Muri, ära karda!',
  toru:'Aeglasemalt! Siin on remont!',film:'Stopp! Kaadrist välja!',
}
// Watching: standing still within `watchAt` m for `watchFor` s gets a word from the cast, no money.
export const watchAt=9,watchFor=15
export const watched={
  muusik:'Rahvas plaksutab. Muusik kummardab.',jaatis:'Lapsed lakuvad jäätist, keegi pillas oma maha.',kolimine:'Diivan ei mahu ukse vahelt. Proovitakse viltu.',
  koer:'Muri jookseb ringiga tagasi ja haugub rõõmsalt.',toru:'Töömees: „Toru oli vana nagu Kalevipoeg.“',film:'Režissöör: „Hästi! Veel üks võte.“',
}
// The outcome of an act: {text, money (+ earned, − paid), food?} or null when it cannot be done (no money, done).
export function outcome(kind,key,{money=0,done=false}={}){
  const a=acts[kind]
  if(!a||a.key!==key||done)return null
  if(a.cost&&money<a.cost)return {text:'Sul pole '+a.cost+' eurot.',money:0}
  return {text:a.say,money:a.pay||-(a.cost||0),food:a.food}
}
