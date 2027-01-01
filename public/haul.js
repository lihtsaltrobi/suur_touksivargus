// B2113: the long-haul driver of the forwarding firm „Otse ja Edasi“ on the page: the lorry with its trailer at the wheel (reversing,
// coupling, weight, going over), the work round it on foot, the docks, the skip and the words. The rules are haul-rules.js, the server
// (server/haul.mjs) keeps the haul and pays, haul-art.js and haul-yard.js are how it looks, haul-view.js the camera behind the trailer
// and the mirrors, haul-app.js its page in the phone. Without a haul and without a trailer near nothing runs.
import {quits,offer} from './pad-extras.js'
import * as H from './haul-rules.js'
import {kits,tankOf,isOwn,kinds} from './haul-career-rules.js' // B2115
import {places,byId,roads,spotOf,onIsland,harbour} from './haul-places.js'
import {trailer,bayMark} from './haul-art.js'
import {dispatcher,deskNear,askAt,deskAt} from './haul-yard.js'
import {radio,said,cows,loud,thanks} from './haul-lines.js'
import {hauling,isHaul,setOwn} from './haul-own.js'
import {moo,pip} from './haul-sound.js'
import {words as lifeWords} from './haul-life-lines.js' // B2116
import {pieces,boxOf} from './trucks-rules.js'
import {toLocal,toWorld as onShip} from './ferry-rules.js'
import {aid,vehicles,lockAngle} from './motion.js'
import {inside} from './city.js'
import {nearby} from './shoulder.js'
import {alsoNear} from './near-cars.js' // B2362
import {trailerId} from './plates-rules.js'
import {knock} from './things.js'
import {setExtras,slab} from './props-rules.js'
import {say} from './vargamae-people.js'
import {releaseMouse} from './input.js'
import {earned} from './earn.js'
import {track} from './job-registry.js'
import {way} from './business.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {roofAt} from './view.js'
import {G,w,p,net,town,outside,camera,phoneApp,down,onSetup,onFrame,onKey,onPrompt,ask,testApi,distance,floor,seldom,ui,deed} from './game.js'

const {loads}=H,wrap=H.wrap,clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export let me=null // what the server says of this driver's work
export let t=null // the trailer behind one's own lorry: {x, z, a}
export const view={cam:0,on:null} // the camera (haul-view.js): which picture; on(cam) shows it
let last=null // how the last haul ended
let o=H.upright(),want=0,old=null,ax=0,surge=[0,0],rolled=0,inIt=0
let harmed={bump:0,lean:0,brake:0},harmAt=0,touch=null // touch: how fast the trailer met the dock
let asked=0,stuckAt=-9,creakAt=-9,fallAt=-9,pipAt=0,crane=null
let taps=0,tapAt=0,lampsAt=null,radioAt=0,radioN=0,rubbed=false,hinted=false,shown=false
const watchers=new Set();export const onHaul=f=>watchers.add(f),result=()=>last
const ears=new Set();export const onSaid=f=>ears.add(f) // B2116: every word of the server as it comes (haul-life.js)
export const metres=()=>{const j=job();return j?j.rolled+rolled-seenAt:0} // driven on this haul so far
export const job=()=>me?.job||null
export const atWheel=()=>!!me&&p.ride==='Rig'&&G.rideId==='haul-'+me.k&&p.room==='city'&&!w.game
export const trailerArt=()=>me&&job()?.on?others.get(me.k)?.art?.g:null // B2114: for the mirrors (cab-mirror.js)
export const roadStep=()=>job()?.step==='road'
// B2115: one's own lorry, when it is the one that is driven: its extras, and how full its tank is (cab.js).
export const mineOwn=()=>me&&atWheel()&&(job()?job().own:isOwn(me))?me.own:null
export const cabKit=()=>(mineOwn()?.kit||[]).filter(k=>kits[k]?.cab)
export const tankShare=()=>{
  const q=mineOwn(),j=job();if(!q)return null
  const km=j?(j.rolled+rolled-seenAt)/1000:0;return Math.max(0,q.fuel-(j?.skipped?Math.max(km,j.m/1000*.95):km))/tankOf(q)
}
let seenAt=0
export const bars=new Set() // the lorries near that have a bar of lamps on their roof (haul-bar.js)
const onFoot=()=>p.room==='city'&&!w.game&&!down()&&!p.ride&&!p.seat&&!p.carry&&!p.swimming&&!G.boat&&!G.heli
export function send(m){if(!net.online)return toast('Levi pole');net.send({vedu:m})}
const once=m=>{if(performance.now()-asked<450)return;asked=performance.now();send(m)}
const malle=text=>{const d=dispatcher();if(d&&distance(d.g.position)<14)say(d,text,6);else toast('Malle: „'+text+'“')}
const place=()=>byId[job()?.to],pick=l=>l[Math.floor(Math.random()*l.length)]
function look(n){view.cam=n;view.on?.(n)}

