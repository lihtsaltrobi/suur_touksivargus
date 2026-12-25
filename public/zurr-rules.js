// B1781 (Andres): „Udune foto“, a comic story in seven parts in Rapla county. Ülo is sure that there is an alien in the neighbour's
// silo; his sister Hilve believes nothing and helps; Zurr is polite and hungry. zurr-place.js: where, zurr-lines.js: the words,
// zurr.js, zurr-ride.js and zurr-silo.js play it, zurr-art.js draws it. Saved per identity (progress-rules.js): the part one is at
// and what was chosen, never what happened inside a part, so a reload or a mishap starts that part again and no other (the three
// things of part 6 are kept one by one). Pure. Distances in metres, times in seconds.
import * as P from './zurr-place.js'
import {talks} from './zurr-lines.js'
export const store='zurr',title='Udune foto'
export const parts=[
  {id:'photo',name:'Udune foto',steps:'Räägi Üloga bussipeatuses'},
  {id:'ring',name:'Ring viljas',steps:'Leia viljast ring'},
  {id:'silo',name:'Silo',steps:'Vaata, kes silos on'},
  {id:'hide',name:'Vaikne mees',steps:'Vii Zurr märkamatult Raplasse'},
  {id:'grey',name:'Vorm kaksteist B',steps:'Põgene hallide härrade eest'},
  {id:'bits',name:'Kolm asja',steps:'Too laevale kolm asja'},
  {id:'leave',name:'Aur',steps:'Hoia laeva, kuni tuleb auru'}
]
export const things=['cooler','dish','stove'],choices=['goes','stays']
const whole=(v,most)=>Number.isInteger(v)&&v>=0&&v<=most?v:0
export const fresh=()=>({part:0,have:[],belief:0,alias:0,choice:'',runs:0,hat:false})
export function revive(o){
  const s=fresh();if(!o||typeof o!=='object')return s
  s.part=whole(o.part,parts.length);s.belief=whole(o.belief,2);s.alias=whole(o.alias,2);s.runs=whole(o.runs,9999)
  s.have=s.part===5&&Array.isArray(o.have)?things.filter(k=>o.have.includes(k)):[]
  s.choice=choices.includes(o.choice)?o.choice:'';s.hat=o.hat===true&&s.runs>0
  if(s.part===parts.length&&!s.choice)s.part=parts.length-1
  return s
}
export const current=s=>parts[s.part]?.id||''
export const over=s=>s.part>=parts.length
// A part done: the next one, only from the part one is at, and never past what it asks for.
export function finish(s,id){
  if(current(s)!==id||id==='bits'&&s.have.length<things.length||id==='leave'&&!s.choice)return false
  s.part++;if(id!=='bits')s.have=[]
  if(over(s)){s.runs++;s.hat=true}
  return true
}
export function fit(s,k){if(current(s)!=='bits'||!things.includes(k)||s.have.includes(k))return false;s.have.push(k);return true}
export function choose(s,c){if(current(s)!=='leave'||!choices.includes(c))return false;s.choice=c;return true}
export function again(s){if(!over(s))return false;s.part=0;s.have=[];s.choice='';return true}
// Who is out by the stop, in the world of this player.
export const uloHome=s=>s.choice!=='goes'
// The next node of a talk; 'aino?' looks whether the player says what was agreed with Hilve.
export const follow=(next,s,told)=>next==='aino?'?(told===s.alias?'ainoA'+s.alias:'ainoNo'):next
export const node=id=>talks[id]||null

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// ---- 1. The nearer to where the picture was taken, the more blurred the world: 0 sharp .. 1 as blurred as the picture.
export const found=4.5
export const blur=d=>Math.max(0,Math.min(1,1-(d-found)/75))
// What Ülo says: by how near one is, or that it got worse since he last looked.
export const blurWord=(d,was)=>was!==undefined&&d>was+6?'worse':d<16?'near':d<42?'mid':'far'
// ---- 2. Where Hilve sends one: the way that is further off.
export function way(q,to=P.ring){
  const dx=to.x-q.x,dz=to.z-q.z;if(Math.hypot(dx,dz)<P.ring.r+1.5)return 'in'
  return Math.abs(dx)>Math.abs(dz)?dx>0?'e':'w':dz>0?'s':'n'
}
export const inGrain=q=>Math.abs(q.x-P.grain.x)<P.grain.w/2&&Math.abs(q.z-P.grain.z)<P.grain.d/2
export const lap=()=>({at:null,turned:0})
// Walking along the ring: turned grows by the angle gone round, either way; one step back takes as much away.
export function stepLap(l,q){
  const d=gap(q,P.ring),a=Math.atan2(q.x-P.ring.x,q.z-P.ring.z)
  if(d<P.ring.r-3.6||d>P.ring.r+3.6){l.at=null;return Math.min(1,Math.abs(l.turned)/(2*Math.PI))}
  if(l.at!==null){const by=Math.atan2(Math.sin(a-l.at),Math.cos(a-l.at));if(Math.abs(by)<1)l.turned+=by}
  l.at=a;return Math.min(1,Math.abs(l.turned)/(2*Math.PI))
}
// ---- 3. The silo by torch light. pose: {x,z,a,pitch: up +}, a point {x,y,z}: how squarely the light falls on it, 0..1.
// The labels are read in this order, whichever jar one lights first.
export const jars=[{x:-2.6,z:1.2,y:.5,label:'Kurgid 2023'},{x:2.7,z:-.4,y:1.35,label:'Kurgid 2024'},{x:-1.2,z:-2.8,y:.95,label:'Kurgid. Mitte puutuda'},{x:2.1,z:2.1,y:.3,label:'Kurgid (viimased)'},{x:.9,z:-2.9,y:1.9,label:'Vabandust'}]
export const nooks=[{x:-2.1,z:-1.6},{x:2.2,z:-1.7},{x:-2.3,z:1.9}],eyeHeight=1.62,zurrEyes=1.02
export const beam={inner:.17,outer:.42,look:.55,shy:.7}
export function aimed(pose,o){
  const dx=o.x-pose.x,dy=(o.y??zurrEyes)-eyeHeight,dz=o.z-pose.z,l=Math.hypot(dx,dy,dz)||1,c=Math.cos(pose.pitch)
  return Math.acos(Math.max(-1,Math.min(1,(-Math.sin(pose.a)*c*dx+Math.sin(pose.pitch)*dy-Math.cos(pose.a)*c*dz)/l)))
}
export const lightOn=(pose,o)=>{const a=aimed(pose,o);return a<beam.inner?1:a>beam.outer?0:1-(a-beam.inner)/(beam.outer-beam.inner)}
export const hunt=()=>({seen:[],time:{},nook:0,hurt:0,out:false})
// One look round: 'jar' a new one was read, 'out' the last of them (Zurr shows himself), 'shy' he was lit in the eyes and moves.
export function look(h,pose,dt){
  if(!h.out){
    for(const [i,j] of jars.entries())if(!h.seen.includes(i)){
      h.time[i]=aimed(pose,j)<beam.inner*1.15?(h.time[i]||0)+dt:0
      if(h.time[i]>beam.look){h.seen.push(i);if(h.seen.length===jars.length){h.out=true;h.nook=nooks.reduce((b,n,k)=>gap(n,pose)>gap(nooks[b],pose)?k:b,0);return 'out'}return 'jar'}
    }
    return ''
  }
  h.hurt=aimed(pose,nooks[h.nook])<beam.inner?h.hurt+dt:Math.max(0,h.hurt-dt)
  if(h.hurt>beam.shy){h.hurt=0;h.nook=(h.nook+1)%nooks.length;return 'shy'}
  return ''
}
export const mayTalk=(h,pose)=>h.out&&gap(pose,nooks[h.nook])<3.4&&aimed(pose,nooks[h.nook])>beam.inner

