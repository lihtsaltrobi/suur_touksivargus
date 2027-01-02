// B2011: somebody who plays a mission by the server's own words only: for the tests (tests/mission-world.mjs), the load
// (dev/mission-load.mjs) and the socket players of dev/mission.mjs. No knowledge of a mission beyond its definition.
import {missionOf} from '../public/missions.js'
import {states,turned} from '../public/mind-rules.js'
import {headingTo} from '../public/facing.js'
import {W,litter,has} from '../public/mission-clean.js' // B2111
import {alongWay,claimOf,toBay,fromBay,lead} from '../public/mission-isle.js' // B2394
import {B as SEA,toSea,ofSea,floats,crest,roundStones} from '../public/mission-sea.js'
import {sheepAt,canSee,washAt,F as FLOCK,W as FLOOD} from '../public/mission-flock.js'
import {Q as MASK} from '../public/mission-mask.js'
import {markOf,stands} from '../public/mission-lights.js'
import {C as CELLAR,doors,doorAt,roomAt,roomOf,place,steps} from '../public/mission-cellar.js'
import {heapNear,beds} from '../public/mission-rist.js'
import {towers,local,at,along,gate,besideLamp,STAIR} from '../public/lighthouse-rules.js'
import {onLine,lineOf} from '../public/mission-firm.js'

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const turn=(l,m)=>l.length?l[(m-1)%l.length]:null
// v: the mission's view, m: my number, me: {x,z}, mates: Map m -> {x,z}. Out: {to?: {x,z}, near?: metres that will do, act?}
// B2012: foes: Map number -> {x,z,st} from the server's word about the opponents (hear); route(a,b): the next corner round a
// house on the way from a to b. ride in the answer: they go by car.
export function hear(foes,o){if(o.all||foes.k!==o.k)foes.clear();foes.k=o.k;for(const [i,st,x,z,a,,,more] of o.c)foes.set(i,{x,z,a,st:states[st],more})}
// The next corner on the way from a to b over the server's own ground (mind-ground.mjs): along the streets when it is far.
export function router(g,refill){
  let plan=null
  return (a,b)=>{
    refill()
    if(gap(a,b)>90){
      if(!plan||gap(plan.b,b)>2||!plan.l.length)plan={b:{...b},l:g.drive(a,b)?.slice(1)||[]}
      while(plan.l.length&&gap(a,{x:plan.l[0][0],z:plan.l[0][1]})<1)plan.l.shift()
      if(plan.l.length)b={x:plan.l[0][0],z:plan.l[0][1]}
    }
    const w=g.way(a,b);return w?{x:w[0][0],z:w[0][1]}:b
  }
}
export const pick={}
const clues={key:'',bad:new Set()}
export function next(v,m,me,mates,now,foes=new Map(),route=(a,b)=>b,of=missionOf){
  const n=play(v,m,me,mates,now,foes,of)
  if(n.to&&!n.raw&&gap(n.to,me)>(n.near||.5)){const c=route(me,n.to);if(c&&gap(c,n.to)>.3)return {...n,to:c,near:.3}}
  return n
}
function play(v,m,me,mates,now,foes,of){
  const mine=v?.who.find(q=>q.m===m)
  if(!v||v.result||!v.s||!mine?.in||mine.down)return {}
  const d=of(v.id).steps[v.step].do[v.part],s=v.s,say=(o,i)=>({run:v.run,step:v.step,part:v.part,...o,...i===undefined?{}:{i}})
  const lies=v.who.find(q=>q.down&&(!q.help||q.help.by===m)&&mates.get(q.m))
  if(lies&&d.kind!=='escape'&&d.kind!=='chase'){const o=mates.get(lies.m);return {to:o,near:1.5,...gap(me,o)<2&&!lies.help&&{act:say({help:lies.m})}}}
  const go=(o,near=.5)=>({to:o,near})
  // B2394: up a lighthouse. A page (real) climbs the stair, turn by turn; the others are simply said to be up there.
  const climb=o=>{
    const w=towers.find(w=>gap(w,o)<6);if(!w||!me.real)return {...go(o,1),y:o.up+5}
    const top=besideLamp(w);if(me.y>=o.up+2.6)return {...go(top,.3),raw:true}
    const [u,v]=local(w,me.x,me.z),r=Math.hypot(u,v);if(r>1.75)return {...go(Math.abs(u)>.5&&v<w.way+2?at(w,Math.sign(u)*(w.way+3),w.way+3):Math.abs(u)>.4?at(w,0,w.way+2.5):at(w,0,1.2),.35),raw:true}
    const q=Math.atan2(u,v)+.5;return {...go(at(w,Math.sin(q)*1.06,Math.cos(q)*1.06),.12),slow:.6,raw:true}
  }
  // B2394: on all fours with the sheep, hay towards what is still to be looked into, and there when nobody looks; the second and the third do the same.
  if(d.kind==='flock'){
    if(pick.flock==='run'){const i=s.got.findIndex(q=>!q),t=d.spots[i];return gap(me,t)<2?{act:say({do:'peek'},i)}:go(t,1)}
    if(s.work[m])return {}
    const c=foes.get(1),ram=foes.get(0);if(!c||!ram)return {}
    const men=[...foes].filter(([i])=>i>1&&i<20).map(([,f])=>f),t=turn(d.spots.map((q,i)=>s.got[i]?null:{...q,i}).filter(Boolean).sort((a,b)=>gap(a,c)-gap(b,c)),m),looked=men.some(f=>canSee(f,me)),hot=(s.sus[m]||0)>.35,own=sheepAt(c,(m*5)%d.n,now),slow=.47
    if(!t)return {}
    if(gap(c,t)<(looked?7:13)&&!hot)return gap(me,t)<2?{act:say({do:'peek'},t.i)}:{...go(t,1),slow}
    if(s.hay>0&&!s.bale&&m===1&&gap(c,t)>6&&gap(me,c)<7){const k=Math.min(1,11/gap(me,t)),h={x:me.x+(t.x-me.x)*k,z:me.z+(t.z-me.z)*k};if(gap(h,t)<gap(ram,t)-4)return {act:say({do:'hay',k:h.z},h.x)}}
    if(!s.going&&gap(me,own)<3.6)return {}
    return {...go(own,1),slow,raw:true}
  }
  // B2394: hears one after another out, lifts the lantern at each, and says who it is when what it heard is a `slips`; the wrong one (pick.mask) blames the first it meets.
  if(d.kind==='mask'){
    const key=v.run+'/'+v.try;if(clues.key!==key){clues.key=key;clues.bad=new Set()}
    for(const q of v.talk||[]){const w=String(q.n).split(':');if(w[0]==='guests'&&w[2]==='slips')clues.bad.add(+w[1])}
    const open=d.guests.map((g,i)=>({...g,i})).filter(g=>!s.out[g.i]),sure=open.find(g=>clues.bad.has(g.i)),t=pick.mask?open[0]:sure||open.filter(g=>!s.seen[g.i]).sort((a,b)=>gap(a,me)-gap(b,me))[0];if(!t)return {}
    if(gap(me,t)>1.9)return go(t,1.5)
    const other=sure&&open.filter(g=>!s.seen[g.i]&&gap(g,me)<=MASK.reach).sort((a,b)=>gap(a,me)-gap(b,me))[0];if(other)return now<s.busy?{}:{act:say({do:s.heard[other.i]?'lift':'talk'},other.i)} // E means whoever was not looked at yet
    const by=open.filter(g=>s.seen[g.i]===s.seen[t.i]).reduce((a,b)=>gap(b,me)<gap(a,me)?b:a);if(by!==t){const l=gap(by,t)||1;return go({x:t.x+(t.x-by.x)/l*1.2,z:t.z+(t.z-by.z)/l*1.2},.35)} // somebody else is nearer: round to the other side of who is meant
    return pick.mask&&s.heard[t.i]||sure?{act:say({do:'blame'},t.i)}:now<s.busy?{}:{act:say({do:s.heard[t.i]?'lift':'talk'},t.i)}
  }
  // The nearest one that stands, straight at it; the others go meanwhile.
  if(d.kind==='sheets'){
    if(pick.sheets)return {}
    const t=turn(s.r.map((r,i)=>r[1]?null:{...foes.get(i),i}).filter(q=>q&&Number.isFinite(q.x)).sort((a,b)=>gap(a,d.gate)-gap(b,d.gate)),m);if(!t)return {}
    return gap(me,t)<2?{act:say({do:'pull'},t.i)}:{...go(t,1),raw:true}
  }
  // B2394: a vehicle from the yard to one's own mark, nose to the sea; then out of it and to the next.
  if(d.kind==='lights'){
    const t=turn(s.lit.map((on,i)=>on?null:{...markOf(d,i),i}).filter(Boolean),m);if(!t)return {}
    const there=d.yard[t.i];if(!me.ride||s.by.includes(m))return gap(me,there)<(me.real?3.8:2)?{ride:d.rides[0],to:t,near:.4,speed:9,raw:true}:go(there,me.real?3.4:1.5)
    return stands(d,t.i,{...me,a:t.a,up:true})?{to:t,near:3,ride:me.ride,speed:0,face:t.a}:{to:t,near:.4,ride:me.ride,speed:9,raw:true}
  }
  // B2394: twigs from the nearest heap, then the cross at a free place of its own.
  if(d.kind==='rist'){
    if(s.set.includes(m))return {}
    const has=s.took.includes(m),t=has?beds[(m-1)%beds.length]:heapNear(me);return gap(me,t)<1.1?{act:say({do:has?'set':'take'})}:go(t,.7)
  }
  // B2394: after him through the cellar, room by room, and every door that one came through is shut behind one: soon he has no ring left.
  if(d.kind==='cellar'){
    if(pick.cellar)return {}
    const i=s.r.findIndex((r,i)=>r[0]<CELLAR.grips&&(s.r.length<2||i===(m-1)%s.r.length||s.r[(m-1)%s.r.length][0]>=CELLAR.grips)),f=foes.get(i),shut=s.shut;if(!f)return {}
    const here=roomOf(d,me),there=roomOf(d,f);if(gap(me,f)<2&&now>s.r[i][2])return {act:say({do:'grab'},i)}
    if(here<0)return {};if(here===there)return {...go(f,1),raw:true}
    const l=steps([there],shut,2),k=doors.reduce((b,q,k)=>{if(!q.includes(here))return b;const v=l[q[0]===here?q[1]:q[0]]+(shut[k]?2:0);return v<b.v?{v,k}:b},{v:1e9,k:-1}).k,p=place(d,...doorAt(k)),n=doors[k][0]===here?doors[k][1]:doors[k][0]
    const back=doors.findIndex((q,j)=>j!==k&&!shut[j]&&q.includes(here)&&gap(me,place(d,...doorAt(j)))<2.1&&gap(me,place(d,...doorAt(j)))>.9);if(back>=0&&m===1&&mates.size<2)return {act:say({do:'door'},back)}
    if(shut[k])return gap(me,p)<2?{act:say({do:'door'},k)}:{...go(p,1.4),raw:true}
    return {...go(gap(me,p)<.5?place(d,...roomAt(n)):p,.3),raw:true}
  }
  if(d.kind==='flood'){
    const l=alongWay(d.line,me)??0,w=d.washes.find(w=>w.m-w.w/2>l&&w.m-w.w/2-l<14);if(w&&l>w.m-w.w/2-6&&pick.flood!=='blind'){const t=washAt(w,now);if(t.on||t.left<2200)return {}}
    const all=lineOf(d.line).l;return l>all-14?go(d.to,1.5):{...go(onLine(d.line,l+9,{}),.5),raw:true}
  }
  // B2394: out in the boat and beside the one that flees.
  if(d.kind==='wake'){
    if(!me.boat){const o=d.boats[m-1];return gap(me,o)<(me.real?7.5:3)?{boat:'rib',to:o,near:.1,raw:true}:{...go(o,me.real?6.5:1.5)}}
    if(pick.wake)return {boat:'rib'}
    const f=foes.get(0);if(!f)return {boat:'rib'};const q={x:f.x+Math.cos(f.a)*4.5*(m%2?1:-1),z:f.z-Math.sin(f.a)*4.5*(m%2?1:-1)},a=toSea(d,me.x,me.z),[u,v]=roundStones(a,toSea(d,q.x,q.z),d.stones,4)
    return {...go(ofSea(d,u,v),2),raw:true,boat:'rib',speed:17,chase:f}
  }
  if(d.kind==='salvage'){ // B2394: into the boat, to the nearest thing that no mate is nearer to, the hook on the crest, home with it (me.boat: they sit in it)
    if(!me.boat){const o=d.boats[m-1];return gap(me,o)<(me.real?7.5:3)?{boat:'rib',to:o,near:.1,raw:true}:{...go(o,me.real?6.5:1.5)}}
    const a=toSea(d,me.x,me.z),sail=(b,near)=>{const [u,v]=roundStones(a,b,d.stones,5);return {...go(ofSea(d,u,v),near),raw:true,boat:'rib',speed:d.tow&&mine.length?7:12}},mine=s.c.map((c,i)=>i).filter(i=>s.c[i][0]===m)
    const loose=s.c.map((c,i)=>({c,i,p:floats(c,i,now)})).filter(q=>!q.c[0]&&!q.c[1]).sort((x,y)=>Math.hypot(x.p[0]-a[0],x.p[1]-a[1])-Math.hypot(y.p[0]-a[0],y.p[1]-a[1]))
    if(mine.length>=(d.tow?1:d.hold)||mine.length&&!loose.length)return sail(toSea(d,d.home.x,d.home.z),3)
    const t=loose[(m-1)%Math.max(1,loose.length)];if(!t)return {boat:'rib'}
    const l=Math.hypot(t.p[0]-a[0],t.p[1]-a[1]);return {...sail(t.p,4),...l<SEA.reach&&crest(t.p[1],now)>(pick.salvage==='late'?2:.6)&&{act:say({do:'hook'},t.i)}}
  }
  if(d.kind==='beam'){
    const shore=gap(me,d.shore)<700,f=now>=s.out&&d.fire?d.fire[s.at]:null
    if(s.by===m){
      const q=foes.get(0);if(!s.ship||!q)return {act:say({do:'aim',k:430},-420),y:d.lamp.up+5}
      const [u,v]=toBay(d,q.x,q.z),l=pick.beam?{u:-500,v:700}:lead(d,{u,v,h:-q.a,w:0},f,s.ease);return {act:say({do:'aim',k:Math.round(l.v)},Math.round(l.u)),y:d.lamp.up+5}
    }
    if(shore){if(!s.by&&!s.two)return {act:say({do:'up'})};const o=d.fire&&fromBay(d,...d.fire[s.at]);return o?{...go(o,1.2),...f&&gap(me,o)<2.5&&{act:say({do:'douse'})}}:{}}
    if(!s.by&&m===1||s.by===0&&!mates.size)return {...climb(d.lamp),...gap(me,d.lamp)<2&&(me.real?me.y>=d.lamp.up:true)&&{act:say({do:'take'})}}
    return m===2&&s.by&&s.two&&d.fire?gap(me,d.foot)<20||gap(me,d.lamp)<20?{act:say({do:'down'})}:go(d.foot,3):{}
  }
  if(d.kind==='reach')return {...go(d.at,d.r*.5),...d.ride&&{ride:d.ride}}
  // B2014: mission-tricks.js.
  if(d.kind==='swap'){
    if(s.by[m])return {}
    if(!s.held.includes(m))return {...go(d.from,1.5),...gap(me,d.from)<3&&{act:say({do:'take'})}}
    const t=turn(d.want.slice(0,s.done.length).map((no,i)=>s.done[i]||Object.values(s.by).some(b=>d.items[b.i].no===no)?null:{...d.items.find(o=>o.no===no),i:d.items.findIndex(o=>o.no===no)}).filter(Boolean),m)
    return t?{...go(t,1.2),...gap(me,t)<2.2&&{act:say({do:'swap'},t.i)}}:{}
  }
  if(d.kind==='blink'){
    const t=turn(s.on.map((on,i)=>on?{...d.spots[i],i}:null).filter(Boolean).sort((a,b)=>gap(a,me)-gap(b,me)),m)
    return t?{...go(t,1.2),...gap(me,t)<2&&{act:say({do:'hush'},t.i)}}:{}
  }
  if(d.kind==='stray'){if(s.by)return s.by===m?go(d.to,1):{};const f=foes.get(90);return f?{...go(f,1),...gap(me,f)<2.3&&s.mode!=='go'&&{act:say({do:'grab'})}}:{}}
  if(d.kind==='haul')return m>1?{}:{...go(d.to,1),ride:d.ride,speed:Math.max(4,Math.min(14,gap(me,d.to)*.45))}
  if(d.kind==='answer')return s.wait||!d.asks[s.n]||s.votes[m]!==undefined?{}:{act:say({do:'say',k:s.n},d.asks[s.n].options.findIndex(o=>o.ok))}
  if(d.kind==='hide'){
    const l=[...foes].filter(([i])=>i<90).map(([i,f])=>({...f,i})),sees=(f,o,r)=>gap(f,o)<3||f.st==='chase'&&gap(f,o)<22||gap(f,o)<r&&Math.abs(turned(headingTo(f,o)-(f.a||0)))<1.05&&s.chat[f.i]<now
    if(s.by===m){
      const bad=l.some(f=>sees(f,me,16)),spot=[...d.spots].filter(o=>gap(o,d.to)<gap(me,d.to)+4).sort((a,b)=>gap(a,me)-gap(b,me))[0]||d.to
      if(bad&&gap(spot,me)<34)return {...go(spot,.6),slow:.66,...gap(spot,me)<1.5&&{act:say({do:'lay'})}}
      const on=gap(d.to,me)>85?[...d.spots].filter(o=>gap(o,me)<70).sort((a,b)=>gap(a,d.to)-gap(b,d.to))[0]:null
      return {...go(on||d.to,1),slow:.66}
    }
    const talk=l.filter(f=>s.shy[f.i]<=now&&f.st!=='chase').sort((a,b)=>gap(a,me)-gap(b,me))[0]
    if(s.by)return talk&&gap(talk,s)<40?{...go(talk,1.8),...gap(talk,me)<2.8&&{act:say({do:'chat'},talk.i)}}:{}
    const o={x:s.x,z:s.z};if(gap(o,me)>2)return go(o,1.4)
    if(s.bored===2)return {act:say({do:'calm'})}
    if(!l.some(f=>sees(f,o,17)))return {act:say({do:'take'})}
    return talk&&gap(talk,me)<2.8?{act:say({do:'chat'},talk.i)}:{}
  }
  if(d.kind==='choose'){ // pick: what a player of a test wants (B2109)
    const l=d.options.map((o,i)=>i).filter(i=>!s.no?.includes(i)),want=pick[d.id]!==undefined?d.options.findIndex(o=>o.id===pick[d.id]):-1
    return s.votes[m]===undefined&&(!s.lead||s.lead===m)?{act:say({do:'choose'},l.includes(want)?want:l[m%l.length])}:{}
  }
  if(d.kind==='ambush'){
    const f=foes.get(0);if(s.open&&f)return gap(f,me)<9?{act:say({do:'jump'})}:go(f,6)
    return go(turn(d.hides,m),.6)
  }
  if(d.kind==='guard'){ // the one nearest to what stands there
    const l=[...foes].filter(([i])=>s.g[i]).map(([i,f])=>({...f,i})).sort((a,b)=>gap(a,me)-gap(b,me)),f=l[(m-1)%Math.max(1,l.length)]
    return f?{...go(f,1.6),...gap(f,me)<3&&{act:say({do:'shoo'},f.i)}}:{}
  }
  if(d.kind==='gust'){
    if(s.items.some(t=>t[2]===m)){const soon=now>s.at-W.warn;return soon&&!s.on&&!s.held.includes(m)?{act:say({do:'hold'})}:{...go(d.to,1),slow:s.on?.3:W.load}}
    const l=s.items.map(([x,z,by,home],i)=>by||home?null:{x,z,i}).filter(Boolean).sort((a,b)=>gap(a,me)-gap(b,me)),t=l[(m-1)%Math.max(1,l.length)]
    return t?{...go(t,.8),...gap(me,t)<1.8&&{act:say({do:'take'},t.i)}}:{}
  }
  if(d.kind==='sweep'){
    const n=s.load[m]||0,l=litter(d),t=n>=s.hold?null:l.slice(0,s.n).filter((o,i)=>!has(s.got,i)).sort((a,b)=>gap(a,me)-gap(b,me))[(m-1)*2]||null
    return t?go(t,.7):n?go([...d.to].sort((a,b)=>gap(a,me)-gap(b,me))[0],1):{}
  }
  // B2394: the first one drives, down the road; each says what is true (pick.doubt: the other way round).
  if(d.kind==='doubt'){
    const say_=s.open&&s.votes[m]===undefined?{act:say({do:'say',k:s.k},claimOf(d,s).ok===!(pick.doubt||d.id&&pick[d.id]==='usun')?0:1)}:{}
    if(m>1){const o=mates.get(1);return o&&gap(o,me)>9?{...go(o,7),ride:d.ride,speed:Math.min(28,gap(o,me)),raw:true,...say_}:say_} // the others drive behind
    const all=lineOf(d.way).l;let l=0,seen=false;for(let k=0;k<30;k++){const q=alongWay(d.way,me,l);if(q===null){if(seen||l>all)break;l+=700}else{const on=Math.abs(q-l)<1;seen=true;l=q;if(on)break}}if(!seen)l=0
    return {...go(l>all-25?d.to:onLine(d.way,Math.min(all,l+(me.real?48:18)),{}),1),ride:d.ride,speed:Math.max(4,Math.min(19,gap(me,d.to)*.4)),...say_}
  }
  if(d.kind==='tail'){const f=foes.get(0);return m>1||!f?{}:{...go(f,9),ride:d.ride,speed:gap(f,me)>26?17:12}}
  if(d.kind==='carry'){
    if(s.items.some(t=>t[2]===m)){const w=me.real&&!d.to.up&&towers.find(w=>gap(w,me)<w.way-.2);if(w)return {...go(at(w,0,w.way+2.5),.3),raw:true}}
    if(s.items.some(t=>t[2]===m))return d.to.up?{...climb(d.to),...d.load&&!me.real&&{slow:d.load}}:{...go(d.to,1),...(d.gentle||d.load)&&{slow:d.gentle?.42:d.load}}
    const t=turn(s.items.map(([x,z,by,home],i)=>by||home?null:{x,z,i}).filter(Boolean),m)
    const w=me.real&&t&&towers.find(w=>gap(w,t)<w.way) // B2394: in a tower: through its door
    if(w&&gap(me,t)>2.3){const [u,v]=local(w,me.x,me.z);return {...go(Math.abs(u)>.35&&v>w.way-.5?at(w,0,w.way+2.5):t,.3),raw:true}}
    return t?{...go(t),...gap(me,t)<2.5&&{act:say({do:'take'},t.i)}}:{}
  }
  if(d.kind==='use'){
    const own=s.spots.findIndex(t=>t[0]===m)
    if(own>=0)return go(d.spots[own])
    const t=turn(s.spots.map(([by,,done],i)=>by||done?null:{...d.spots[i],i}).filter(Boolean),m)
    return t?{...go(t),...gap(me,t)<2&&{act:say({do:'use'},t.i)}}:{}
  }
  if(d.kind==='hold'){const o=turn(s.ms.map((ms,i)=>ms<s.full&&d.spots[i]).filter(Boolean),m)||me;return {...go(o,1),...d.ride&&{ride:d.ride,speed:Math.max(1.2,Math.min(15,gap(o,me)*.5))}}}
  if(d.kind==='wave'){
    const i=turn(s.hp.map((h,i)=>h>0?i:-1).filter(i=>i>=0),m)
    return i==null?{}:{...go(d.at,20),...gap(me,d.at)<40&&{act:say({do:'hit',k:'shot'},i)}}
  }
  if(d.kind==='fight'){ // at the nearest one, a shot from where they stand or the fists
    const l=[...foes].filter(([i])=>i<100&&s.hp[i]>0).map(([i,f])=>({...f,i})).sort((a,b)=>gap(a,me)-gap(b,me)),f=l[m%2&&l[1]&&gap(l[1],me)<20?1:0]
    if(!f)return go(d.at,10)
    return {...go(f,m%2?14:1.6),...gap(f,me)<(m%2?25:3)&&{act:say({do:'hit',k:m%2?'shot':'blow'},f.i)}}
  }
  if(d.kind==='sneak'){ // to the place, wide of who looks this way; from one who chases until they give up
    let x=0,z=0
    const l=gap(d.to,me)||1;x=(d.to.x-me.x)/l;z=(d.to.z-me.z)/l
    const f=[...foes].filter(([i])=>i<100).map(q=>q[1]).sort((a,b)=>gap(a,me)-gap(b,me))[0],k=f?gap(f,me)||1:99
    if(f&&(f.st==='chase'||f.st==='swing')&&k<30)return go({x:me.x+(me.x-f.x)/k*12,z:me.z+(me.z-f.z)/k*12})
    if(k<20&&l>d.to.r){x+=(me.x-f.x)/k*1.1;z+=(me.z-f.z)/k*1.1;const u=Math.hypot(x,z)||1;return go({x:me.x+x/u*4+z/u*1.5,z:me.z+z/u*4-x/u*1.5})}
    return go(d.to,1)
  }
  if(d.kind==='chase')return {...go(d.to||{x:me.x+40,z:me.z}),ride:d.ride||true,...s.left>0&&[...foes].some(([i,f])=>i<90&&gap(f,me)<30)&&!s.boxes?.length&&{act:say({do:'drop'})}}
  if(d.kind==='roll'){
    const b=s.balls.find(b=>b.by===m),l=s.balls.find(b=>!b.by)
    if(!b)return l?{...go(l,1.4),...gap(l,me)<2.4&&{act:say({do:'take'})}}:s.balls.length+s.up<s.of?{...go(d.pile,1.8),...gap(d.pile,me)<2.8&&{act:say({do:'take'})}}:{}
    if(b.l>=s.need)return {...go(d.to,1.6),slow:.72,...gap(d.to,me)<2.4&&{act:say({do:'lift'})}}
    const t=headingTo(d.patch,me)+.9,r=d.patch.r*.62;return {to:{x:d.patch.x-Math.sin(t)*r,z:d.patch.z-Math.cos(t)*r},near:.5,slow:.72}
  }
  if(d.kind==='watch'){
    if(s.look)return {}
    if(s.blink)return {...go(d.at,2),...gap(me,d.at)<2.5&&{act:say({do:'hush'})}}
    const g=[...foes].filter(([i])=>s.g[i]===1||s.g[i]===2).map(([i,f])=>({...f,i})).sort((a,b)=>gap(a,d.at)-gap(b,d.at))[0]
    return g&&gap(g,d.at)<9?{...go(g,1.4),...gap(g,me)<2.8&&{act:say({do:'shoo'},g.i)}}:go(d.at,3)
  }
  // Aboard a tram (cabin: the place along the aisle): holds on when it rings, shoves, helps off at a stop.
  if(d.kind==='aisle'){
    if(!me.stand)return {}
    const z=me.stand.z,l=[...foes].filter(([i])=>i<90&&!s.gone[i]).map(([i,f])=>({i,...f,by:Math.abs(f.z-z)})).sort((a,b)=>b.z-a.z),f=l[0]
    if(s.bell)return {act:say({do:'hold'})}
    if(!f)return {cabin:d.back-3}
    return {cabin:Math.min(d.back-1.5,Math.max(f.z+1.1,s.open?-1.8:9)),...f.by<1.75&&{act:say({do:s.open&&(s.weak[f.i]>now||f.st==='work')?'off':'push'},f.i)}}
  }
  if(d.kind==='polite'){
    if(!s.by)return {...go(s,1.4),...gap(s,me)<2.2&&{act:say({do:'take'})}}
    const i=d.tricks.findIndex((o,i)=>gap(o,me)<(s.by===m?2.5:30)&&s.on[i]<=now&&s.again[i]<=now&&[...foes].some(([k,f])=>k<90&&gap(f,o)<32&&gap(f,o)>4))
    if(s.by===m){ // from one thing to the next, the way they lie
      const on=[...d.tricks.filter(o=>gap(o,d.to)<gap(me,d.to)-2),d.to].sort((a,b)=>gap(a,me)-gap(b,me))[0]
      return {...go(on,on===d.to?1:.8),slow:.82,...i>=0&&{act:say({do:'trick'},i)}}
    }
    return i>=0?{...go(d.tricks[i],1.2),...gap(me,d.tricks[i])<2.4&&{act:say({do:'trick'},i)}}:go(s,5)
  }
  if(d.kind==='escape'){
    const f=s.foes.map(([x,z])=>({x,z})).sort((a,b)=>gap(a,me)-gap(b,me))[0],l=gap(f,me)||1
    return go({x:me.x+(me.x-f.x)/l*20,z:me.z+(me.z-f.z)/l*20})
  }
  return {}
}