// ---- What the server says.
export const others=new Map() // k → {rec: as told, s: where it is now, art, load}: every trailer near, one's own too
alsoNear((list,near)=>{for(const [k,{art}] of others)if(art&&near(art.g.position.x,art.g.position.z,40))list.push({o:art.g,type:'haagis',id:trailerId('haul-'+k),long:14})}) // its number plate
let solids=''
function receive(m){
  if(Array.isArray(m.trailers)){
    const seen=new Set();for(const r of m.trailers){seen.add(r.k);const q=others.get(r.k);if(q)q.rec=r;else others.set(r.k,{rec:r,s:null,art:null})}
    for(const [k,q] of others)if(!seen.has(k)&&!(k===me?.k&&job())){q.art?.drop();others.delete(k)}
  }
  if(Array.isArray(m.bars)){bars.clear();for(const k of m.bars)bars.add(k)}
  if(m.me){
    const was=me?.job,j=m.me.job,own=others.get(m.me.k);if(!j&&t&&own)Object.assign(own.rec,t,{by:0,step:'dock',lie:0}) // left standing where it is
    me=m.me;setOwn(me.k);seenAt=rolled
    if(j&&(!was||!t||!j.on))t={...j.tr}
    if(!j){t=null;delete p.burden;delete p.rig}
    if(j&&was?.step!==j.step){taps=0;lampsAt=null}
    if(j&&!j.on)others.get(me.k)&&Object.assign(others.get(me.k).rec,j.tr,{load:j.load,step:j.step})
  }
  if(m.error)toast(m.error)
  if(m.did)did(m)
  if(m.deal)dealt(m)
  if(m.loan)toast(loanWords[m.loan]||'')
  if(m.hop)land(m.hop,m.did)
  if(m.over)over(m.over)
  for(const f of ears)f(m)
  for(const f of watchers)f()
}
// B2115: what became of the loan on a new day, and of a wish about one's own lorry.
const loanWords={paid:'Rekka järelmaksu osa on makstud',late:'Rekka järelmaks jäi maksmata · järgmine kord viiakse rekka ära',lost:'Rekka viidi maksmata järelmaksu eest ära. Võlgu sa ei jää. Firma rekka ootab'}
const dealWords={buy:'Rekka on sinu! Ära kõigile kohe pasunda',sell:'Rekka on müüdud · firma rekka ootab',payoff:'Rekka on päriselt sinu',fuel:'Paak on täis',service:'Rekka on korras ja lõhnab õli järele',kit:'Uus asi on küljes',paint:'Värv on kuiv. Peaaegu'}
function dealt(m){sound.ping();toast(m.deal==='use'?isOwn(me)?'Sõidad oma rekkaga':'Sõidad firma rekkaga':m.deal==='sell'&&m.cost<0?'Rekka on müüdud · +€'+-m.cost:dealWords[m.deal]||'')}
function did(m){
  const j=job();if(!j&&m.did!=='fetch')return
  if(m.did==='take'){
    last=null;if(j.col)setTimeout(()=>toast('Oled kolonnis · raadio on äpis Veod'),2600);touch=null;look(0);guideTo();sound.ping()
    if(j.first)setTimeout(()=>malle('Haagis on ees. Tagurda otse alla, küll sa kuuled.'),900);else toast(loads[j.load].name+' '+byId[j.to].town+' · '+loads[j.load].note)
  }
  if(m.did==='click'){stuckAt=G.elapsed;sound.clang(0);sound.thud(m.hard?5:2);t={...j.tr};want=0;look(0);toast(m.hard?'Klõps! Kõva hoop, aga küljes · tule välja':'Klõps! Haagis on küljes · tule kabiinist välja')}
  if(m.did==='hoses')sound.rustle(.7)
  if(m.did==='legs')sound.clang(3)
  if(m.did==='lamps'){sound.beep();hinted=false;radioAt=G.elapsed+22;guideTo();toast('Kõik tuled põlevad · istu rooli')}
  if(m.did==='crane'){crane={from:G.elapsed};o=H.upright();toast('Kraana tõstis rekka püsti · koormast on alles '+Math.round(j.state)+'%')}
  if(m.did==='tunnel')toast('Malle: „Selle koormaga tunnelisse? Klient nägi. Tasu on väiksem.“')
  if(m.did==='skip')toast('Pikk tee on seljataga · '+(harbour[m.hop?.near]?harbour[m.hop.near].name+' on ees':byId[j.to].name+' on kahe kilomeetri pärast'))
}
function over(r){
  last=r;delete p.burden;delete p.rig;o=H.upright();look(0)
  if(r.how==='done'){
    earned(r.pay,'haul');deed('good');sound.ping()
    toast((r.clean?'Puhas töö, '+r.cm+' cm · ':'Koorem on kohal · ')+r.state+'% terve · +€'+r.pay+(r.column?' · kolonn +'+r.column+'%':''))
    setTimeout(()=>malle(thanks(r)),2600)
    // B2115: what this haul opened, and what else it said.
    const open=(r.open||[]).map(id=>kinds.find(k=>k.id===id)?.name).filter(Boolean),more=open.length?'Uus veoliik: '+open.join(', ').toLowerCase()+' · vaata äppi Veod':r.took?'Järelmaksu võlg €'+r.took+' läks tasust maha':r.fast>8?'Kiirus maksis: selle koormaga on lubatud vähem':''
    if(more)setTimeout(()=>toast(more),6400)
  }else if(r.how==='hop')toast('Vedu katkes · haagisega ei saa hüpata, tasu ei tulnud')
  else if(r.how==='spoilt'){toast('Koorem on rikutud · vedu katkes, tasu ei tulnud');setTimeout(()=>malle(thanks(r)),2600)}
  else toast('Loobusid veost · haagise viib teine juht')
}
// Put down elsewhere: the ground there comes later than the lorry (as ferry.js land).
let settle=null
function land(h,what){
  if(what==='fetch'&&p.ride)return
  w.warp(h.x,h.z,h.a);p.speed=0;delete p.move;town.update(p.x,p.z,net.now()/1000);p.y=floor(p.x,p.z)+.13;G.grounded=true;G.vy=0;G.wall=null;G.push=null
  settle={x:h.x,z:h.z,until:G.elapsed+40};old=null
  if(what==='skip'&&t){t=H.straight(p,h.b??h.a);want=H.bendOf(t,p);inIt=99}
  net.update();if(what==='skip')guideTo()
}
function settled(){
  if(!settle)return
  if(G.elapsed>settle.until||Math.hypot(p.x-settle.x,p.z-settle.z)>30){settle=null;return}
  if(!town.current(p.x,p.z)?.grid)return
  p.y=floor(p.x,p.z)+.13;G.vy=0;G.grounded=true;settle=null
}
// The next place on the way: the ferry first, if the sea is between.
function next(){const j=job();if(!j)return null;const q=place();if(j.ferry&&onIsland(p)!==!!q.island)return {...harbour[onIsland(p)?'island':'main'],sea:true};return {...H.toWorld(q,0,2),name:q.name}}
export function guideTo(){const q=next();if(q)way(q.name,q)}

