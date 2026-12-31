// B2206: pushing sleeping cows over, those of the herds (herds.js) and those of Lapitalu (farm-animals.js). server/cows.mjs says whether
// she wakes, stands or goes over, so that all see the same; here she is drawn (cow-model.js, cow-pose.js), the people push, the farmer
// comes with his dog. The rules and words are in cow-tip-rules.js. A figure with joints stands only where one is needed: the cow one
// stands by, Lapitalu's sleepers near by and those of an act; all others stay in the herd's own draws.
import {T} from './art.js'
import {wildlife} from './wildlife-model.js'
import {cow as figure,shape} from './cow-model.js'
import * as P from './cow-pose.js'
import * as R from './cow-tip-rules.js'
import {herds,herdNight} from './herds.js'
import {animal,sleep,flee,kinds} from './herd-rules.js'
import {sizeOf} from './herds-art.js'
import {cowsOut,tagOf,farmClock} from './farm-animals.js'
import {sleep as farmSleep,paddock} from './farm-animals-rules.js'
import {world,middle} from './farm-rules.js'
import {headingOf} from './facing.js'
import {toward,linearRate} from './frame-rules.js'
import {animal as beast} from './animals.js'
import {person,live,say,drop} from './vargamae-people.js'
import {offended,snore,thump,moo} from './horse-sound.js'
import * as sound from './sound.js'
import {waterbed} from './sea.js'
import {approach} from './petting.js'
import {extend,view,askBook} from './nature-book.js'
import {list,row,heading} from './phone-ui.js'
import {toast} from './hud.js'
import {G,onFrame,onPrompt,onSetup,ask,testApi,p,w,net,town,outside,floor,down,everybody,playerOf,seldom} from './game.js'

const field=0xffd23f,near=14,talu=45,shown=120,most=7
const acts=new Map(),figures=new Map(),late=300 // ms a chase is shown behind its points
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),turning=linearRate(7)
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.carry&&!p.swimming&&!down()&&!G.passenger
const mine=o=>!!o.by?.includes(net.id)

// ---- The cows: {id, h,i,q (one of a herd) or o (one of Lapitalu's), tag, size}; where() fills in how she is by the rules.
const known=new Map(),out={}
function herdCow(h,i){
  const id=h.id+'/'+i;let c=known.get(id)
  if(!c||c.q!==h.left[i])known.set(id,c={id,h,i,q:h.left[i],tag:field,size:sizeOf(h,i),x:0,y:0,z:0,a:0,does:'',deep:0})
  return c
}
function farmCow(o){
  const {i,j,at}=o.userData.cow,id='talu/'+i+'/'+j+'/'+at;let c=known.get(id)
  if(!c||c.o!==o)known.set(id,c={id,o,i,j,tag:tagOf(i),size:1,x:0,y:0,z:0,a:0,does:'',deep:0})
  return c
}
function where(c){
  if(c.o){
    const q=c.o.position,s=c.o.userData;c.x=middle.x+q.x;c.z=middle.z+q.z;c.y=floor(c.x,c.z);c.a=c.o.rotation.y+Math.PI;c.does=s.cow.rests?'stand':'walk'
    c.deep=c.does==='stand'&&!(net.now()<(s.cow.woken||0))?farmSleep(c.i,c.j,farmClock()):0
  }else{
    animal(c.h,c.i,net.now()/1000,herdNight,out);const q=c.q
    c.x=out.x+q.x;c.z=out.z+q.z;c.a=q.a??out.a;c.y=q.y;c.does=q.on?'off':out.does;c.deep=q.deep
  }
  return c
}
// All cows within r of a player's place.
function* about(r){
  for(const h of herds())if(h.kind==='lehm'&&Math.hypot(h.x-p.x,h.z-p.z)<h.r+r+14)for(let i=0;i<h.n;i++)yield herdCow(h,i)
  if(Math.hypot(middle.x-p.x,middle.z-p.z)<r+40)for(const o of cowsOut())yield farmCow(o)
}
function find(id){
  const m=/^talu\/(\d)\/(\d)\/(\d+)$/.exec(id)
  if(m){for(const o of cowsOut()){const c=o.userData.cow;if(c.i===+m[1]&&c.j===+m[2]&&c.at===+m[3])return farmCow(o)}return null}
  const k=id.lastIndexOf('/'),name=id.slice(0,k),i=+id.slice(k+1)
  for(const h of herds())if(h.id===name)return h.kind==='lehm'&&i<h.n?herdCow(h,i):null
  return null
}
const round=v=>Math.round(v*100)/100
const claim=c=>({id:c.id,x:round(c.x),z:round(c.z),a:round(c.a),...c.h?{h:[c.h.x,c.h.z]}:{}})

