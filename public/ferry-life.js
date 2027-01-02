// B2421: things to do aboard the island ferries: the café and the shop, seats, the rail with gulls and coins, the binoculars, the
// ball pit and the captain with his horn. Places and motion: ferry-life-rules.js, drawing: ferry-life-art.js, the horn and the
// place in the snapshot on the server: server/msg/ferry-life.mjs, position.mjs.
// Whoever is aboard on foot has p.sea, the place in the ship's own frame (x = v, z = -u); the others draw him there (sync.js),
// so nobody slides about a deck that goes at 30 knots. What one is busy with ends when one walks, lands or leaves the ship.
import {offer} from './pad-extras.js'
import {feet} from './foot-clock.js'
import {lights} from './island-place.js'
import {lines,layout,harbours,toLocal,tripKey,floorAt} from './ferry-rules.js'
import {ships,seaLevel,aboardNow} from './ferry.js'
import {toShip,toWorld} from './yacht-rules.js'
import {heading} from './bench-rules.js'
import * as R from './ferry-life-rules.js'
import * as A from './ferry-life-art.js'
import {onCounter,chats} from './shops.js'
import {to as sendTo} from './gifts.js'
import {gifts} from './gift-rules.js'
import {bubble,clearBubbles} from './chats-bubble.js'
import {binocular} from './boats.js'
import {ring} from './water-rings.js'
import {litLevel} from './art.js'
import {progress} from './progress.js'
import {shelves} from './pantry.js'
import {today} from './weather.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,p,w,net,camera,scene,stats,ask,onFrame,onPrompt,onKey,onSetup,testApi,seldom,distance,down} from './game.js'

A.useLines(lines)
const alive=new Map() // ferry id → its life drawn (ferry-life-art.js)
let busy=null // {w:'seat'|'lean'|'bino'|'balls', at:{u,v,y,a}, out, ship, …}
let deed=null // {e, t}: the last thing done, for the others
let blown='',trip='',talk={n:0,t:-9},found='',fed=0
const base=s=>seaLevel()+s.deck,frame=s=>({x:s.x,y:base(s),z:s.z,a:s.a})
const afoot=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.swimming&&!G.boat&&!G.heli&&!G.passenger&&!G.rescue&&!down()
export const mate=()=>{const s=aboardNow();return s&&afoot()?s:null}
// A prompt keeps the ship of the picture it was asked in; a picture that took long (a tile being built) leaves that far behind.
const fresh=s=>ships().find(q=>q.id===s.id)||s
const mine=s=>{s=fresh(s);const l=toShip(frame(s),p.x,p.y,p.z,p.a);return {u:-l.z,v:l.x,y:l.y,a:l.a}}
// B2421: for sync.js, as G.onShip of the yachts: the ship's frame this moment, and the place and name to follow.
G.ferryOf=q=>{
  if(!q.sea||q.ride)return null
  for(const s of ships())if(s.id===q.sea.id)return {s:frame(s),toShip,toWorld,id:s.id,at:q.sea}
  return null
}
const others=s=>w.others.filter(q=>q.sea?.id===s.id&&!q.ride)
// Places taken: the players who are busy there, and the passengers all through their trip.
function taken(s){
  const list=others(s).filter(q=>q.sea.w).map(q=>({u:-q.sea.z,v:q.sea.x}))
  if(s.doing==='merel')list.push(...R.kept(s.size,tripKey(s),lines[s.line].sail))
  return list
}
function put(s,at,a){s=fresh(s);Object.assign(p,toWorld(frame(s),{x:at.v,y:at.y,z:-at.u,a:a??p.a-s.a}));G.vy=0}
function start(s,kind,at,more={}){
  end(false);busy={w:kind,at,ship:s.id,t:G.elapsed,...more}
  put(s,at,more.look??at.a);p.moving=false;feet.carry(q=>{q.x=p.x;q.y=p.y;q.z=p.z});if(G.pitch>.3)G.pitch=.12
  hold(s);net.update()
}
function end(out=true){
  if(!busy)return
  const b=busy,s=ships().find(q=>q.id===b.ship);busy=null;delete p.bench;deed=null
  if(b.w==='bino'&&G.bino)binocular(false)
  if(out&&s&&b.out)put(s,{...b.out,y:b.out.y+.03})
  net.update()
}
function act(e){deed={e,t:Math.round(net.now())};place(mate());net.update()}
// The place for the snapshot.
function place(s){
  if(!s){p.sea=undefined;return}
  const l=mine(s);p.sea={id:s.id,x:l.v,y:l.y,z:-l.u,a:l.a,...busy&&{w:busy.w},...deed&&{e:deed.e,t:deed.t}}
}
function hold(s){
  const b=busy;if(b.w==='balls')return
  put(s,b.at);p.moving=false;G.grounded=true
  if(b.w==='seat')p.bench=heading(b.at.a)
}
onFrame(288.2,()=>{
  const s=mate()
  if(busy&&(!s||s.id!==busy.ship))end(false)
  if(!s){if(p.sea)p.sea=undefined;return seldom}
  const key=tripKey(s);if(trip!==key){trip=key;talk={n:0,t:-9};found=''}
  if(busy){
    const l=mine(s),b=busy
    if(b.w==='balls'){if(!flying&&!R.inPit(s.size,l,.2))end(false)}
    else if(p.jump||p.moving&&G.elapsed-b.t>.25||b.w==='bino'&&!G.bino)end(b.w==='seat')
    else hold(s)
  }else if(R.inPit(s.size,mine(s),-.1)&&mine(s).y<R.pit(s.size).y+.35){busy={w:'balls',ship:s.id,t:G.elapsed};deed={e:'splash',t:Math.round(net.now())};sound.thud(2)} // over the rim by oneself
  else greet(s)
  if(deed&&net.now()-deed.t>6000)deed=null
  place(s)
})