// ---- At the wheel. rides.js asks before() what the pedals and the wheel shall do, and tells after() when the lorry has moved.
function before(dt,forward,steer,brake){
  old={x:p.x,z:p.z,a:p.a,speed:p.speed||0}
  const j=job();if(!j)return [forward,steer,brake]
  if(j.step==='over'||crane)return [0,0,1]
  if(j.on&&!roadStep()){ // coupled, but not all of the work is done
    if(forward&&G.elapsed-stuckAt>4){stuckAt=G.elapsed;toast(j.step==='hoses'?'Voolikud on ühendamata · tule välja':j.step==='legs'?'Tugijalad on maas · tule välja':'Vaata enne tuled üle · tule välja')}
    return [0,steer,1]
  }
  // B2115: a load that may not go fast: with the aids on the pedal ends there, without them it is said.
  const most=loads[j.load].most;if(most&&old.speed*3.6>most){if(aid.level!=='off'){if(forward>0)forward=old.speed*3.6>most+2?-.12:0}else if(H.tooFast(j.load,old.speed)&&rarely(12))toast('Selle koormaga kuni '+most+' km/h · klient vaatab sõidumeerikut')}
  const back=old.speed<-.05||forward<0&&old.speed<.3
  if(j.step==='hook'){if(back&&old.speed<-H.REVERSE*.7&&distance(j.tr)<16)forward=0;return [forward,steer,brake]}
  if(!t)return [forward,steer,brake]
  if(back){
    [want,steer]=H.helm(want,steer,H.bendOf(t,p),old.speed,dt,aid.level)
    if(old.speed<-H.REVERSE)forward=0
  }else{
    want=H.bendOf(t,p)
    // The driver's aids keep the wheel from what would throw it over at once; without them nothing does.
    const v=old.speed;if(v>6&&aid.level!=='off'){const most=(aid.level==='strong'?.86:1.16)*loads[j.load].tip*9.81/(v*v),lock=Math.max(.1,Math.atan(most*vehicles.Rig.wheelbase)/lockAngle(vehicles.Rig,v));steer=clamp(steer,-lock,lock)}
  }
  return [forward,steer,brake]
}
// How many of the solid things round the trailer it stands in. Posts and bins give way to it as to any lorry (things.js).
const NEAR=17,flung=new Set()
function solidAt(s,speed,dt){
  const m=H.along(s,5.5),y=p.y,feet=H.feetOf(job()?.load);let n=0
  const inOne=b=>{for(let i=0;i<feet.length;i++){const q=H.along(s,...feet[i]);if(inside(b,q[0],q[1],H.R-.03))return q}return null}
  for(const list of [nearby(G.walls,m[0],m[1],NEAR),G.props])for(const b of list){
    if(b.h<=y+.45||b.base>y+4.05||b.haul&&b.haul===me.k)continue
    const cx=b.line?(b.minX+b.maxX)/2:b.x,cz=b.line?(b.minZ+b.maxZ)/2:b.z,r=b.line?Math.hypot(b.maxX-b.minX,b.maxZ-b.minZ)/2:Math.hypot(b.w,b.d)/2
    if(Math.hypot(cx-m[0],cz-m[1])>r+8)continue
    const at=inOne(b);if(!at)continue
    if(!b.thing)n++
    else if(speed>.6&&!flung.has(b)){flung.add(b);knock(b.thing,speed,Math.atan2(at[0]-cx,at[1]-cz),dt)}
  }
  for(const v of G.rides)if(v.id!==G.rideId&&Math.abs(v.x-m[0])<14&&Math.abs(v.z-m[1])<14)for(const f of H.feet){const q=H.along(s,...f);if(Math.hypot(v.x-q[0],v.z-q[1])<1.35){n++;break}}
  return n
}
function undo(){p.x=old.x;p.z=old.z;p.a=old.a;p.speed*=-.06;p.side=p.yaw=0;delete p.move}
const harm=(k,n)=>{if(n>0)harmed[k]+=n},rarely=s=>G.elapsed-stuckAt>s&&(stuckAt=G.elapsed,true)
function after(dt){
  const j=job();if(!j||!old||!(dt>0))return
  if(j.step==='hook')return hooking(j)
  if(!j.on||!t||!roadStep())return
  const v=old.speed,n=H.roll(t,p),q=place(),lost=Math.abs(v)-Math.abs(p.speed)
  // Against the dock: the rubber bumpers are met before the wall.
  if(p.speed<=0&&H.inYard(q,p.x,p.z,8)){
    const d=H.docking(q,j.bay,n)
    if(d.gap<.015&&d.gap>-1&&Math.abs(d.side)<2.2&&Math.abs(d.turn)<.6){
      const hard=Math.abs(v);if(hard>.02){touch={v:Math.max(hard,touch?.v||0),bay:j.bay};sound.thud(1+hard*2.4);if(hard>H.clean.v+.3&&rarely(2))toast('Tümps! Sild kannatas ära');harm('bump',H.bumpHarm(j.load,hard))}
      undo();p.speed=0;return tellHarm(j)
    }
    if(d.gap>1.5)touch=null
  }
  if(n.jam&&v<-.05){undo();if(rarely(3)){sound.clang(2);toast('Haagis on murdunud · sõida ette, siis läheb sirgeks')}harm('bump',.4*H.bumpHarm(j.load,1));return tellHarm(j)}
  const c=solidAt(n,Math.abs(v),dt)
  if(c>inIt){
    undo();p.speed=0
    if(Math.abs(v)>.25){sound.thud(1+Math.abs(v)*.8);harm('bump',H.bumpHarm(j.load,Math.min(9,Math.abs(v)*1.3)));if(rarely(2.5))toast('Haagis läks vastu · koorem '+state()+'%')}
    return tellHarm(j)
  }
  inIt=c;t=n;rolled+=Math.abs(p.speed)*dt
  // B2115: under a roof for longer than any bridge is wide: that was a tunnel.
  if(loads[j.load].shy&&!j.tunnel&&(roofAsk+=Math.abs(p.speed)*dt)>6){roofed=roofAt(p.x,p.z)>p.y+3.4?roofed+roofAsk:0;roofAsk=0;if(roofed>80){j.tunnel=true;send({tunnel:true})}}
  // A wall or a car stopped the lorry itself: in one step more than any brake does.
  if(lost>1.2)harm('bump',H.bumpHarm(j.load,lost))
  ax+=((p.speed-v)/dt-ax)*Math.min(1,dt*6);if(p.speed>1&&lost<1.2)harm('brake',H.brakeHarm(j.load,ax,dt))
  if(loads[j.load].slosh&&Math.abs(p.speed)>1.2){const g=ax/9.81;surge[1]+=dt*(-6*(surge[0]-g)-.8*surge[1]);surge[0]+=dt*surge[1];p.speed+=clamp((g-surge[0])*2.2,-1,1)*dt} // the milk runs to and fro and pushes the lorry
  const ache=o.ache;H.sway(o,j.load,p.speed,wrap(p.a-old.a)/dt,dt);harm('lean',o.ache-ache)
  if(o.lift>.25&&G.elapsed-creakAt>2.4){creakAt=G.elapsed;sound.rustle(.5);sound.clang(6);toast('Haagis tõuseb · aeglasemalt!')}
  if(o.fell){fallAt=G.elapsed;p.speed=0;delete p.move;sound.boom(8);sound.clang(0);j.step='over';j.lie=o.fell;look(0);harmed={bump:0,lean:0,brake:0};send({over:o.fell});toast('Läks külili · kutsu kraana')}
  tellHarm(j)
}
let roofed=0,roofAsk=0
const state=()=>{const j=job();return j?Math.max(0,Math.round(j.state-harmed.bump-harmed.lean-harmed.brake)):0}
function tellHarm(j){
  const sum=harmed.bump+harmed.lean+harmed.brake;if(sum<1||performance.now()-harmAt<700)return
  harmAt=performance.now();const k=Object.keys(harmed).reduce((a,b)=>harmed[b]>harmed[a]?b:a);send({harm:{k,n:Math.round(sum*10)/10}});j.state=Math.max(0,j.state-sum);harmed={bump:0,lean:0,brake:0}
  if(sum>=2.5&&rarely(1.5))toast(loud[k][j.load]+' · koorem '+Math.round(j.state)+'%')
  if(j.load==='lehmad')moo(sum)
}
// Backing under the trailer.
let gap=99
function hooking(j){
  const m=H.coupling(p,j.tr,p.speed),nearer=m.back<gap;gap=m.back
  if(m.how==='hit'&&nearer&&p.speed<0){undo();p.speed=0;gap=99;if(rarely(2.5)){sound.thud(3);sound.clang(1);toast('Kolks! Läks mööda · sõida ette ja proovi uuesti')}return}
  if(m.how==='under'&&!rubbed&&m.back<1.2){rubbed=true;sound.rustle(.6)}
  if(m.how==='free')rubbed=false
  if(m.how==='click'){const v=Math.abs(old.speed);p.speed=0;delete p.move;if(performance.now()-asked>600){asked=performance.now();send({click:{v}})}}
}
// The ferry carries the trailer with the lorry.
function ferried(a,b){if(!t||!job()?.on)return;const l=toLocal(a,t.x,t.z),q=onShip(b,l.u,l.v);t={...t,x:q.x,z:q.z,a:t.a+b.a-a.a}}
// The firm's yards and the way into them are asphalt to the wheels too.
const paved=()=>places.some(q=>Math.abs(q.x-p.x)<90&&Math.abs(q.z-p.z)<90&&H.inYard(q,p.x,p.z,5))
const tug={before,after,ferried,paved}

