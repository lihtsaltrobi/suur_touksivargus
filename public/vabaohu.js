// B1802: the Open Air Museum alive (vabaohu-place.js: where, vabaohu-art.js: what stands there, vabaohu-rules.js: the rules): the ticket
// window and the guard, the plan, the round of the things to see, the mills and the wheel that turn, smoke, hens, the inn and the
// shop, the axe between the farms, the village swing and the school's door. Only while one is near; the swing and the axe are one's own.
import {follow} from './mission-starts.js'
import {group,dispose} from './art.js'
import {animal} from './animals.js'
import {puff} from './puffs.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {releaseMouse} from './input.js'
import * as named from './name-store.js'
import * as tale from './tales.js'
import {taleOf} from './tale-rules.js'
import {track} from './job-registry.js'
import {headingOf} from './facing.js'
import {kiosk} from './shops.js'
import {shopOf} from './shop-rules.js'
import {isDown} from './folk.js'
import {G,onFrame,onPrompt,onKey,testApi,ask,p,w,net,stats,ui,outside,town,distance,floor,down,seldom,afar} from './game.js'
import {Sheet} from './old-farm-kit.js'
import {swingBoard,rope,axle} from './old-village-kit.js'
import {sheetMesh} from './vargamae-art.js'
import {say,pig as makePig,hen} from './vargamae-people.js'
import {moving,levels} from './vabaohu-art.js'
import {crowd,empty,here,placeOf} from './vabaohu-people.js'
import * as Plan from './vabaohu-plan.js'
import {lesson,live as school} from './vabaohu-school.js'
import * as V from './vabaohu-place.js'
import * as Talk from './vabaohu-talk.js'
import * as R from './vabaohu-rules.js'