// ---- The counters. The seller hands it over; the words are the seller's.
for(const q of [R.cafe,R.shop])q.here=()=>{const s=mate();return !!s&&R.tills(s.size).some(t=>t.id===(q===R.cafe?'cafe':'shop')&&R.atTill(t,mine(s)))}
chats.push(s=>s===R.shop&&['Saada postkaart mängijale · €'+gifts.postkaart.price,()=>sendTo('postkaart'),'postkaart'])
const words={cafe:['Hernesupp on täna paks. Lusikas seisab püsti.','Kohvi võib tekile kaasa võtta. Kajakad kohvi ei joo.','Istuge akna alla, sealt näeb merd. Mujalt ka.'],shop:['Puust praam ei upu. Päris praam ka mitte.','Krõpse ostavad need, kes lubasid mitte osta.','Pudelisse mahub terve tuletorn. Ärge küsige, kuidas.']}
let paid=0,said={cafe:0,shop:0}
function till(s){
  const o=alive.get(s.id),l=mine(s),t=o&&R.tills(s.size).find(t=>R.atTill(t,l));if(!t)return false
  const q=t.id==='cafe'?R.cafe:R.shop,who=o.sellers[t.id]
  const had=stats.money+(stats.card?.left()||0);if(paid&&had<paid)who.wave=1.1;paid=had
  let ok=false;onCounter(q,(k,t,f)=>{ok=ask(k,t,f)},o.goods[t.id]);return ok
}

// A word to who comes by, before the names of the goods stand there.
function greet(s){
  const o=alive.get(s.id);if(!o)return
  const l=mine(s)
  for(const t of R.tills(s.size))if(G.elapsed>said[t.id]&&Math.abs(l.y-t.y)<.6&&Math.abs(l.u-t.u)<4&&l.v>3.05&&l.v<7.5){said[t.id]=G.elapsed+50;bubble(o.sellers[t.id].at,words[t.id][Math.floor(R.luck(trip,t.id,Math.floor(G.elapsed/40))*3)],4,o.sellers[t.id].at,false,true)}
}