onFrame(221.8,()=>{
  const on=atWheel();G.tug=on?tug:null
  if(!on){if(view.cam)look(0);if(p.rig||p.burden||p.tuned){delete p.rig;delete p.burden;delete p.tuned}if(job())settled();return job()?undefined:seldom}
  settled();const j=job();if(mineOwn()?.kit.includes('mootor'))p.tuned=kits.mootor.power;else delete p.tuned
  if(j?.step==='hook'&&!shown&&me.n<3){shown=true;setTimeout(()=>atWheel()&&toast('Tagakaamera: vajuta G'),1200)}
  if(j?.on&&t){p.rig=[clamp(H.bendOf(t,p),-H.FOLD,H.FOLD),clamp(H.leanOf(o),-.8,.8),j.step==='over'?j.lie||1:0];p.burden=H.massOf(j.load)}else{delete p.rig;delete p.burden}
  if(j&&(j.on?roadStep():j.step==='hook'))G.tool=['Kaamera','Peegel','Vaade'][view.cam]
  else if(view.cam)look(0)
  if(j?.on&&p.speed<-.15&&G.elapsed-pipAt>.62){pipAt=G.elapsed;pip()}
  if(roadStep()&&p.speed>6&&!me.hitch)chat(j) // B2116: with somebody beside one, it is they who talk
})
// Something to hear on the way, now and then.
function chat(j){
  if(G.elapsed<radioAt)return
  radioAt=G.elapsed+70+Math.random()*50;radioN++
  if(j.load==='lehmad'&&radioN%2){moo(3);toast('Haagisest: „'+pick(cows)+'“')}else toast('Malle: „'+pick(radioN%3===1?said[j.load]:radio)+'“')
}
offer('KeyG',()=>atWheel()&&!!job()&&!G.cab?.on&&G.tool) // in the cab G looks to the mirrors (cab.js, B2114)
onKey(65.6,e=>{if(e.code!=='KeyG'||e.repeat||!atWheel()||!job()||job().on&&!roadStep())return;look((view.cam+1)%3);sound.tick();return true})

