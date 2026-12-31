// B2104: the zoo alive (zoo-place.js: where, zoo-build.js: what stands there, zoo-rules.js: the rules, zoo-people.js: who works and visits):
// the animals in their enclosures, the feedings, the gate and the till, the inspector for who has no ticket, the way out for who has got in
// with the animals, the stolen bucket and the plan. Only while one is near; the ticket, the boards read and the bucket are the server's
// (server/zoo.mjs); where an animal is and what it does is the town clock's, the same for everybody.
import {group,box,cyl,orb,sign,bake,dispose} from './art.js'
import * as A from './zoo-art.js'
import * as Z from './zoo-place.js'
import * as R from './zoo-rules.js'
import * as Talk from './zoo-talk.js'
import * as People from './zoo-people.js'
import * as Plan from './zoo-plan.js'
import './zoo-build.js'
import {call,voices} from './zoo-voices.js'
import {watch as noticed,step as notice,guard} from './vabaohu-rules.js'
import {follow} from './mission-starts.js'
import {track} from './job-registry.js'
import {setExtras,slab} from './props-rules.js'
import {now as calendar} from './season.js'
import {level} from './nature-watch.js'
import {toast,mapMarks} from './hud.js'
import {puff} from './puffs.js'
import {isDown} from './folk.js'
import * as sound from './sound.js'
import {releaseMouse} from './input.js'
import {G,onFrame,onPrompt,onSetup,testApi,ask,p,w,net,ui,stats,outside,town,distance,floor,down,everybody,seldom,afar} from './game.js'