// ---- What the server says.
const wokenOf=(c,t)=>{if(c?.q)c.q.woken=t;else if(c)c.o.userData.cow.woken=t}
function take(o,fresh){
  if(o.k==='none'){acts.delete(o.id);return}
  const was=acts.get(o.id);if(was&&was.at===o.at&&was.k===o.k){Object.assign(was,o);if(o.end)was.trail?.push(o.end);return}
  o.trail=o.go?[o.go]:[];o.fresh=fresh;acts.set(o.id,o)
  if(!fresh)return
  const c=find(o.id),d=Math.hypot(o.x-p.x,o.z-p.z)
  if(c)o.grass=where(c).does==='graze'?1:0,o.deep=c.deep
  if(o.k==='wake'&&d<60)moo(d+6)
  if(!mine(o))return
  const n=Math.floor(o.at/1000)
  if(o.k==='wake')toast(R.pick(R.words.woke,n))
  else if(o.k==='nudge')toast(R.pick(o.how==='held'?R.words.held:R.words.awake,n))
  else if(o.k==='over')o.tell=o.own?R.words.own:o.by.length>1?R.words.both:R.pick(R.words.over,n)
}
onSetup(()=>{net.onCow=m=>{
  if(m.view)for(const o of m.view)take(o,false)
  if(m.act)take(m.act,true)
  if(m.go){const o=acts.get(m.go.id);if(o?.trail){o.trail.push(m.go.go);if(o.trail.length>24)o.trail.shift()}}
  if(m.error)toast(R.words[m.error]||R.words.busy)
}})