// ---- The trailers one sees: one's own, those of others on the road, those that stand.
function draw(dt){
  const l=[],mine=job();let near=0,key=''
  if(mine&&!others.has(me.k))others.set(me.k,{rec:{k:me.k,load:mine.load,...mine.tr,step:mine.step,lie:0},s:null,art:null})
  for(const [k,q] of others){
    const own=k===me?.k&&!!mine,r=q.rec,step=own?mine.step:r.step;let s=null,lean=0,lie=r.lie||0,driver=null,v=0,wheel=0
    if(own){
      s=mine.on&&t?t:mine.tr;lie=mine.step==='over'?mine.lie||r.lie||1:0
      if(mine.on&&atWheel()){driver=p;v=p.speed||0;lean=H.leanOf(o)}
    }else if(r.by&&r.by!==net.id){
      const u=w.others.find(u=>u.id===r.by),a=u&&G.actors.get(r.by)
      if(a&&u.ride==='Rig'){
        const at={x:a.position.x,z:a.position.z,a:a.rotation.y},b=u.rig?.[0]??0
        s=q.s?H.roll(q.s,at):{...H.straight(at),a:at.a+b};s.a+=wrap(at.a+b-s.a)*Math.min(1,dt*.8)
        lean=q.lean=(q.lean||0)+((u.rig?.[1]||0)-(q.lean||0))*Math.min(1,dt*6);lie=u.rig?.[2]||0;driver=u;v=u.speed||0
      }else s=q.s||r
    }else s=r
    q.s=s;const m=H.along(s,5.5),d=Math.hypot(camera.position.x-m[0],camera.position.z-m[1])
    if(d>(G.bino?900:320)||p.room!=='city'||w.game){if(q.art){q.art.drop();q.art=null}continue}
    const parked=step==='hook'||step==='dock',legsUp=step==='legs'&&own?taps/4:parked||step==='hoses'||step==='legs'?0:1
    if(!q.art||q.load!==r.load){q.art?.drop();q.load=r.load;q.art=trailer(outside,loads[r.load].body);q.roll=0;q.legs=legsUp}
    near++
    const y=floor(s.x,s.z,driver?driver.y+1:undefined),b=H.along(s,H.T.reach),back=floor(b[0],b[1],y+1.5)
    q.legs+=clamp(legsUp-q.legs,-dt*1.2,dt*1.2);q.roll+=v*dt
    q.art.g.position.set(s.x,y,s.z);q.art.g.rotation.set(clamp(Math.atan2(y-back,H.T.reach),-.3,.3),s.a,0)
    const lit=(step==='road'||step==='over')&&!!driver,blink=lit&&Math.abs(v)<12&&G.elapsed%.8<.42,seq=own&&lampsAt!==null?Math.floor((G.elapsed-lampsAt)/.45):-1
    if(driver)wheel=driver.steer||0
    let fall=1;if(own&&lie)fall=Math.min(1,((G.elapsed-fallAt)/.8)**2)
    if(own&&crane){lie=mine.lie||r.lie||1;fall=1-Math.min(1,(G.elapsed-crane.from)/2.2);if(fall<=0){crane=null;lie=mine.lie=0;sound.thud(3)}}
    q.art.set({legs:q.legs,hoses:own&&step==='hoses'?taps:parked||step==='hoses'?0:3,red:seq<0?lit:seq===0||seq>3,left:seq<0?driver===p&&G.cab?.side?G.cab.lit&&G.cab.side>0:blink&&wheel>.35:seq===1||seq>3,right:seq<0?driver===p&&G.cab?.side?G.cab.lit&&G.cab.side<0:blink&&wheel<-.35:seq===2||seq>3,white:seq<0?lit&&v<-.1:seq===3,lean,lie,fall,roll:q.roll})
    if(driver&&(lie||lean))tilt(G.actors.get(driver===p?'me':driver.id),lean,lie,fall)
    if(driver){if(d<90)G.trailers.push({id:'haul'+k,mine:driver===p,box:boxOf('Rig',s),pieces:pieces('Rig',s,y+.08)})}
    else{const front=own&&step==='hook'?2.5:H.T.from,at=H.along(s,(front+H.TAIL)/2);l.push({...slab(at[0],at[1],lie?3.9:H.T.wide,H.TAIL-front,y+(lie?2.6:H.T.high),s.a),haul:k});key+=k+':'+at[0].toFixed(1)+at[1].toFixed(1)+front+lie+';'}
  }
  if(key!==solids){solids=key;setExtras('haul-trailers',l)}
  return near
}
// A lorry leans with its trailer, and lies beside it once both have gone over.
function tilt(a,lean,lie,fall){
  if(!a)return
  if(!lie){a.rotation.z+=lean*.4;return}
  const g=-lie*1.45*fall,x=lie*1.2,dx=x-x*Math.cos(g);a.rotation.z=g;a.position.x+=Math.cos(a.rotation.y)*dx;a.position.z-=Math.sin(a.rotation.y)*dx;a.position.y-=x*Math.sin(g)
}
onFrame(474.2,dt=>{if(!others.size&&!job()||!draw(dt)&&!job())return seldom})