// ---- 4. Unseen through the town: 0..100, all eyes at 100.
export const eyes={limit:14,over:1.5,calm:2.2,bang:16,near:5,lie:35}
// o: {v: m/s, town, near: people within a few metres of a car that crawls, bang}
export function noticed(n,dt,o){
  let k=n;if(o.bang)k+=eyes.bang
  const v=Math.abs(o.v)
  if(o.town&&v>eyes.limit)k+=(v-eyes.limit)*eyes.over*dt
  else if(o.town&&v<2&&o.near)k+=Math.min(2,o.near)*eyes.near*dt
  else k-=eyes.calm*dt
  return Math.max(0,Math.min(100,k))
}
// Where one begins again: in the bushes before the town when one had come that far (or, fleeing, had left it), else where the part starts.
export function retryAt(part,q){
  const start=part==='grey'?P.kerb:P.yard
  return part==='hide'&&gap(q,P.bush)+200<gap(q,start)||part==='grey'&&q.z<P.bush.z+60?P.bush:start
}
// ---- 5. The grey car follows the player's own track. c: {s: metres along it, v, hold: seconds it stands, close, talks}
export const grey={step:4,wait:9,usual:15,most:24,far:170,near:45,gap:8.5,close:2.2,hold:18,brief:8,talks:3}
export const chase=()=>({s:0,v:0,hold:grey.wait,close:0,talks:0})
// left: metres of the track between it and the player, v: the player's speed. 'caught' when it stands behind a player who has stopped.
export function follows(c,dt,left,v){
  if(c.hold>0){c.hold-=dt;c.v=0;return ''}
  const mine=Math.abs(v),want=left<grey.gap?0:left>grey.far?grey.most:left<grey.near?Math.min(grey.usual,mine+1.2+(left-grey.gap)*.12):grey.usual
  c.v+=Math.max(-9*dt,Math.min(5*dt,want-c.v));c.s+=Math.min(c.v*dt,Math.max(0,left-grey.gap+1))
  c.close=left<grey.gap+4&&mine<4?c.close+dt:Math.max(0,c.close-dt)
  if(c.close>grey.close){c.close=0;c.talks++;return c.talks>=grey.talks?'over':'caught'}
  return ''
}
// ---- 6. Carrying one end of a heavy thing: a run (runs: whether one does) shakes it out of Zurr's hands.
export const carry={time:1.1}
export function carried(c,dt,runs){c.shake=runs?(c.shake||0)+dt:Math.max(0,(c.shake||0)-dt*2);if(c.shake<carry.time)return false;c.shake=0;return true}
// ---- 7. The ship until the steam rises. d: {heat 0..100, fuel, stuck: forms on the ship, men: [{x,z,does,n}], t}
export const stand={need:100,rate:1.25,cool:1.2,fuel:26,full:34,forms:3,loss:12,reach:2.4,at:3.1,from:46,pace:1.75,quick:.012,rest:2.5}
export const siege=()=>({heat:0,fuel:14,stuck:0,t:0,n:0,men:[{a:2.5,wait:3},{a:-1.9,wait:14}].map(m=>({...m,...spot(m.a),does:'wait'}))})
function spot(a){return {x:P.ship.x+Math.sin(a)*stand.from,z:P.ship.z+Math.cos(a)*stand.from}}
export const feed=d=>{if(d.fuel>stand.full-6)return false;d.fuel=Math.min(stand.full,d.fuel+stand.fuel);return true}
// One man sent back to his car for what is missing.
export function turn(d,i){const m=d.men[i];if(m?.does!=='come')return false;m.does='back';m.a+=1.1+.7*i;Object.assign(m,{to:spot(m.a)});d.n++;return true}
// down(i): he lies on the ground. Returns 'form' (one was stuck on), 'over' (the third), 'steam' (done) or ''.
export function defend(d,dt,down=()=>false){
  d.t+=dt;d.fuel=Math.max(0,d.fuel-dt);d.heat=Math.max(0,Math.min(stand.need,d.heat+(d.fuel>0?stand.rate:-stand.cool)*dt))
  let out=''
  for(const [i,m] of d.men.entries()){
    if(down(i))continue
    if(m.does==='wait'){if((m.wait-=dt)<=0)m.does='come';continue}
    const to=m.does==='come'?P.ship:m.to,dx=to.x-m.x,dz=to.z-m.z,l=Math.hypot(dx,dz),v=(stand.pace+stand.quick*d.t)*(m.does==='back'?1.9:1)
    const stop=m.does==='come'?stand.at:.3
    if(l>stop){const k=Math.min(l-stop,v*dt)/l;m.x+=dx*k;m.z+=dz*k;if(l-v*dt>stop)continue}
    if(m.does==='back'){m.does='wait';m.wait=stand.rest;continue}
    d.stuck++;d.heat=Math.max(0,d.heat-stand.loss);m.does='back';m.a+=1.4;m.to=spot(m.a);out=d.stuck>=stand.forms?'over':'form'
    if(out==='over')return out
  }
  return d.heat>=stand.need?'steam':out
}
// ---- Afterwards: some nights the ship passes over, wherever this player is. day: the city's days since its first, minutes: its clock.
export const passes=(s,day)=>s.runs>0&&((day*7+3)%5+5)%5<2
export const flight={from:1380,long:26} // 23:00, city minutes (each some two seconds)
// How far along its way the ship is, 0..1, or -1.
export const flown=(s,day,minutes)=>{const k=(minutes-flight.from)/flight.long;return k>=0&&k<=1&&passes(s,day)?k:-1}

// ---- What the corner of the screen says.
export const far=d=>d<950?Math.round(d/10)*10+' m':(d/1000).toFixed(1).replace('.',',')+' km'