// ---- One act at t seconds: where she stands, how she holds herself. False when it is over (and she goes back to her own ways).
const spot={}
function who(o){const id=o.whom||o.by?.[0];return id===net.id?p:playerOf(id)}
const lookAt=(x,z,a,q)=>q?turn(a,headingOf(q.x-x,q.z-z)):0
function chase(o,now){
  const l=o.trail,t=now-late;let k=0;while(k<l.length&&l[k][3]<=t)k++
  const b=l[k],a=l[k-1]||[o.up[0],o.up[1],o.a,o.at+R.offAt(o)*1000]
  if(!b){spot.x=a[0];spot.z=a[1];spot.a=a[2]}
  else{const u=Math.max(0,Math.min(1,(t-a[3])/Math.max(1,b[3]-a[3])));spot.x=a[0]+(b[0]-a[0])*u;spot.z=a[1]+(b[1]-a[1])*u;spot.a=a[2]+turn(a[2],b[2])*u}
}
function play(o,f,now,dt){
  const t=(now-o.at)/1000,q=f.pose,man=who(o);R.at(o,t,spot);const chasing=o.k==='over'&&o.then==='chase'&&t>=R.offAt(o)
  if(chasing)chase(o,now)
  const look=lookAt(spot.x,spot.z,spot.a,man);let lies=0
  if(chasing){
    const done=o.end?(now-late-o.end[3])/1000:-1
    if(done>(o.butt?2:.6)||t>R.length(o)+4)return false
    if(o.butt&&done>=0)P.nudge(q,.62+done,look)
    else gait(f,spot.x,spot.z,dt,now,{wide:.3,look:null})
    if(o.butt&&done>.5&&!o.hit){o.hit=true;if(o.whom===net.id&&o.fresh&&Math.hypot(p.x-spot.x,p.z-spot.z)<3.4){shove(spot,1.7);toast(R.words.butt);moo(1)}}
  }else if(o.k==='push'){if(t>R.length(o))return false;P.rock(q,t,o.s,o.deep||.5)}
  else if(o.k==='wake'){if(t>R.parts.wake)return false;P.wake(q,t,look,{depth:o.deep||.5})}
  else if(o.k==='nudge'){
    if(t>R.parts.nudge)return false;P.nudge(q,t,look,o.grass)
    if(t>1.02&&!o.hit){o.hit=true;if(o.fresh){const d=Math.hypot(p.x-o.x,p.z-o.z);if(d<50)moo(d);if(mine(o)&&d<3.6&&free())shove(spot,1.25)}}
  }else{
    if(t>R.length(o))return false
    if(t<R.offAt(o)){P.over(q,o,t,look);lies=R.ease(t,1.4,R.parts.thud)*(1-R.ease(t,R.upAt(o)+.3,R.upAt(o)+3.2));fall(o,t)}
    else gait(f,spot.x,spot.z,dt,now,{})
  }
  const y=slope(o,spot);f.o.rotation.set(o.lean[0]*lies,spot.a,o.lean[1]*lies,'YXZ')
  f.o.position.set(spot.x,y,spot.z);return true
}
function gait(f,x,z,dt,now,how){
  const d=f.lx===undefined?0:Math.hypot(x-f.lx,z-f.lz);f.lx=x;f.lz=z;f.way+=d;const v=dt>0?d/dt:0;f.v+=(v-f.v)*toward(turning,dt)
  P.feet(f.pose,{...how,t:now/1000%1e4,way:f.way,v:f.v<.12?0:f.v})
}
// She lies as the ground does: how it goes along her and to the side she falls to, looked up once.
function slope(o,s){
  if(!o.lean){
    o.lean=o.k==='over'?R.leanOf(o,floor):[0,0]
  }
  if(!(Math.abs(s.x-(o.gx??1e9))+Math.abs(s.z-o.gz)<.1)){o.gx=s.x;o.gz=s.z;o.gy=floor(s.x,s.z)}
  return o.gy
}
const shove=(from,far)=>{if(!G.push&&G.grounded)G.push={angle:headingOf(p.x-from.x,p.z-from.z),at:net.now(),duration:.5,distance:far,used:0}}
// What is heard and seen of it once: the thud, her opinion, the others of the herd.
function fall(o,t){
  const d=Math.hypot(o.x-p.x,o.z-p.z),step=(k,at)=>t>=at&&!(o.told>=k)&&(o.told=k,t<at+1.5&&d<70)
  if(step(1,R.parts.thud)){
    thump(d);const c=find(o.id)
    if(c?.h)for(let i=0;i<c.h.n;i++){const n=c.h.left[i];if(i===c.i||n.act)continue;animal(c.h,i,net.now()/1000,herdNight,out);if(Math.hypot(out.x+n.x-o.x,out.z+n.z-o.z)<8){flee(n,out.x,out.z,o.x,o.z,kinds.lehm.run*.4,G.elapsed);n.until=G.elapsed+.8+.1*i;n.on=true}}
    if(o.tell)toast(o.tell);if(mine(o))setTimeout(()=>askBook('beast'),600)
  }
  if(step(2,R.parts.fall+.6))offended(d)
  if(o.told===2&&t>R.parts.fall+2.6){o.told=3;if(d<60&&!o.id.startsWith('talu'))moo(d+14)}
  if(o.told===3&&t>R.parts.fall+3.9){o.told=4;if(d<60&&!o.id.startsWith('talu'))moo(d+22)}
}
// Back to her own ways from where the act left her.
function release(o){
  const c=find(o.id);if(!c)return
  o.done=true;wokenOf(c,o.until)
  if(o.k==='push')return
  const s=o.k==='over'?o.then==='walk'?{x:o.to[0],z:o.to[1],a:R.at(o,1e4,spot).a}:o.end?{x:o.end[0],z:o.end[1],a:o.end[2]}:{x:o.up[0],z:o.up[1],a:o.a}:null
  if(!s)return
  if(c.o){c.o.position.x=s.x-middle.x;c.o.position.z=s.z-middle.z;c.o.rotation.y=s.a-Math.PI;return}
  animal(c.h,c.i,net.now()/1000,herdNight,out);Object.assign(c.q,{x:s.x-out.x,z:s.z-out.z,vx:0,vz:0,until:G.elapsed-1.5,on:true,a:s.a})
}