// ---- The words over the small map, and the lit bay one has to reach.
const km=m=>m>=9950?Math.round(m/1000)+' km':m>=950?(m/1000).toFixed(1).replace('.',',')+' km':Math.round(m/50)*50+' m',small=s=>s[0].toLowerCase()+s.slice(1)
let line='',lineAt=0
export function status(){
  const now=performance.now();if(now<lineAt)return line;lineAt=now+180
  const j=job(),driving=atWheel();if(!j)return line=driving?'Võta uus vedu telefonist või veofirma laualt':''
  if(j.step==='hook')return line=driving?H.hookHint(H.coupling(p,j.tr,p.speed)):distance(me.lorry||place())>150?'Sõida haagise järele, see ootab '+byId[j.from].at:'Istu rekkasse ja tagurda haagise alla'
  if(j.step==='hoses')return line=driving?'Tule rekkast välja ja ühenda voolikud':'Ühenda voolikud kabiini taga · '+taps+'/3'
  if(j.step==='legs')return line='Keri tugijalad üles · '+taps+'/4'
  if(j.step==='lamps')return line='Vaata haagise taga tuled üle'
  if(j.step==='over')return line='Kutsu kraana, rekka on külili'
  if(!driving)return line='Istu rekkasse ja vii koorem kohale: '+place().town
  const q=place(),d=distance(q)
  if(H.inYard(q,p.x,p.z,3)&&t){const h=H.dockHint(H.docking(q,j.bay,t));return line='Tagurda silla '+(j.bay+1)+' ette · '+(h==='Kohal'?'kohal, peatu':small(h))}
  if(d<110)return line='Keera hoovi, sinu laadimissild on '+(j.bay+1)
  if(me.life)return line=lifeWords[me.life.id].see
  const n=next();return line=(n.sea?'Vii koorem praamile: '+n.name+' · '+km(distance(n)):'Vii koorem: '+q.town+' · '+km(d))+' · terve '+state()+'%'
}
onFrame(302.92,()=>{
  const j=job();if(!j&&!atWheel()){bayMark(null);return seldom}
  const q=roadStep()&&place();bayMark(q&&Math.hypot(q.x-p.x,q.z-p.z)<130?q:null,j?.bay)
  if(w.game||p.room!=='city')return
  const s=status();if(s&&!G.objective)G.goal('vedu',s)
  // The skip is told of once a haul, when it can be had.
  if(!hinted&&canSkip()){hinted=true;toast(me.n<3?'Kiirkeri: vajuta K · ise lõpuni sõites saad rohkem':'Kiirkeri on valmis · K')}
})
let since={k:'',from:0}
export function canSkip(){
  const j=job();if(!j||j.step!=='road'||!atWheel()||G.sailing||me.life)return false // B2116: not past what is on the road
  const k=j.load+j.to+j.crossed+j.skipped;if(since.k!==k)since={k,from:rolled-j.since};since.from=Math.min(since.from,rolled-j.since)
  const s=spotOf(j.from,j.to,!!j.ferry&&onIsland(p)===!!place().island);return !!s&&distance(s)>700&&H.maySkip({rolledSince:rolled-since.from-25,left:distance(s)+2000})
}
offer('KeyK',()=>canSkip()&&'Kiirkeri linna lähedale')
export const skip=()=>once({skip:true})
onKey(44.9,e=>{if(e.code==='KeyK'&&!e.repeat&&canSkip()){skip();return true}})