// ---- What E does here.
const wind=()=>(today.cloud||0)>.5
function speak(s){
  const o=alive.get(s.id),c=o?.captain;if(!c)return
  const list=R.captainLines({line:lines[s.line].id,doing:s.doing,to:harbours[lines[s.line].ends[s.doing==='merel'?s.to:1-s.at]].name,minutes:Math.round(s.arrives/60)||1,rain:today.snow?0:today.rain,snow:today.snow&&today.rain>.1,dark:litLevel.value>.5,wind:wind(),free:s.doing==='merel'&&blown!==trip})
  if(!talk.n)sound.thud(2)
  bubble(c.at,list[talk.n%list.length],6,c.at,false,true);talk={n:talk.n+1,t:G.elapsed};c.look=6
}
function blow(s){net.send({praam:{horn:s.id}})}
function toss(s){
  if(stats.money<1)return toast('Münti pole · taskus peab olema €1')
  stats.money-=1;act('coin');const q=busy.at,at=toWorld(frame(s),{x:q.v-Math.sin(q.a)*4.4,y:0,z:-q.u-Math.cos(q.a)*4.4})
  setTimeout(()=>{ring(at.x,at.z,.45);sound.splash(.05,8)},(R.swing+1.15)*1000)
  toast(['Viskasid mündi merre. Soovi ei tohi öelda.','Münt läks. Meri ütles plumps.','Kui münt vajub, siis soov tõuseb.'][Math.floor(Math.random()*3)])
}
function feed(){
  act('feed');fed++;if(fed===3)toast('Nüüd teavad kajakad su nime.')
}
const ready=(ms=1150)=>!deed||net.now()-deed.t>ms
onPrompt(129.4,()=>{
  if(!busy)return false
  const s=mate();if(!s)return false
  if(busy.w==='seat')return ask('E','Tõuse püsti',()=>end())
  if(busy.w==='lean')return ask('E','Viska kajakatele saia',()=>{if(ready())feed()})
  if(busy.w==='balls')return ask('E','Roni pallimerest välja',()=>{const q=R.pit(s.size);end(false);put(s,{u:q.u,v:q.v+q.w/2+.75,y:q.y+.05});net.update()})
  return false
})
onPrompt(168.8,()=>{
  const s=mate();if(!s||p.carry||busy)return false
  const l=mine(s)
  if(R.byCaptain(s,l)){
    if(talk.n>=4&&s.doing==='merel'&&blown!==trip)return ask('E','Lase laeva pasunat',()=>blow(s))
    return ask('E',talk.n?'Räägi kapteniga':'Koputa · kapteni sild',()=>{if(G.elapsed-talk.t>.6)speak(s)})
  }
  if(till(s))return true
  const pit=R.pit(s.size)
  if(pit&&!R.inPit(s.size,l)&&Math.abs(l.y-pit.y)<.6&&Math.abs(l.u-pit.u)<pit.l/2+1&&Math.abs(l.v-pit.v)<pit.w/2+1.35)return ask('E','Hüppa pallimerre',()=>leap(s,pit,l))
  const busyAt=taken(s)
  if(s.doing==='merel'||s.doing==='kai'){
    const g=R.glasses(s.size).find(q=>Math.abs(q.y-l.y)<.6&&Math.hypot(q.u-l.u,q.v-l.v)<1.05&&!busyAt.some(o=>Math.hypot(o.u-q.u,o.v-q.v)<.6))
    if(g)return ask('E','Vaata kiikriga merele',()=>{start(s,'bino',g);binocular(true)})
  }
  const seat=R.seatNear(s.size,l,busyAt)
  if(seat)return ask('E',seat.kind==='tool'?'Istu laua äärde':seat.kind==='diivan'?'Istu diivanile':'Istu pingile · vaade merele',()=>start(s,'seat',seat,{out:seat.out,look:R.facing(0,seat.sea)}))
  const rail=R.railNear(s.size,l,busyAt)
  if(rail)return ask('E','Toetu reelingule',()=>start(s,'lean',rail))
  return false
})
// Off the edge in a short arc, the balls go up, and the foot finds something at the bottom once in a trip.
let flying=null
function leap(s,q,l){
  end(false);const to={u:Math.max(q.u-q.l/2+.6,Math.min(q.u+q.l/2-.6,l.u+(q.u-l.u)*.5)),v:q.v+(l.v>q.v?.25:-.25),y:q.y+.03}
  flying={ship:s.id,from:l,to,t:0,a:R.facing(q.u-l.u,q.v-l.v)};busy={w:'balls',ship:s.id,t:G.elapsed,at:to};
}
onFrame(287.9,dt=>{
  if(!flying)return seldom
  const s=mate(),f=flying;if(!s||s.id!==f.ship){flying=null;return}
  f.t=Math.min(1,f.t+dt/.52);const k=f.t,e=k
  put(s,{u:f.from.u+(f.to.u-f.from.u)*e,v:f.from.v+(f.to.v-f.from.v)*e,y:f.from.y+(f.to.y-f.from.y)*k+1.15*4*k*(1-k)},f.a);p.moving=false
  if(k===1){
    flying=null;act('splash');sound.thud(3);G.shake=Math.max(G.shake||0,.03)
    if(found!==trip){found=trip;setTimeout(()=>{if(busy?.w==='balls')toast('Jalg leidis põhjast '+R.findOf(trip,p.name||''))},1700)}
  }
})
// F at the rail: a coin, unless there is something in the hand to bite. (Before the snack's F, 59.)
const coins=()=>busy?.w==='lean'&&!stats.snack
onKey(58.65,e=>{if(e.code==='KeyF'&&!e.repeat&&coins()){const s=mate();if(s&&ready())toss(s);return true}})
offer('KeyF',()=>coins()&&'Viska münt merre · €1',undefined,true)
onFrame(308.2,()=>{
  if(busy?.w!=='lean'||stats.snack)return seldom
  if(G.elapsed-busy.t<7)G.goal('reeling','Viska münt merre · €1 · F')
})