mapMarks.push({x:Z.pin.x,z:Z.pin.z,color:0x3d5a45,icon:'Z',label:'Tallinna loomaaed'})
let view=null,owner,set=null,watch=noticed(),goal='',said='',pinned=null
const time=()=>R.minutesAt(net.now(),net.epoch)+(view?.shift||0),season=()=>view?.season||calendar.season
const valid=()=>!!view&&view.ticket>net.now()
const send=o=>net.send({zoo:o})
const free=()=>p.room==='city'&&!w.game&&!p.seat&&!p.carry&&!p.ride&&!down()&&!G.passenger
const show=(title,body,answers,how)=>{releaseMouse();said=body;return ui.choose(title,body,answers,how)}
const turned=(from,to,k)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*k
const nameOf=q=>R.main(q).name
// ---- What the server answers.
onSetup(()=>{net.onZoo=m=>{
  if(m.view)view=m.view
  if(m.error)return void toast(m.error)
  if(m.got==='ticket'){sound.clang();toast('Pilet · €'+m.cost+' · plaan on kaasas');const o=People.here.get('priidik');if(set?.guard&&o)People.say(o,Talk.inspector.paid);home()}
  if(m.got==='sign'){sound.tick();if(m.n<m.of)return;toast(m.pay?'Kõik sildid loetud · +€'+m.pay:'Kõik sildid loetud');sound.ping()}
  if(m.got==='asked'){sound.ping();lead()}
  if(m.got==='wrong'){sound.thud(.5);show(nameOf(thief()),Talk.wrong[Math.floor(G.elapsed)%Talk.wrong.length],[['Proovin uuesti',swap],['Mõtlen veel',()=>{}]],{here:true})}
  if(m.got==='found'){sound.ping();toast('Ämber on käes · vii see Taimole');lead()}
  if(m.got==='back'){sound.ping();w.destination=null;show(Talk.names.taimo,Talk.taimo.back,[['Aitäh · €'+m.pay,()=>{}]],{who:People.here.get('taimo')?.g})}
}})
function know(){const name=(p.name||'')+(net.id||'');if(owner===name&&view)return;if(owner===name&&G.elapsed<(set?.asked||0))return;owner=name;if(set)set.asked=G.elapsed+4;send({o:'view'})}
// ---- The animals: one mesh each, made when one comes near their enclosure.
const live=new Map(),near=150,gone=190 // enclosure id -> {q, list}
const ground=(x,z)=>town.height(x,z)
function arrive(q){
  const o={q,list:[],call:2+Math.random()*8};q.kinds.forEach((k,i)=>{const m=A.creature(outside,k,R.sizeOf(q,i));m.rotation.order='YXZ';m.visible=false;m.userData.i=i;o.list.push(m)});live.set(q.id,o)
}
function leave(o){for(const m of o.list)m.removeFromParent();live.delete(o.q.id)}
// Who stands nearest and is close enough to be looked at.
function watcher(x,z,far){let best=null,b=far;for(const q of everybody())if(!q.room||q.room==='city'){const d=Math.hypot(q.x-x,q.z-z);if(d<b){b=d;best=q}}return best}
function pose(m,o,dt,kind,size){
  const u=m.userData
  if(o.pose==='walk'){const d=u.px==null?0:Math.hypot(o.x-u.px,o.z-u.pz);if(d<2)u.went+=d;u.px=o.x;u.pz=o.z;u.pose('walk',u.went/A.stride(kind,size)*u.rounds.walk);return o.a}
  u.px=o.x;u.pz=o.z
  // It lifts its head at a visitor; one that eats, lies or swims has better to do.
  if(o.pose==='stand'||o.pose==='look'){
    if((u.ask=(u.ask||0)-dt)<0){u.ask=.4;u.seen=watcher(o.x,o.z,14)}
    if(u.seen){const b=Math.atan2(-(u.seen.x-o.x),-(u.seen.z-o.z)),side=Math.atan2(Math.sin(b-u.turn),Math.cos(b-u.turn));if(Math.abs(side)<.3)u.pose('stand');else u.pose('look',side>0?1:0);return Math.abs(side)>.9?b:u.turn}
  }
  u.pose(o.pose,o.i);return o.a
}
function place(e,t,s,dt){
  const ease=1-Math.exp(-dt*4)
  for(const m of e.list){
    const u=m.userData,kind=e.q.kinds[u.i],o=R.where(e.q,u.i,t,s),size=m.scale.x;m.visible=!o.hidden;if(o.hidden){u.y=null;continue}
    const y=o.wet?level(o.x,o.z)-.02:R.standsOn(e.q,o.x,o.z,ground),jump=u.y!=null&&Math.abs(y-u.y)>.25
    // Up to a ledge or down from it in a hop.
    if(jump&&!u.hop)u.hop={from:u.y,t:0};u.y??=y
    if(u.hop){u.hop.t+=dt*2.6;const k=Math.min(1,u.hop.t);u.y=u.hop.from+(y-u.hop.from)*k+Math.sin(k*Math.PI)*.35;if(k>=1)u.hop=null}else u.y+=(y-u.y)*Math.min(1,dt*12)
    u.turn??=o.a;const a=pose(m,o,dt,kind,size);u.turn=turned(u.turn,a,ease)
    m.position.set(o.x,u.y,o.z);m.rotation.y=u.turn
    let tilt=0;if(!o.wet&&!o.climb&&!u.hop){const l=R.kinds[kind].reach*.5,c=Math.cos(u.turn),q=Math.sin(u.turn);tilt=Math.atan2(ground(o.x-q*l,o.z-c*l)-ground(o.x+q*l,o.z+c*l),2*l)}
    u.tilt=turned(u.tilt||0,o.wet?Math.sin(G.elapsed*1.3+u.i)*.03:tilt,ease);m.rotation.x=u.tilt
  }
  if((e.call-=dt)<0){const v=voices[e.q.kinds[0]];e.call=(v?.every||30)*(.7+Math.random()*.7);const m=e.list.find(m=>m.visible);if(v&&m)call(e.q.kinds[0],m.position.x,m.position.z)}
}
const birds=[]
function peacocks(t,s,dt){
  R.peacocks.forEach((q,j)=>{
    const o=R.peacockAt(j,t,s);let m=birds[j];const d=o?distance(o):1e9
    if(!m){if(d<110)m=birds[j]=A.creature(outside,'paabulind');else return}else if(d>140){m.removeFromParent();birds[j]=null;return}
    const u=m.userData;u.turn=turned(u.turn??o.a,o.a,1-Math.exp(-dt*5));m.position.set(o.x,floor(o.x,o.z),o.z);m.rotation.y=u.turn
    if(o.pose==='walk')pose(m,o,dt,'paabulind',1);else u.pose(o.pose,o.i)
    if((u.call=(u.call??9)-dt)<0){u.call=voices.paabulind.every*(.7+Math.random());call('paabulind',o.x,o.z)}
  })
}
// ---- Feedings: the food on the ground, the loudspeaker, and what an elephant does with water.
let heap=null
function feed(dt,t){
  const r=People.round
  if(heap&&heap.id!==r?.q.id){dispose(heap.g);heap=null}
  if(!r)return
  const e=r.q.edge;if(!heap){const c=People.food(R.main(r.q).menu),n=r.q.kinds.length,g=group(outside);for(let k=0;k<n;k++)for(let i=0;i<4;i++){const u=(k-(n-1)/2)*1.1,x=e.x-e.nx*1.1-e.nz*u+(i%2-.5)*.24,z=e.z-e.nz*1.1+e.nx*u+((i>>1)-.5)*.24;orb(g,c,x,ground(x,z)+.09,z,.24,.18,.24)}bake(g,'zoo-heap-'+r.q.id);heap={id:r.q.id,g,wet:0}}
  if(r.q.id==='elevant'&&r.m<14&&distance(e)<70){
    const m=live.get('elevant')?.list[0];if(!m?.visible||(heap.wet-=dt)>0)return
    heap.wet=.09;const a=m.rotation.y,x=m.position.x-Math.sin(a)*2.2,z=m.position.z-Math.cos(a)*2.2;puff('spray',x,m.position.y+3.2,z,-Math.sin(a)*4.5,-Math.cos(a)*4.5,1)
    if(!heap.told&&distance({x:e.x+e.nx*2,z:e.z+e.nz*2})<4.5&&!p.ride){heap.told=true;sound.rustle(.8);toast('Elevant tegi sulle dušši. See oli kompliment.')}
  }
}
let spoken=''
function speaker(t){
  if(!Z.inside(p.x,p.z))return
  // The nearest of those fed at this hour.
  let q=null;for(const f of R.feedings){const m=R.timeOf(t)-f.m,e=Z.enclosure(f.id);if(m>-6&&m<8&&(!q||distance(e.sign)<distance(q.sign)))q=e}
  const key=q&&R.dayOf(t)+'·'+q.feed;if(!q||spoken===key)return
  spoken=key;const d=Math.round(distance(q.sign)/10)*10;toast('Kell '+q.feed+' süüakse · '+nameOf(q)+(d>20?' · '+d+' m':''))
}
// ---- The gate: two leaves of bars, shut out of hours.
function gates(open,now=false){
  const g=Z.gate,y=floor(g.x,g.z)
  if(!set.leaves){set.leaves=[-1,1].map(e=>{const o=group(outside,g.x+e*(g.w/2-.35),y,g.z);for(let i=0;i<12;i++)cyl(o,0x3d5a45,-e*(.16+i*.275),1.1,0,.045,2.1,.045);for(const h of [.18,1.15,2.1])box(o,0x3d5a45,-e*1.67,h,0,3.3,.07,.07);bake(o,'zoo-gate'+e);return o});set.swing=open?1:0;set.shut=null}
  set.swing+=((open?1:0)-set.swing)*(now?1:.05);set.leaves.forEach((o,i)=>{o.rotation.y=(i?-1:1)*-1.5*set.swing})
  if(set.shut!==!open){set.shut=!open;setExtras('zoo-gate',open?[-1,1].map(e=>slab(g.x+e*(g.w/2-.3),g.z+1.7,.16,3.3,y+2.2)):[slab(g.x,g.z,g.w-.6,.2,y+2.2)])}
}
// ---- The ticket.
function till(){
  const o=People.cashier(),who={who:o||{...Z.till.at}}
  if(!R.isOpen(time(),season()))return show('Kassa','„Avame kell '+R.hours(season())[0]+'. Loomad magavad, kassa magab, mine sina ka.“',[['Head ööd',()=>{}]],{who:{...Z.till.at}})
  if(valid())return show(Talk.names.leida,'„Sul on pilet olemas. Paabulind juba teab.“',[['Vaata plaani',plan],['Aitäh',()=>{}]],who)
  show(Talk.names.leida,'„Üks inimene? Loomad on homo sapiens\'ist täna juba väsinud, aga sina meeldid mulle. Plaan on hinna sees.“',[['Osta pilet · €'+R.ticket.price,()=>send({o:'ticket'})],['Kes siin elab?',()=>{said='„Üksteist liiki ja kolm paabulindu. Kell 12 söövad elevandid, võta vihmavari.“';show(Talk.names.leida,said,[['Osta pilet · €'+R.ticket.price,()=>send({o:'ticket'})],['Tulen hiljem',()=>{}]],who)}],['Vaatan enne aeda',()=>toast('Kassa vaatab ka. Priidik samuti.')]],who)
}
// ---- Who walks about without one: the loudspeaker first, then Priidik on foot.
function home(){if(!set)return;set.guard=null;People.sendOff()}
function out(){const g=Z.gate;w.warp(g.x+.5,g.z-4.5,0);p.y=floor(p.x,p.z);G.vy=0;net.update?.()}
function caught(){
  const cost=R.ticket.late,o=People.here.get('priidik'),poor=stats.money<cost;sound.whistle(4);set.met=true
  const leaves=()=>{home();out();toast('Oled väravas tagasi · pilet on kassas €'+R.ticket.price)}
  show(Talk.names.priidik,poor?Talk.inspector.broke:Talk.inspector.ask,[...poor?[]:[['Osta pilet · €'+cost,()=>send({o:'ticket'})]],['Lähen välja',leaves]],{who:o?.g,sudden:true})
}
function nearest(){let best=null,b=1e9;for(const q of Z.enclosures){const d=distance(q.centre);if(d<b){b=d;best=q}}return best}
function inspect(dt,t,s){
  const without=!!view&&!valid()&&R.needs(p.x,p.z),open=R.isOpen(t,s)
  if(!open){
    if(set.guard)home()
    if(without&&G.elapsed>(set.night||0)){set.night=G.elapsed+90;if((set.dark=(set.dark||0)+dt)>0)toast('Valjuhääldi: loomaaed on suletud. Loomad magavad, paabulinnud mitte.')}
    return
  }
  const o=People.here.get('priidik'),r=notice(watch,dt,{inside:without,ticket:valid(),foot:free()&&!ui.modal&&!w.trip?.riding&&!Z.insideOf(p.x,p.z),d:set.guard&&o?distance(o.g.position):99})
  // A word from the loudspeaker while he is on his way.
  if(without&&watch.t>R.patience-8&&!watch.on&&!set.spoke){set.spoke=true;toast('Valjuhääldi: '+R.announce[0])}
  if(!without)set.spoke=false
  if(r==='come'){
    const a=(p.a||0)+Math.PI*(1+(Math.random()-.5)*.5),x=p.x-Math.sin(a)*guard.from,z=p.z-Math.cos(a)*guard.from;set.guard=People.fetch(x,z);set.shout=0;sound.whistle(guard.from);toast('Valjuhääldi: '+R.announce[1].replace('%s','»'+nameOf(nearest())+'«'))
  }
  if(r==='caught')caught()
  if(r==='lost'){const o=People.here.get('priidik');if(o)People.say(o,Talk.inspector.lost);set.guard=null;set.off=G.elapsed+4}
  if(set.off&&G.elapsed>set.off&&!set.guard){set.off=0;People.sendOff()}
  if(set.guard&&!ui.modal){const o=People.chase(dt,p,guard.speed);if(o&&G.elapsed>set.shout){set.shout=G.elapsed+7;People.say(o,Talk.inspector.come,3)}}
}
// ---- In with the animals: everybody reads who the new one is, and the keeper's door is the way out.
let notes=new Map()
function boards(){
  const now=new Set();for(const q of everybody())if((!q.room||q.room==='city')){const e=Z.insideOf(q.x,q.z);if(e&&(q.y??0)<ground(q.x,q.z)+6)now.add(e.id)}
  for(const [id,g] of notes)if(!now.has(id)){dispose(g);notes.delete(id)}
  for(const id of now)if(!notes.has(id)){const s=Z.enclosure(id).sign,g=group(outside,s.x,floor(s.x,s.z),s.z,s.a);box(g,0xf6efdc,0,1.3,.05,1.78,.88,.02);sign(g,R.human.name.toUpperCase(),0,1.5,.066,1.68,.34,'#f6efdc','#a3242a');sign(g,R.human.latin+' · süüa igal ajal',0,1.12,.066,1.6,.2,'#f6efdc','#7a4a20');notes.set(id,g)}
}
function release(q,led){
  const k=q.keeper,e=q.edge;w.warp(k.x+e.nx*1.3,k.z+e.nz*1.3,Math.atan2(e.nx,e.nz));p.y=floor(p.x,p.z);G.vy=0;net.update?.();sound.clang();set.with=null
  toast(led?'Talitaja tõi su uksest välja. '+nameOf(q)+' jäi kurvaks.':'Said välja. '+nameOf(q)+' vaatab sulle järele.')
}
function among(dt){
  const q=Z.insideOf(p.x,p.z),is=q&&p.room==='city'&&!w.game&&p.y<ground(p.x,p.z)+6
  if(!is){set.with=null;return}
  if(set.with?.q!==q){set.with={q,t:0};toast('Valjuhääldi: '+R.main(q).inside)}
  if(down()||ui.modal)return
  const o=set.with;o.t+=dt;if(!G.objective)G.goal('loomaaed','Oota, talitaja laseb su aedikust välja · '+Math.max(0,Math.ceil(R.rescue-o.t))+' s')
  if(o.t>R.rescue)release(q,true)
}
// ---- The plan and the way.
function plan(){Plan.open({signs:view?.signs||[],goal,T:time(),season:season(),go:head,stop(){lose();toast('Teejuhatus lõpetatud')}})}
const guide=(name,x,z,kind='place')=>{if(w.trip?.choose)w.trip.choose({kind,name,x,z,reach:5});else w.destination={x,z}}
function head(id){const q=Z.enclosure(id);if(!q)return;goal=id;const a=q.at(0,2.2);guide(nameOf(q),a.x,a.z);toast('Tee kohani · '+nameOf(q))}
function lose(){const q=Z.enclosure(goal);goal='';const g=w.trip?.goal;if(q&&g&&Math.hypot(g.x-q.edge.x,g.z-q.edge.z)<5)w.trip.letGo(g);w.destination=null}
// ---- The bucket.
const thief=()=>Z.enclosure(R.thief(time()))
let bucket=null
function pail(){
  const want=view?.bucket==='asked'&&set?thief():null
  if(bucket&&bucket.q!==want){dispose(bucket.g);bucket=null}
  if(!want||bucket||distance(want.sign)>120)return
  const a=R.bucketAt(want.id),g=group(outside,a.x,ground(a.x,a.z),a.z);cyl(g,0xb0413a,0,.19,0,.34,.38,.26);cyl(g,0x14110f,0,.385,0,.30,.01,.30);const h=cyl(g,0xaab2b4,0,.42,.17,.015,.34,.015);h.rotation.z=Math.PI/2;bake(g,'zoo-bucket');bucket={q:want,g}
}
const lead=()=>{goal='';if(view?.bucket==='found')guide('Ämber · '+Talk.names.taimo,Z.base.x,Z.base.z+1.4,'job')}
function taimo(){
  const who={who:People.here.get('taimo')?.g},b=view?.bucket,t=time(),title=Talk.names.taimo
  if(b==='found')return send({o:'back'})
  if(b==='back')return show(title,Talk.taimo.done,[['Vaata plaani',plan],['Head päeva',()=>{}]],who)
  const clue=i=>show(title,R.clues[R.thief(t)][i],[...i?[]:[['Mida sa veel nägid?',()=>clue(1)]],['Mida keegi sööb?',menu],['Lähen otsima',()=>{}]],who)
  const menu=()=>show(title,'„'+R.thieves.map(id=>nameOf(Z.enclosure(id))+' – '+R.main(Z.enclosure(id)).menu).join(', ')+'.“',[['Mida sa nägid?',()=>clue(0)],['Selge',()=>{}]],who)
  if(b==='asked')return show(title,Talk.taimo.busy,[['Mida sa nägid?',()=>clue(0)],['Mida keegi sööb?',menu],['Lähen otsima',()=>{}]],who)
  show(title,Talk.taimo.ask,[['Otsin ämbri üles · +€'+R.reward.bucket,()=>{send({o:'ask'});clue(0)}],['Mis siin süüakse?',()=>show(title,Talk.taimo.hello[Math.floor(G.elapsed/9)%3],[['Räägi ämbrist',taimo],['Head isu',()=>{}]],who)],['Ei täna',()=>{}]],who)
}
function swap(){show(nameOf(thief()),'Ämber on aia ääres ja omanik istub selle kõrval. Mida pakud vastu?',[...R.menus.map(m=>[m[0].toUpperCase()+m.slice(1),()=>send({o:'swap',menu:m})]),['Mitte midagi',()=>{}]],{here:true})}
// ---- Every frame while one is near.
function build(){set={swing:0};know()}
function drop(){if(!set)return;for(const o of [...live.values()])leave(o);birds.forEach((m,j)=>{m?.removeFromParent();birds[j]=null});if(heap){dispose(heap.g);heap=null}if(bucket){dispose(bucket.g);bucket=null}for(const g of notes.values())dispose(g);notes.clear();for(const o of set.leaves||[])dispose(o);setExtras('zoo-gate',[]);People.empty();set=null}
let check=9,spot=null
onFrame(493.86,dt=>{
  if(p.room!=='city'||w.game){drop();return seldom}
  const d=distance(Z.centre);if(!set){if(d>Z.reach||!town.current(p.x,p.z)?.built)return afar(d,Z.reach);build()}else if(d>Z.reach+100)return drop()
  dt=Math.min(dt,.1);const t=time(),s=season()
  if((check+=dt)>.5){
    check=0;know()
    for(const q of Z.enclosures){
      const o=live.get(q.id),e=Math.max(0,distance(q.centre)-q.r)
      if(!o&&e<near&&town.current(q.centre.x,q.centre.z)?.built){if(A.loaded())arrive(q);else A.load();break}
      if(o&&e>gone)leave(o)
    }
    boards();pail();speaker(t)
    // A board one comes up to is read.
    if(!p.ride&&!down()){let at=null,b=4.2;for(const q of Z.enclosures){const e=distance(q.sign);if(e<b){b=e;at=q}}
      if(at&&at.id!==spot){spot=at.id;const k=R.main(at),first=view&&!view.signs.includes(at.id);toast(k.name+' · '+k.sign+(first?' ('+(view.signs.length+1)+'/'+Z.enclosures.length+')':''));if(first)send({o:'sign',id:at.id});if(goal===at.id)lose()}
      else if(!at)spot=null}
  }
  for(const o of live.values())place(o,t,s,dt)
  if(A.loaded())peacocks(t,s,dt)
  People.crowd(dt,t,s);feed(dt,t)
  const open=R.isOpen(t,s),far=distance(Z.gate);People.till(open)
  if(far<190&&town.current(Z.gate.x,Z.gate.z)?.built)gates(open);else if(set.leaves&&far>230){for(const o of set.leaves)dispose(o);set.leaves=null;setExtras('zoo-gate',[])}
  among(dt);inspect(dt,t,s)
  if(!G.objective&&view?.bucket==='asked'&&Z.inside(p.x,p.z))G.goal('loomaaed','Leia aedikust talitaja Taimo punane ämber')
  else if(!G.objective&&view?.bucket==='found')G.goal('loomaaed','Vii ämber talitaja Taimole köögi juurde')
})
// ---- E. Out of an enclosure before everything else there; doors and people before the walls they stand at.
onPrompt(3.4,()=>!!set?.with&&free()&&ask('E','Mine talitaja uksest välja',()=>release(set.with.q,false)))
onPrompt(165.6,()=>{
  if(!set||!free())return false
  if(distance(Z.till.at)<2.4)return ask('E',valid()||!R.isOpen(time(),season())?'Kassa':'Osta pilet · €'+R.ticket.price,till)
  if(distance(Z.machine.at)<2.2)return ask('E',valid()?'Pilet on olemas':'Osta pilet · €'+R.ticket.price,()=>valid()?plan():send({o:'ticket'}))
  if(view?.bucket==='asked'){const q=thief();if(distance(q.sign)<4||distance(q.at(.9,1))<3)return ask('E','Vaheta ämber toidu vastu',swap)}
  const o=People.here.get('taimo');if(o&&!isDown(o.g)&&distance(o.g.position)<3)return ask('E','Räägi · '+Talk.names.taimo,taimo)
  for(const b of Z.boards)if(distance(b)<3)return ask('E','Vaata loomaaia plaani',plan)
  return false
})
onPrompt(227.43,()=>{
  if(!set||!free())return false
  return !!spot&&valid()&&ask('E','Vaata plaani',plan,true)
})
track('loomaaed',{step(){const b=view?.bucket;return b==='asked'?{i:1}:b==='found'?{i:2,at:{x:Z.base.x,z:Z.base.z}}:null},stop(){toast('Ämber jääb tänaseks vargale');w.destination=null}})
follow('loomaaed',{done:()=>view?.bucket==='back'})
testApi({zoo:{get view(){return view},get set(){return set},get said(){return said},get goal(){return goal},get spot(){return spot},get watch(){return watch},get heap(){return heap},get bucket(){return bucket},notes,live,birds,here:People.here,Z,R,time,season,send,plan,till,taimo,swap,head,release,
  pin(h,season='summer',days=0){pinned={h,season};send({o:'wish',h,season,days})},get pinned(){return pinned}}})