// ---- Who has a figure, five times a second; before herds.js draws (477), so that nobody is there twice or not at all.
const stirs=new Map(),wanted=[]
let next=0,close=null,asked=0,hinted=false,snored=0,made=false
function choose(now){
  wanted.length=0;close=null;let best=near
  if(known.size>300)for(const [id] of known)if(!figures.has(id))known.delete(id) // cows of the tiles left behind
  for(const o of acts.values()){
    if(now<o.at-300)continue // a page's clock may be a little behind the server's
    if(now>o.until&&(o.done||o.k!=='over')||now>o.until+9e4){acts.delete(o.id);continue}
    const c=find(o.id);if(c)wokenOf(c,o.until)
    if(!o.done&&c&&Math.hypot(o.x-p.x,o.z-p.z)<shown){c.act=o;wanted.push(c)}else if(!o.done&&!c&&now>o.at+R.length(o)*1000+4000)o.done=true
  }
  for(const c of about(talu)){
    if(wanted.includes(c)){const d=Math.hypot(c.act.x-p.x,c.act.z-p.z);if(d<best&&!(c.act.k==='over')){best=d;close=c}continue}
    c.act=null;where(c);const d=Math.hypot(c.x-p.x,c.z-p.z);c.far=d
    if(c.does==='stand'||c.does==='graze'){if(d<best){best=d;close=c}}
    if(c.o&&c.deep>0&&d<talu)wanted.push(c)
  }
  if(close&&close.does==='stand'&&!wanted.includes(close))wanted.push(close)
  if(wanted.length>most)wanted.length=most
}
function hearing(now){
  // How near waking the one next to one is, for her ears: the same sum as the server's, from what this page sees.
  for(const [id,s] of stirs)if(!wanted.some(c=>c.id===id))stirs.delete(id);else s.v=Math.max(0,s.v-R.fades*.2)
  for(const c of wanted)if(c.deep>0&&!c.act){
    let s=stirs.get(c.id);if(!s)stirs.set(c.id,s={v:0,seen:new Map()})
    for(const q of everybody()){
      if(q.room!=='city'||!Number.isFinite(q.x))continue
      const d=Math.hypot(q.x-c.x,q.z-c.z),k=q===p?'me':q.id,l=s.seen.get(k);if(d>R.hears){if(l)s.seen.delete(k);continue}
      if(l&&now>l[2])s.v+=.2*R.noise(Math.hypot(q.x-l[0],q.z-l[1])/(now-l[2])*1000,d,R.sideOf(c,q.x,q.z),!!q.ride)
      s.seen.set(k,[q.x,q.z,now])
    }
    c.stir=Math.min(1,s.v/R.wakes(c.deep))
  }else c.stir=0
}
function tell(now){
  if(!close||close.act||!(close.deep>0)||close.far>R.hears||p.room!=='city')return
  if(now-asked>900){asked=now;net.send({cow:{near:claim(close)}})}
  if(!hinted&&free()&&close.far<9){hinted=true;toast(R.words.sneak)}
  if(close.deep>.45&&now-snored>4200+1500*close.deep){snored=now;snore(close.far*2.2)}
}
onFrame(476.9,()=>{
  if(w.game||p.room!=='city'||!wildlife()){if(figures.size)clear();return seldom}
  const now=net.now();if(now<next&&next-now<1000)return
  next=now+200;choose(now)
  if(!wanted.length&&!close){if(figures.size)clear();return}
  // The figure's shape once, ahead of the first one needed.
  if(!made){made=true;shape(field);return}
  for(const [id,f] of figures)if(!wanted.some(c=>c.id===id))remove(id,f)
  for(const c of wanted){
    if(!figures.has(c.id)){const o=figure(outside,c.tag);o.scale.setScalar(c.size);figures.set(c.id,{o,pose:o.userData.pose,c,way:0,v:0,lx:undefined,look:0})}
    const f=figures.get(c.id);f.c=c;mark(c,true)
  }
  hearing(now);tell(now)
})
// Taken out of the herd's draw, or given back. In an act she does not stand where the rules have her.
function mark(c,on){
  if(c.q){c.q.tip=on;c.q.act=on&&!!c.act;if(!on)c.q.at=null}
  else{c.o.visible=!on;c.o.userData.act=on&&!!c.act}
}
function remove(id,f){mark(f.c,false);f.o.userData.drop();figures.delete(id)}
const clear=()=>{for(const [id,f] of figures)remove(id,f)}
onFrame(487.8,dt=>{
  if(!figures.size)return
  const now=net.now()
  for(const [id,f] of figures){
    const {c}=f,q=f.pose;let o=c.act
    // From one part to the next in a third of a second: her head does not jump.
    const part=o?o.k:'';if(part!==f.part){f.part=part;if(f.seen){f.was=P.kept(q);f.since=now}}f.seen=true
    if(o&&!play(o,f,now,dt)){release(o);c.act=null;mark(c,true);o=null;if(c.q)c.q.at=null;where(c);c.y=f.o.position.y;f.look=0}
    if(!o){
      const s=c.q?.at,x=c.o?middle.x+c.o.position.x:s?s.x:c.x,z=c.o?middle.z+c.o.position.z:s?s.z:c.z,a=c.o?c.o.rotation.y+Math.PI:c.q.a??c.a,d=Math.hypot(p.x-x,p.z-z)
      // Awake she looks at who comes near.
      const see=!(c.deep>0)&&d<6.5?lookAt(x,z,a,p):0;f.look+=(Math.max(-1.7,Math.min(1.7,see))-f.look)*toward(turning,dt)*.5
      f.stir=(f.stir||0)+((c.stir||0)-(f.stir||0))*toward(turning,dt)
      const walks=s?.does==='walk'||c.does==='walk'
      if(walks)gait(f,x,z,dt,now,{})
      else P.feet(q,{depth:c.deep,stir:f.stir,look:Math.abs(f.look)>.03?f.look:null,wide:0,t:now/1000%1e4+c.i*2.7})
      f.o.position.set(x,s?s.y:c.y,z);f.o.rotation.set(0,a,0)
    }
    if(f.was){const u=(now-f.since)/350;if(u<1)P.from(q,f.was,R.ease(u));else f.was=null}
    f.o.userData.apply()
  }
  hands(now)
})
// ---- Who pushes: both hands on her, leaning in; when she goes they stumble after her.
function hands(now){
  for(const o of acts.values()){
    const t=(now-o.at)/1000,push=o.k==='push',go=o.k==='over'&&t<1.5
    if(!push&&!go||!o.by)continue
    for(const id of o.by){
      const j=G.actors.get(id===net.id?'me':id)?.body?.userData.joints;if(!j)continue
      const k=push?R.ease(t,0,.3):1-R.ease(t,.9,1.5),strain=.06*Math.sin(t*11)*k
      j.arms.forEach((m,i)=>{m.rotation.set(1.32*k+strain,0,(i?-1:1)*.1*k);j.forearms[i].rotation.set((push?.5:.18)*k,0,0)});j.body.rotation.x=-(.3+(go?.12:0))*k
    }
  }
}