// ---- Through the glasses: what stands in the middle for a moment is named, and kept in the collection (phone, Kogud).
const kogu='merevaated',book=()=>R.reviveSights(progress.get(kogu,p.name||''))
shelves.push(()=>{const b=book(),l=R.sights.filter(q=>b[q.id]);return l.length?'<h3>Merevaated '+l.length+'/'+R.sights.length+'</h3><div class=r><b>'+l.map(q=>q.name).join(' · ')+'</b></div>':''})
let gaze={id:'',t:0,told:''},last=''
function look(dt,s){
  const o=alive.get(s.id),f=frame(s),things=[],a=p.a
  for(const q of o?.spots||[]){const g=toWorld(f,{x:q.v,y:q.y,z:-q.u});things.push({id:'kajakas',x:g.x,z:g.z})}
  for(const q of o?.sealsAt||[])if(q.up>.5){const g=toWorld(f,{x:q.v,y:0,z:-q.u});things.push({id:'hallhuljes',x:g.x,z:g.z})}
  const l=mine(s),q=R.past(s.size,l,l.a)?R.seen({x:p.x,z:p.z},a,things):null
  if(q?.id!==gaze.id)gaze={id:q?.id||'',t:0,told:''}
  if(!q)return
  gaze.t+=dt;if(gaze.t<R.hold||gaze.told)return
  gaze.told=q.id;last=q.id;const b=book(),first=!b[q.id];b[q.id]=(b[q.id]||0)+1
  try{progress.set(kogu,p.name||'',b)}catch{}
  const n=Object.keys(b).length,d=q.x===undefined?'':' · '+(Math.round(Math.hypot(q.x-p.x,q.z-p.z)/100)/10+' km').replace('.',',')
  toast(q.name+d+' · '+q.line+(first?' · esimest korda · '+n+'/'+R.sights.length:''));if(first)sound.ping()
}