const pin={x:V.pin.x,z:V.pin.z,color:0x8bb04a,icon:'🏡',label:'Eesti Vabaõhumuuseum'}
let state=R.fresh(),owner,set=null,goal='',guard=R.watch(),said='',ride=null,looked=0,spot=null
function load(){const name=p.name||'';if(owner===name&&!named.stale(R.store))return;owner=name;state=named.load(R.store,name,R.revive,R.fresh)}
const save=()=>named.save(R.store,owner,state)
const seconds=()=>net.now()/1000,free=()=>p.room==='city'&&!w.game&&!p.seat&&!p.carry&&!p.ride&&!down()&&!G.passenger&&!ride
const show=(title,body,answers,how)=>{releaseMouse();said=body;return ui.choose(title,body,answers,how)}
const valid=()=>R.valid(state,seconds())
// ---- The plan and the way.
export function plan(){Plan.open({seen:state.seen,goal,go:lead,stop(){lose();toast('Teejuhatus lõpetatud')}})}
function lead(id){const s=V.sights.find(q=>q.id===id);if(!s)return;goal=id;if(w.trip?.choose)w.trip.choose({kind:'place',name:s.name,x:s.x,z:s.z,reach:8});else w.destination={x:s.x,z:s.z};toast('Tee kohani · '+s.name)}
function lose(){const s=V.sights.find(q=>q.id===goal);goal='';const g=w.trip?.goal;if(s&&g&&Math.hypot(g.x-s.x,g.z-s.z)<1)w.trip.letGo(g);w.destination=null}
// ---- The ticket.
function sell(more=0,then){
  const r=R.buy(stats,state,seconds(),more);toast(r.text);if(!r.ok)return false
  save();sound.clang();net.update?.();then?.();return true
}
function window_(){
  if(valid())return show('Kassa',Talk.said.till.have,[['Vaata plaani',plan],['Aitäh',()=>{}]],{who:{...V.till}})
  show('Kassa · Vabaõhumuuseum',Talk.said.till.sell+' Sul on €'+stats.money+'.',[['Osta pilet · €'+R.price,()=>{if(sell())plan()},stats.money<R.price],['Vaatan enne aeda',()=>toast('Kassa vaatab ka. Endel samuti.')]],{who:{...V.till}})
}
function caught(o){
  sound.whistle(4);said=Talk.said.fence
  const out=()=>{const e=V.till;w.warp(e.x+1.5,e.z+3,0);p.y=floor(p.x,p.z);net.update?.();toast(Talk.said.out)},cost=R.price+R.fine
  show('Valvur Endel',stats.money<cost?Talk.said.broke:Talk.said.jumped,[['Maksan · €'+cost,()=>{if(sell(R.fine)&&o)say(o,Talk.said.paid)},stats.money<cost],['Lähen välja',out]],{who:o?.g,sudden:true})
}
function watchman(dt){
  const o=here.get('endel'),d=set.guard?Math.hypot(set.guard.x-p.x,set.guard.z-p.z):99
  const r=R.step(guard,dt,{inside:V.inside(p.x,p.z)&&Math.hypot(p.x-V.entrance.x,p.z-V.entrance.z)>14,ticket:valid(),foot:free()&&!ui.modal&&!w.trip?.riding,d})
  if(r==='come'){
    // From behind, out of sight if there is such a place; the same Endel leaves his gate.
    const a=(p.a||0)+Math.PI*(1+(Math.random()-.5)*.5);set.guard={x:p.x-Math.sin(a)*R.guard.from,z:p.z-Math.cos(a)*R.guard.from};sound.whistle(R.guard.from);toast('Valvur Endel nägi sind · pilet palun')
    placeOf('endel').from??={...placeOf('endel')};if(o){o.g.position.x=set.guard.x;o.g.position.z=set.guard.z}Object.assign(placeOf('endel'),set.guard);set.shout=0
  }
  if(r==='caught'){caught(o);home()}
  if(r==='lost'){if(o)say(o,Talk.said.lost);home()}
  if(set.guard&&o){const q=o.g.position;set.guard.x=q.x;set.guard.z=q.z}
}
function home(){set.guard=null;const q=placeOf('endel');if(q.from){const f=q.from;delete q.from;Object.assign(q,f)}}
// ---- The axe.
const titles={kusti:'Kolga Kusti',jaan:'Pulga Jaan',miina:'Sassi-Jaani Miina'},farm={kusti:'kolga',jaan:'pulga',miina:'sassi'}
const target=()=>{const id=['','jaan','miina','kusti'][state.step];return id&&placeOf(id)}
const lead_=()=>{const q=target();if(q){goal='';if(w.trip?.choose)w.trip.choose({kind:'job',name:'Kirves · '+titles[['','jaan','miina','kusti'][state.step]],x:q.x,z:q.z,reach:5});else w.destination={x:q.x,z:q.z}}}
function talk(id){
  load();const now=seconds(),A=Talk.said.axe
  if(state.step){
    const r=R.next(state,farm[id],now)
    if(r<0){save();sound.tick();lead_();return show(titles[id],A[farm[id]],[[id==='miina'?'Võtan kirve':'Lähen Miina juurde',()=>{}]],{who:here.get(id)?.g})}
    if(r>0){save();const n=tale.end('vabaohu',taleOf('vabaohu').least[1],'vabaohu');w.destination=null;return show(titles[id],A.kolga,[['Aitäh'+(n?' · €'+n:''),()=>{}]],{who:here.get(id)?.g})}
    return show(titles[id],id==='kusti'?A.busy:own(id),[['Lähen juba',()=>{}],...id==='kusti'?[['Jätan pooleli',()=>{R.drop(state);save();tale.quit('vabaohu');w.destination=null}]]:[]],{who:here.get(id)?.g})
  }
  if(id!=='kusti')return show(titles[id],own(id),[['Head päeva',()=>{}]],{who:here.get(id)?.g})
  if(!R.ready(state,now))return show(titles.kusti,A.later,[['Tulen siis',()=>{}]],{who:here.get('kusti')?.g})
  show(titles.kusti,A.ask,[['Toon ära · '+tale.offered('vabaohu'),()=>{if(R.ask(state,now)){save();tale.begin('vabaohu');sound.ping();lead_()}}],['Ei täna',()=>toast(A.no)]],{who:here.get('kusti')?.g})
}
let turn=0
const own=id=>{const l=Talk.people[id].lines;return '„'+l[turn++%l.length]+'"'}
// ---- The swing: its board is a mesh of its own about the axle.
const S=V.swing,sc=Math.cos(S.a),ss=Math.sin(S.a)
function mount(){
  ride={w:R.still(),count:0,cross:false,high:false};G.busyHands=true;p.moving=false;sound.tick();linda(0)
  toast('Tühik või Hüppa · hoog sisse siis, kui kiik on all')
}
function linda(k,list='first'){const o=here.get('linda'),l=Talk.said.swing[list];if(o)say(o,Array.isArray(l)?l[k%l.length]:l,3.4)}
function push(){
  const r=R.pump(ride.w);if(r==='soon')return
  if(r==='late'){toast('Vale hetk · hoog võetakse alt');return}
  sound.rustle(.25);ride.bend=G.elapsed;ride.count++;if(ride.count===2)linda(1)
}
function leave(thrown){
  const d=R.degrees(ride.w.top),new_=R.best(state,ride.w);if(new_)save()
  ride=null;G.busyHands=false;p.x=S.x+3.4*sc+1.6*ss;p.z=S.z-3.4*ss+1.6*sc;p.y=floor(p.x,p.z);G.vy=0;const me=G.actors.get('me');if(me){me.rotation.x=0;me.rotation.z=0}
  if(thrown){sound.thud(1.2);linda(0,'over');said=Talk.said.swing.over;show('Kiigevanem Linda',Talk.said.swing.over,[['Vabandust',()=>{}]])}else toast('Kiikusid '+d+'° kõrgele'+(new_?' · sinu rekord':' · rekord '+state.best+'°'))
}
function swinging(dt){
  if(!set.board)return
  if(!ride){if(set.angle){const q=set.idle??={...R.still(),th:set.angle,v:0};R.sway(q,dt);q.v*=1-1.6*dt;q.th*=1-.35*dt;set.angle=Math.abs(q.th)<.004&&Math.abs(q.v)<.01?0:q.th;if(!set.angle)set.idle=null;set.board.rotation.z=set.angle}return}
  if(down()||w.game||p.ride||p.room!=='city'){ride=null;G.busyHands=false;return}
  set.idle=null;const q=R.sway(ride.w,dt),deg=R.degrees(q.th);set.angle=q.th;set.board.rotation.z=q.th
  if(q.over)return leave(true)
  if(deg>75&&!ride.high){ride.high=true;linda(ride.count,'high')}if(q.th>R.swing.cross||q.th<-R.swing.cross){if(!ride.cross){ride.cross=true;linda(ride.count,'cross')}}
  const u=(rope-.06)*Math.sin(q.th),y=axle-(rope-.06)*Math.cos(q.th),base=set.base;p.x=S.x+u*sc;p.z=S.z-u*ss;p.y=base+y;p.a=headingOf(sc,-ss);p.moving=false;G.vy=0
  if(!G.objective)G.goal('vabaohu','Kiigu kõrgemale · '+deg+'° · parim '+Math.max(state.best,R.degrees(q.top))+'° · hoog all olles: tühik')
}
function posture(){
  const me=G.actors.get('me'),j=me?.body?.userData.joints;if(!ride||!j)return
  // Leaning with the poles, the hands on the rail; the knees bend at a push.
  me.position.set(p.x,p.y,p.z);me.rotation.order='YXZ';me.rotation.y=p.a;me.rotation.x=ride.w.th
  const k=Math.max(0,1-(G.elapsed-(ride.bend??-9))/.5);for(let i=0;i<2;i++){j.arms[i].rotation.set(1.15,0,(i?1:-1)*.12);j.forearms[i].rotation.set(.35+.5*k,0,0)}j.body.rotation.x=-.12-.3*k
}
onKey(32.37,e=>{if(e.code!=='Space'||!ride||ui.modal)return;if(!e.repeat)push();e.preventDefault?.();return true})
// ---- What turns, smokes and pecks.
const chimneys=[['nuki',-3,2],['sassi',-8,4.5],['pulga',-7,4],['kostri',-6,3.5],['juri',-8,3.5],['kolga',-9,3.2],['sepakoda',2.3,0,4.3],['kolu',-2.6,0,9],['peipsi',-2.4,0,6.4],['pulgasepp',2.4,0,5.4],['setu',-6.1,0,5.8]]
let smoke=0,strike=0
function turnings(dt){
  const t=G.elapsed
  for(const m of V.mills){const o=moving.get(m.id);if(o&&distance(m)<420){o.rotation.z=(m.x%7)+t*(m.kind==='dutch'?.42:.62+.04*(m.w%1));o.updateMatrix()}}
  const o=moving.get('wheel');if(o&&distance(V.wheel)<160){o.rotation.z=-t*.8;o.updateMatrix();if(Math.random()<dt*3)puff('spray',V.wheel.x+(Math.random()-.5),levels.get('kahala')-.2,V.wheel.z,0,0,.5)}
  if((smoke-=dt)<0){smoke=.3;let best=null,b=130;const n=set.puffs=(set.puffs||0)+1;for(const [i,c] of chimneys.entries()){if((i+n)%3)continue;const q=V.by(c[0],c[1],c[2]),d=distance(q);if(d<b&&levels.has(c[0])){b=d;best=[q,levels.get(c[0])+(c[3]||2.6),c[3]]}}if(best)puff(best[2]?'smoke':'fume',best[0].x,best[1],best[0].z,0,0,best[2]?.9:1.1)}
  const s=here.get('kaarel');if(s&&t>strike&&distance(s.g.position)<45&&!isDown(s.g)){strike=t+1.9;sound.clang(distance(s.g.position)+6,s.g.position)}
}
function creatures(){
  const t=G.elapsed;for(const h of set.hens){h.m.rotation.x=-.3*Math.max(0,Math.sin(t*3.2+h.i*2));const a=Math.sin(t*.13+h.i*1.9);h.g.rotation.y=a*2.5+h.i;h.g.position.x=h.x+a*.9;h.g.position.z=h.z+Math.cos(t*.11+h.i)*.8;h.g.position.y=floor(h.g.position.x,h.g.position.z)}
  if(set.pig){const o=set.pig,a=t*.12;o.g.position.set(o.x+Math.cos(a)*1.4,0,o.z+Math.sin(a)*1.4);o.g.position.y=floor(o.g.position.x,o.g.position.z);o.g.rotation.set(-.12-.05*Math.sin(t*6),headingOf(-Math.sin(a),Math.cos(a)),0)}
  set.dog.body.userData.animate?.(0)
}
function build(){
  set={angle:0,hens:[],guard:null,pig:null};const s=new Sheet();s.frame();swingBoard(s)
  const y=floor(S.x,S.z);set.base=y;set.frame=group(outside,S.x,y+axle,S.z,S.a);set.board=group(set.frame);set.board.name='Kiigelaud';const m=sheetMesh(s,set.board,'Külakiik');m.castShadow=true
  for(const [i,[x,z]] of [[-5424,722],[-5421,724.5],[-5426,725.5],[-5118.5,603.5],[-5121,601],[-5541,254],[-5538.5,262],[-5829,190]].entries())set.hens.push(hen(x,z,i))
  const q=set.pig=makePig();q.x=-5834;q.z=172;q.g.name='Rusi põrsas'
  const dog=group(outside,-5544,0,252,2);dog.position.y=floor(-5544,252);dog.body=animal(dog,'dog',2);dog.name='Kolga Pontu';set.dog=dog
}
function drop(){if(!set)return;if(ride){ride=null;G.busyHands=false}home();empty();for(const o of [set.frame,set.dog,set.pig?.g,...set.hens.map(h=>h.g)])if(o)dispose(o);set=null}
// ---- Every frame.
onFrame(492.6,dt=>{
  if(!mapMarks.includes(pin))mapMarks.push(pin)
  if(p.room!=='city'||w.game){if(p.room!=='kuie-kool')drop();return seldom}
  const d=distance(V.centre);if(!set){if(d>V.reach||!town.current(p.x,p.z)?.built)return afar(d,V.reach);load();build()}else if(d>V.reach+80)return drop()
  load();dt=Math.min(dt,.1);watchman(dt)
  crowd(dt,(q,o,plan)=>{
    if(q.id==='endel'&&set.guard){plan.to=distance(o.g.position)>1.6?p:null;plan.see=p;plan.speed=R.guard.speed;plan.pose='fist';if(G.elapsed>(set.shout||0)){set.shout=G.elapsed+6;say(o,Talk.said.fence,3)}}
    if(q.id==='linda'&&ride?.cross)plan.pose='fist'
  })
  if(!G.objective&&state.step)G.goal('vabaohu',R.line(state))
  swinging(dt);turnings(dt);creatures()
  // What one walks up to is told and counted.
  if(G.elapsed>looked&&!p.ride&&!ride){
    looked=G.elapsed+.4;let near=null,b=6.5;for(const s of V.sights){const e=distance(s);if(e<b){b=e;near=s}}
    if(near&&near.id!==spot){spot=near.id;const first=R.see(state,near.id);toast(near.name+' · '+near.say+(first?' ('+state.seen.length+'/'+R.ids.length+')':''));if(near.id===goal)lose()
      if(first){if(state.seen.length===1)tale.begin('muuseum');const whole=R.reward(state);save();if(whole){const prize=tale.end('muuseum',taleOf('muuseum').least[0],'vabaohu');show('Vabaõhumuuseum',Talk.said.round,[['Auhind · €'+prize,()=>{}]])}}}
    else if(!near)spot=null
  }
})
onFrame(493.4,()=>ride?posture():seldom)
// ---- E.
onPrompt(2.9,()=>!!ride&&ask('E','Astu kiigelt maha',()=>leave(false)))
// Doors and windows before the walls they are in (a wall offers its paint at 220).
onPrompt(165.4,()=>{
  if(!set||!free())return false
  if(distance(V.till)<2.6)return ask('E',valid()?'Kassa':'Osta pilet · €'+R.price,window_)
  for(const id of ['kolu','lau'])if(distance(V.tills[id])<2.5)return kiosk(shopOf(id))
  if(distance(V.schoolDoor)<2.6)return ask('E','Mine Kuie kooli tundi',()=>lesson(state,save))
  return distance(S)<3&&ask('E','Astu kiigele',mount)
})
onPrompt(227.41,()=>{
  if(!set||!free())return false
  for(const id of ['kusti','jaan','miina']){const o=here.get(id);if(o&&!isDown(o.g)&&distance(o.g.position)<3)return ask('E','Räägi · '+titles[id],()=>talk(id))}
  for(const q of V.boardsAt)if(distance(q)<3)return ask('E','Vaata muuseumi plaani',plan)
  // The plan in the hand: at any board with a name, for who has a ticket.
  return !!spot&&valid()&&ask('E','Vaata plaani',plan,true)
})
track('vabaohu',{step(){const q=target();return q?{i:state.step-1,at:{x:q.x,z:q.z}}:null},stop(){if(R.drop(state)){save();tale.quit('vabaohu');w.destination=null;toast('Kirves jäi sinna, kus ta on')}}})
follow('vabaohu',{done(){load();return state.axes>0}}) // B2024: the start on the map
testApi({vabaohu:{get state(){return state},get set(){return set},get said(){return said},get ride(){return ride},get goal(){return goal},get guard(){return guard},here,school,load,save,plan,lead,talk,mount,push,leave,valid,
  put(o){state=R.revive(o);save()},window:window_}})