// ---- The push: beside a cow that stands or grazes. How deep she sleeps is for the player to see.
function push(){
  if(!close)return
  const c=close,o=acts.get(c.id),q=o&&!o.done&&o.k==='push'?o:where(c),s=R.stance(q,p.x,p.z)
  approach(s);net.send({cow:{push:claim(q===c?c:{...c,x:o.x,z:o.z,a:o.a})}})
}
onPrompt(259.7,()=>{
  if(!close||!free())return false
  const o=close.act,x=o?o.x:close.x,z=o?o.z:close.z
  if(Math.hypot(x-p.x,z-p.z)>R.reach-.15)return false
  if(o)return o.k==='push'&&!mine(o)&&ask('E',R.words.join,push)
  return ask('E',R.words.ask,push)
})

// ---- The farmer, with his dog: from out there to the edge of her ground, on a line that is free.
let farmer=null
function edge(o){
  if(o.id.startsWith('talu'))return {x:middle.x+(paddock.x0+paddock.x1)/2,z:middle.z+(paddock.z0+paddock.z1)/2,ways:[[0,1,(paddock.z1-paddock.z0)/2],[-1,0,(paddock.x1-paddock.x0)/2]]}
  const c=find(o.id);if(!c)return null
  // The nearest edge first: out from the middle past the cow, then to both sides of that.
  const b=headingOf(c.h.x-o.x,c.h.z-o.z);return {x:c.h.x,z:c.h.z,ways:Array.from({length:14},(_,k)=>{const a=b+(k%2?1:-1)*Math.ceil(k/2)*Math.PI/7;return [Math.sin(a),Math.cos(a),c.h.r]})}
}
function clear2(x,z,r){
  const t=town.current(x,z);if(!t||waterbed(t,x,z))return false
  for(const s of t.solids)if(!s.line&&Math.hypot(s.x-x,s.z-z)<r+Math.hypot(s.w||0,s.d||0)/2)return false
  return true
}
function line(e){
  for(const [u,v,r] of e.ways){
    let ok=true,was=null
    for(let d=r+R.farmer.stop;d<=r+R.farmer.far&&ok;d+=2){const x=e.x+u*d,z=e.z+v*d,y=floor(x,z);if(!clear2(x,z,.9)||was!==null&&Math.abs(y-was)>1.1)ok=false;was=y}
    if(ok)return {u,v,r}
  }
  return null
}
function fetch(o,t){
  o.scolded=true;const e=edge(o),l=e&&line(e),words=R.pick(R.words.farmer,o.farmer)
  if(!l){if(Math.hypot(o.x-p.x,o.z-p.z)<45&&t<R.farmer.after+4)toast(R.words.farmerAfar+'„'+words+'“');return}
  const man=person('talunik',{x:e.x+l.u*(l.r+R.farmer.far),z:e.z+l.v*(l.r+R.farmer.far),a:headingOf(-l.u,-l.v)},{lines:R.words.farmer}),g=new T.Group();outside.add(g)
  farmer={o,e,l,man,words,dog:g,body:beast(g,'dog',3),way:0,said:0,barks:0}
}
const place={}
function scold(dt,now){
  const {o,e,l,man,dog}=farmer,t=(now-o.at)/1000-R.farmer.after,s=R.farmerAt(t,l.r)
  if(!s||p.room!=='city'||w.game||Math.hypot(e.x-p.x,e.z-p.z)>260){drop(man);dog.removeFromParent();farmer=null;return}
  place.x=e.x+l.u*s.d;place.z=e.z+l.v*s.d
  // Late to it: put there at once.
  if(Math.hypot(place.x-man.g.position.x,place.z-man.g.position.z)>4)man.g.position.set(place.x,floor(place.x,place.z),place.z)
  const q=who(o),d=Math.hypot(man.g.position.x-p.x,man.g.position.z-p.z)
  live(man,dt,{to:s.stands?null:place,speed:R.farmer.pace*1.1,see:q,pose:s.stands?'fist':'',talk:s.stands})
  if(s.stands&&!farmer.said){farmer.said=1;say(man,farmer.words,5.5,'#7a2418');if(d>11&&mine(o))toast('Taluperemees: „'+farmer.words+'“')}
  // The dog runs ahead of him and round before the one it means.
  const gone=R.farmer.dogPace*Math.max(0,t),from=l.r+R.farmer.far,b=s.home?s.d-1.6:Math.max(l.r+1.5,from-gone),side=s.home?1:1.1+.5*Math.sin(t*1.3),x=e.x+l.u*b-l.v*side,z=e.z+l.v*b+l.u*side,m=dog.position,step=Math.hypot(x-m.x,z-m.z)
  if(farmer.barks||step<30){farmer.way+=Math.min(step,1)}
  const want=step>.012?headingOf(x-m.x,z-m.z):q?headingOf(q.x-m.x,q.z-m.z):dog.rotation.y
  m.set(x,floor(x,z),z);dog.rotation.y+=turn(dog.rotation.y,want)*toward(turning,dt);farmer.body.userData.animate?.(farmer.way*5)
  if(!s.home&&d<60&&t>1+farmer.barks*1.9){farmer.barks++;sound.bark(false,d,m)}
}
onFrame(488.5,dt=>{
  if(farmer)return scold(Math.min(dt,.1),net.now())
  for(const o of acts.values())if(o.farmer!==undefined&&!o.scolded){const t=(net.now()-o.at)/1000;if(t>R.farmer.after&&t<R.farmer.after+20&&!w.game&&p.room==='city'&&Math.hypot(o.x-p.x,o.z-p.z)<220)fetch(o,t)}
  return acts.size?undefined:seldom
})