// ---- Every frame: the ferries near have their life drawn.
const here=[]
onFrame(343.95,dt=>{
  const list=p.room==='city'&&!w.game?ships():[],t=net.now()/1000,cx=camera.position.x,cz=camera.position.z,on=aboardNow()
  for(const s of list){
    const {u,v}=toLocal(s,cx,cz),near=Math.hypot(Math.max(0,Math.abs(u)-s.length/2),Math.max(0,Math.abs(v)-s.beam/2)),seen=s===on||near<90
    let o=alive.get(s.id)
    if(!seen){if(o&&near>110){A.drop(o);alive.delete(s.id)}continue}
    if(!o){alive.set(s.id,o=A.make(s));o.onSplash=()=>sound.thud(1)}
    here.length=0
    if(p.sea?.id===s.id)here.push({...p.sea,key:'me',pace:p.moving?1:0})
    for(const q of others(s))here.push({...q.sea,key:q.id,pace:q.moving?1:0})
    o.seen=G.elapsed
    const c=o.captain;if(c){const l=s===on&&talk.t>G.elapsed-7&&mate()?mine(s):null,want=l?Math.max(-1.1,Math.min(1.1,R.wrap(R.facing(l.u-c.g.position.z*-1,l.v-c.g.position.x)-c.a))):0;c.see=(c.see||0)+(want-(c.see||0))*Math.min(1,dt*4)}
    A.draw(o,s,{t,dt,near,here,base:base(s)})
  }
  for(const [id,o] of alive)if(!list.some(s=>s.id===id)){A.drop(o);alive.delete(id)}
  const s=mate(),eyes=!!G.bino&&!!s
  A.lands(eyes,camera.position,seaLevel(),lights,1-litLevel.value,scene.fog.color)
  if(eyes)look(dt,s)
})
// The poses, after the figures are posed (sync.js 470).
onFrame(470.5,()=>{
  if(!alive.size)return seldom
  for(const [id,o] of G.actors){
    const q=id==='me'?p:w.others.find(q=>q.id===id),sea=q?.sea;if(!sea?.w||q.ride||q.act||!o.body?.userData.joints)continue
    if(sea.w==='lean'||sea.w==='bino'){
      if(q.food&&sea.w==='lean'&&!sea.e)continue
      A.pose(o.body.userData.joints,sea.w,net.now()/1000%1e4,sea.e,(net.now()-(sea.t||0))/1000)
    }
  }
})

// ---- The horn: the server says it blows, to everybody near.
onSetup(()=>{
  net.onPraam=m=>{
    if(m.no==='used')blown=trip
    if(m.no)return toast(m.no==='used'?'Pasun on sel reisil juba lastud':'Kapten raputab pead')
    const s=ships().find(q=>q.id===m.horn);if(!s)return
    const on=aboardNow()?.id===s.id,o=alive.get(s.id);if(on)blown=tripKey(s)
    sound.foghorn(on?6:distance(s));if(o?.captain)o.captain.pull=2.2
    if(on){G.shake=Math.max(G.shake||0,.05);if(o?.captain&&m.by===net.id)setTimeout(()=>bubble(o.captain.at,'Noh, Hiiumaal on nüüd kõik ärkvel.'.replace('Hiiumaal',lines[s.line].id==='VK'?'Muhus':lines[s.line].id==='RH'?'Hiiumaal':lines[s.line].id==='RS'?'Vormsil':'Kihnus'),5,o.captain.at,false,true),3600)
      if(m.by!==net.id)toast((m.name||'Keegi')+' lasi laeva pasunat')}
  }
})
addEventListener('pagehide',()=>clearBubbles())
testApi({ferryLife:{get alive(){return alive},get busy(){return busy},get talk(){return talk},get gaze(){return gaze},get last(){return last},get deed(){return deed},get blown(){return blown},book,rules:R,art:A,mate,
  at:()=>{const s=mate();return s&&mine(s)},put:(u,v,y,a)=>{const s=aboardNow();put(s,{u,v,y:y??Math.max(0,floorAt(layout(s.size),u,v,20))+.03},a)},start,end}})