// ---- What E does.
function tap(most,what){
  if(performance.now()-tapAt<260)return;tapAt=performance.now();taps++
  if(what==='hoses'){sound.tick();sound.rustle(.18)}else sound.clang(4)
  if(taps>=most){asked=0;once({hand:what})}
}
function lampTest(){if(lampsAt!==null)return;lampsAt=G.elapsed;sound.tick();setTimeout(()=>{if(job()?.step==='lamps'){asked=0;once({hand:'lamps'})}lampsAt=null},2500)}
const deliver=()=>{asked=0;once({dock:{v:touch?.bay===job().bay?touch.v:0}})}
onPrompt(76.37,()=>{
  const j=job();if(!j||!atWheel()||p.seat)return false
  if(j.step==='over')return G.elapsed-fallAt>4.2&&ask('E','Kutsu kraana',()=>once({crane:true}))
  if(j.step==='road'&&t&&Math.abs(p.speed||0)<.4&&H.docked(H.docking(place(),j.bay,t)))return ask('E','Anna koorem üle',deliver)
  return false
})
onPrompt(77.87,()=>{
  if(!me&&!dispatcher()&&!deskNear()||!onFoot())return false
  const j=job(),by=(q,r)=>Math.hypot(q[0]-p.x,q[1]-p.z)<r
  if(j?.on&&t){
    if(j.step==='hoses'&&by(H.along(t,-.6),3.2))return ask('E',['Ühenda punane voolik','Ühenda sinine voolik','Ühenda elektrijuhe'][taps]||'Ühenda',()=>tap(3,'hoses'))
    if(j.step==='legs'&&by(H.along(t,1.6),3.4))return ask('E','Keri tugijalgu',()=>tap(4,'legs'))
    if(j.step==='lamps'&&by(H.tailOf(t),3.2))return ask('E',lampsAt!==null?'Tuled …':'Vaata tuled üle',lampTest)
  }
  const d=dispatcher();if(d&&distance(d.g.position)<2.6)return ask('E','Räägi · Malle',()=>talk(d))
  if(!j&&deskNear())return ask('E','Vaata veokuulutusi',open)
  return false
})
export function open(){ // the app: haul-app.js
  if(!phoneApp.open)phoneApp.toggle?.();phoneApp.use('veod')}