// ---- The animals' book has a line for it.
extend('beast',{foot(){
  const s=view('beast')?.seen||{},n=k=>s[k]?.n||0,over=n('lehm:ümber'),both=n('lehm:kahekesi'),no=n('lehm:müks')
  if(!over&&!no)return []
  return [heading('Lehmad koplis'),list(row({lead:'star',title:over?'Lehmalükkaja':'Lehma nügitud',sub:over?'Lehm läks ümber ja tõusis solvunult püsti'+(both?' · kahekesi '+both+'×':''):'Ükski lehm pole veel ümber läinud',value:over?over+'×':'0',under:no?'müksas vastu '+no+'×':null}))]
}})

testApi({cowTip:{
  get close(){return close&&{...claim(close),deep:close.deep,does:close.does,far:close.far,stir:close.stir}},
  acts:()=>[...acts.values()].map(({trail,...o})=>({...o,points:trail.length})),
  shown:()=>[...figures.values()].map(f=>({id:f.c.id,x:f.o.position.x,y:f.o.position.y,z:f.o.position.z,a:f.o.rotation.y,act:f.c.act?.k||'',roll:f.pose.roll,neck:f.pose.neck[0]})),
  figure:id=>figures.get(id)?.o,push,cows:r=>[...about(r)].map(c=>({...claim(where(c)),deep:c.deep,does:c.does,y:c.y})),
  farmer:()=>farmer&&{x:farmer.man.g.position.x,z:farmer.man.g.position.z,dog:{x:farmer.dog.position.x,z:farmer.dog.position.z},said:farmer.said,line:farmer.l},
  wish:o=>net.send({cow:{wish:o}}),
  // For pictures (dev/cow-film.mjs): an act of this page alone, by the same rules: {id, s, then, luck: a list of numbers 0..1}.
  replay({id,s=1,then='chase',by=[net.id],in:wait=500,prey=p}){
    const c=where(find(id));wokenOf(c,0);acts.delete(id)
    const g=c.h?R.ground(c.h):{x0:middle.x+paddock.x0+.15,x1:middle.x+paddock.x1-.15,z0:middle.z+paddock.z0+1,z1:middle.z+paddock.z1-.15,x:middle.x-6,z:middle.z+10.5}
    const at=Math.round(net.now()+wait),o={id,at,by,whom:by[0],fresh:true,deep:c.deep||.7,...R.plan(c,s,{x:c.x-Math.cos(c.a)*s,z:c.z+Math.sin(c.a)*s},()=>then==='chase'?.3:.6,g),farmer:3}
    o.trail=[];let q={x:o.up[0],z:o.up[1],a:o.a};const from=at+R.offAt(o)*1000
    if(then==='chase')for(let k=1;k<=22;k++){const n=R.hunt(q,prey,.25,g);q=n;o.trail.push([n.x,n.z,n.a,from+k*250]);if(k===22||Math.hypot(n.x-prey.x,n.z-prey.z)<1.75){o.end=o.trail.at(-1);o.butt=k<22;break}}
    o.until=at+(R.length(o)+R.wary)*1000;acts.set(id,o);return o
  }
}})