function talk(d){
  releaseMouse();const j=job(),n=me?.n||0
  ui.choose(H.firm.who,j?'„Haagis ootab ja kell ootab. Mina ootan ka, aga mul on kohv.“':n?'„Tere jälle! Kohale jõudnud '+n+', puhtalt pargitud '+me.clean+'. Mida täna veame?“':'„Tere! Mul on rekkaid rohkem kui juhte. Haagis külge, koorem kohale, raha kätte. Proovid?“',
    [[j?'Vaatan vedu':'Näita vedusid',open],['Teine kord',()=>{}]],{who:d.g})
}

// ---- The book of jobs, a new connection, the start.
quits(()=>job()?.on&&!w.game&&!atWheel()?'Töö: Rekkajuht':'')
track('vedu',{
  at:()=>({...askAt(places[0]),label:places[0].name}),
  step(){
    const j=job();if(!j)return {i:0,at:{...askAt(places[0]),label:places[0].name}}
    if(j.step==='hook')return {i:1,at:{x:j.tr.x,z:j.tr.z,label:'Haagis'}}
    if(!roadStep())return {i:2,at:null,text:status()}
    const q=next();return {i:3,at:{x:q.x,z:q.z,label:q.name}}
  },
  stop(){if(job())send({quit:true})}
})
let looked=''
onFrame(304.64,()=>{
  if(net.online&&looked!==net.id){looked=net.id;send({look:true})}
  return seldom
})
onSetup(()=>{net.onHaul=receive})
testApi({haul:{H,places,byId,roads,receive,send,others,view,get me(){return me},get trailer(){return t},set trailer(v){t=v},get sway(){return o},get touch(){return touch},get last(){return last},get inIt(){return inIt},land:h=>land(h,'skip'),status:()=>{lineAt=0;return status()},look,canSkip,state,open,atWheel,isHaul,hauling,askAt,deskAt,prompt:()=>G.action?.label}})
