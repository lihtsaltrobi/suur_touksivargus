// B2343: what goes on in the car salon (docs/salon.md; index.js is the room). One's own choice stands on the turntable: another car in the window, a
// paint at its pot, tyres by the wall, and it changes at once. One sits in the cars, takes the one chosen for a test drive (salon-drive.js) or buys
// it: the server takes the money and says yes only to who is here (server/msg/autod.mjs).
import {box,cyl,group,sign,dispose,batch,vehicle,pedestrian} from '../../art.js'
import {wardrobe} from '../../crowd.js'
import {catalogue,byType,colors} from '../../autod-rules.js'
import {order,about} from '../../tyre-rules.js'
import {total,tyrePrice,trial} from '../../salon-rules.js'
import {pick,choose,now as here} from '../../salon-state.js'
import {treads} from '../../tyre-wheels.js'
import {doorAt,soonOpen,doorsOf,seatOf} from '../../acts.js'
import {need} from '../../sport-model.js'
import {garage} from '../../garage-state.js'
import {bubble} from '../../chats-bubble.js'
import {payLabel} from '../../pay-rules.js'
import {costName,dayCost,euro as cents} from '../../costs-rules.js' // B2254
import {swing,seated} from '../../venue-people.js'
import {releaseMouse} from '../../input.js'
import {windowFrame,entry,choice,words,fact,note,action,actions} from '../../window-ui.js'
import {testDrive} from '../../salon-drive.js'
import {G,p,net,ui,testApi} from '../../game.js'
import {toast} from '../../hud.js'
import * as sound from '../../sound.js'
import {fill} from './index.js'
import {euro} from './room.js'
import {Z,table,paints,beforePot,tyreStands,desk,seller,sofa,stages,DECK,TOP,LEFT,seat,byDoor,EYE,aim} from './room-rules.js'
import * as say from './lines.js'

const SPIN=.22,still=matchMedia('(prefers-reduced-motion:reduce)')
let w=null,made=null,car=null,plate=null,shown=-1,spin=0,people=[],keeper=null,talked=0,greeted=false,sat=null,doors=new Map(),win=null,range='koik',body=null,buying=false,slab=null
const nameOf=()=>byType[pick.type].name,sum=()=>total(pick.type,pick.tyre)
const speak=(text,long=5.5)=>keeper&&bubble(keeper.o,text,long,keeper.o,true,true)
const one=list=>list[(talked+++(net.id||0))%list.length]

// ---- The turntable.
function show(){
  shown=pick.rev;if(car)dispose(car);if(plate)dispose(plate);shutDoor('own')
  need(pick.type,true);car=vehicle(made.holder,pick.type,pick.color);car.position.y=TOP;soonOpen(car,{ride:pick.type,color:pick.color})
  const t=treads(pick.type,pick.tyre);if(t)car.add(t)
  plate=group(w.root,table.x,0,-10.75);sign(plate,nameOf(),0,4.1,0,5.6,.8,'#22262e','#ffffff')
  sign(plate,euro(sum())+(pick.tyre?' · '+about(pick.tyre).name.toLowerCase()+'idega':''),0,3.42,0,5.6,.56,'#22262e','#f2c94c')
}
export function set(q){choose(q);sound.tick();if(win?.open)win.win.draw()}
// The cars one can sit in: {id, type, color, x, y, z, a}.
const onTable=()=>({id:'own',type:pick.type,color:pick.color,x:table.x,y:TOP,z:table.z,a:spin})
const cars=()=>[onTable(),...stages.map((q,i)=>({...q,id:'s'+i,y:DECK}))]

// ---- Doors that open as one comes to them, and the seat.
function leaf(q){
  let d=doors.get(q.id)
  // B2449: the car's own.
  if(!d){const o=q.id==='own'?car:made.cars[+q.id.slice(1)];d={u:0,...doorAt(o,{ride:q.type,color:q.color},-1)};doors.set(q.id,d)}
  return d
}
function shutDoor(id){const d=doors.get(id);if(d){d.end();doors.delete(id)}}
function moveDoors(at,dt){
  if(at)leaf(at).want=1
  for(const [id,d] of doors){
    const to=at?.id===id?1:0;d.u+=Math.sign(to-d.u)*Math.min(Math.abs(to-d.u),dt*2.4);d.swing(d.u*d.u*(3-2*d.u))
    if(!to&&d.u===0)shutDoor(id)
  }
}
function getIn(q){
  const at=seat(q,seatOf(q.type)),d=doorsOf(q.type)
  sat={q,eye:q.y+Math.min(d.top-.23,d.waist+.42),at,cabin:cabin(q,d)};Object.assign(p,{x:at.x,z:at.z,a:q.a,y:0,moving:false});G.busyHands=true;G.pitch=.126;sound.tick()
  if(Math.hypot(q.x-seller.x,q.z-seller.z)<14)speak(one(say.sat))
}
function getOut(){
  if(!sat)return
  const at=byDoor(sat.q,seatOf(sat.q.type),doorsOf(sat.q.type).half);dispose(sat.cabin);Object.assign(p,{x:at.x,z:at.z});sat=null;G.busyHands=false;if(body)body.visible=true
}
// What one sees from the seat: the board, the wheel, the pillars and the edge of the roof. The car's own model is a shell without an inside.
function cabin(q,d){
  const g=group(w.root,q.x,q.y,q.z,q.a),s=seatOf(q.type),W=d.half*2-.16,f=s-.72,y=d.waist
  box(g,0x23262b,0,y-.16,f-.16,W,.26,.42);box(g,0x33373d,0,y-.02,f-.24,W,.05,.5);box(g,0x1c1f23,0,y-.62,f-.1,W+.06,.8,.2);box(g,0x15171b,LEFT,y+.04,f-.06,.34,.1,.14)
  for(const u of [-.08,.08]){
    cyl(g,0x24282e,LEFT+u,y+.03,f+.012,.12,.02,.12).rotation.x=Math.PI/2;for(let i=0;i<7;i++){const k=(i-3)*.62;box(g,0xf2efe6,LEFT+u+Math.sin(k)*.046,y+.03+Math.cos(k)*.046,f+.024,.006,.012,.002).rotation.z=-k}
    box(g,0xff5a3c,LEFT+u-.012,y+.024,f+.026,.045,.006,.002).rotation.z=.5
  }
  box(g,0x0f1114,0,y-.12,f+.05,.28,.14,.02);if(byType[q.type].price>8000)box(g,0x3f8fc9,0,y-.12,f+.062,.24,.1,.002);for(const u of [-1,1])box(g,0x0f1114,u*(d.half-.24),y-.09,f+.05,.16,.06,.02)
  const r=group(g,LEFT,y-.1,f+.14);r.rotation.x=-.42;for(let i=0;i<24;i++){const a=i/12*Math.PI;box(r,0x15171b,Math.cos(a)*.155,Math.sin(a)*.155,0,.026,.044,.026).rotation.z=a}
  box(r,0x24272c,0,0,-.01,.11,.08,.04);box(r,0x24272c,0,0,-.005,.29,.026,.02);box(r,0x24272c,0,-.08,-.005,.026,.13,.02)
  for(const u of [-1,1]){const o=box(g,0x2b2f38,u*(d.half-.14),y+.24,f+.02,.06,.62,.06);o.rotation.set(.62,0,u*.2);box(g,0x3a3e45,u*(d.half-.09),y-.18,s-.05,.06,.3,1.3)}
  box(g,0x3a3e45,0,d.top-.02,f+.42,W-.3,.05,.12);box(g,0x15171b,0,d.top-.13,f+.2,.17,.05,.02) // the edge of the roof, the mirror
  for(const u of [LEFT,-LEFT]){box(g,0x3a3029,u,y-.42,s+.1,.46,.16,.5);box(g,0x3a3029,u,y-.05,s+.4,.46,.72,.14)}
  box(g,0x1a1c20,0,.2,s,W,.04,2);batch(g);return g
}

// ---- The window: the cars, then the one chosen. The turntable stays in sight beside it.
const bands=[['koik','Kõik',()=>true],['a','kuni €2000',c=>c.price<=2000],['b','kuni €5000',c=>c.price>2000&&c.price<=5000],['c','kuni €10 000',c=>c.price>5000&&c.price<=10000],['d','kallimad',c=>c.price>10000]]
const places=()=>[['','Ukse ette'],...garage.places().filter(g=>g.used<g.size).map(g=>[g.id,g.title])]
// A press on the name is a press on the price: one looks at the name.
const whole=e=>{e.addEventListener('click',ev=>{if(!e.control.contains(ev.target))e.control.click()});return e}
function draw(tab){
  if(tab==='autod'){
    const f=bands.find(b=>b[0]===range)[2]
    return [words(bands.map(b=>[b[0],b[1]]),range,v=>{range=v;win.win.draw()}),
      ...catalogue.filter(f).map(c=>whole(entry(c.name,(c.type===pick.type?'✓ ':'')+euro(c.price),()=>{if(c.type===pick.type)win.win.go('sinu');else set({type:c.type})},{help:c.line+' Teine vajutus samal autol viib edasi.'})))]
  }
  const spots=places();if(!spots.some(q=>q[0]===pick.to))pick.to=''
  const s=fact('Kokku',euro(sum()))
  return [fact(nameOf(),euro(byType[pick.type].price)),
    choice('Värv',colors.map((c,i)=>[c,paints[i]]),pick.color,v=>set({color:v}),{help:'Värv on hinna sees.'}),
    choice('Rehvid',order.map(k=>[k,k?about(k).name:'Tavarehv']),pick.tyre,v=>set({tyre:v}),{help:about(pick.tyre).line+(pick.tyre?' Lisab hinnale '+euro(tyrePrice(pick.tyre))+'.':'')}),
    choice('Kuhu auto läheb',spots,pick.to,v=>{pick.to=v},{help:spots.length>1?'Garaažist ei varasta seda keegi.':'Kui sul on garaažis vaba koht, saad auto kohe sinna saata.'}),
    s,fact(costName('car'),cents(dayCost('car',byType[pick.type].price))+' mängupäevas'),fact('Makseviis',payLabel()),
    actions(action(buying?'Oota…':'Osta · '+euro(sum()),buy,'go'),action('Proovisõit',drive)),
    note('Proovisõit on tasuta: '+String(Math.round(trial.ms/6000)/10).replace('.',',')+' minutit, kuni '+trial.far+' m kaugusele. Mõlgid on salongi mure.')]
}
function open(tab='autod'){
  releaseMouse()
  if(!win){win=windowFrame({id:'salonWindow',title:'Vali auto',tabs:[['autod','Autod'],['sinu','Sinu auto']],draw,onShut:()=>sound.tick()});slab=win.querySelector('.win-slab')}
  win.win.at=tab;win.win.open()
}
function buy(){
  if(buying)return
  buying=true;win?.win.draw();garage.buy({type:pick.type,color:pick.color,tyre:pick.tyre,to:pick.to,price:sum()})
}
const refused=()=>{buying=false;if(win?.open)win.win.draw()}
const bought=m=>{
  buying=false;if(win?.open)win.win.shut();if(!w)return
  getOut();speak(m.to?say.garaged:one(say.sold),7);sound.ping()
  toast(m.to?'Auto on sinu ja läheb garaaži':'Auto on sinu ja ootab ukse ees')
}
garage.shops.car={bought,refused}
function drive(){if(win?.open)win.win.shut();testDrive({type:pick.type,color:pick.color,tyre:pick.tyre})}
function talk(){
  releaseMouse();const tip=say.tips[talked%say.tips.length]
  ui.choose(say.seller,say.ask,[['Tahan autot valida',()=>open()],['Mida sa soovitad?',()=>{talked++;set({type:tip[0]});speak(tip[1],7)}],
    ['Proovisõit · '+nameOf(),drive],['Vaatan niisama',()=>{}]],{who:keeper.o})
}

// ---- The people: the seller, who turns to whoever comes, a clerk at the desk and somebody who waits.
function person(look,at,does,profile){
  const dress=wardrobe(look*47+11),o=pedestrian(w.root,look%4,{...dress,...profile},true);o.position.set(at.x,does==='sit'?-.36:0,at.z);o.rotation.y=at.a;const q={o,does,s:look*1.7};people.push(q);return q
}
function live(t,dt){
  for(const {o,does,s} of people){
    if(Math.abs(o.position.x-p.x)+Math.abs(o.position.z-p.z)>26)continue
    o.userData.animate(t+s,false);const j=o.userData.joints,[l,r]=j.arms,[fl,fr]=j.forearms,u=Math.sin(t*1.6+s)
    if(does==='sit')seated(j,s,t)
    else if(does==='type'){for(let i=0;i<2;i++){j.legs[i].rotation.set(1.5,0,0);j.shins[i].rotation.set(-1.5,0,0);j.arms[i].rotation.set(.52,0,0);j.forearms[i].rotation.set(.95+.05*Math.sin(t*12+i*2),0,0)}}
    else{const d=Math.hypot(p.x-o.position.x,p.z-o.position.z);swing(o,d<9?Math.atan2(o.position.x-p.x,o.position.z-p.z):seller.a,dt*3);l.rotation.set(.3,0,.18);fl.rotation.set(.7,0,.35);if(d<4){r.rotation.set(.6+.15*u,0,.1);fr.rotation.set(1+.25*u,0,0)}else{r.rotation.set(.3,0,-.18);fr.rotation.set(.7,0,-.35)}}
  }
}

function enter(world,m){
  w=world;made=m;people=[];doors=new Map();sat=car=plate=null;greeted=false;buying=false;spin=net.now()/1000*SPIN%(Math.PI*2)
  const suit=c=>({gear:0,bag:0,fit:[5,c,1,c,1,2]})
  keeper=person(3,seller,'wait',{...suit(10),model:0,hair:0,hairColor:0});const clerk=person(1,{x:desk.x,z:desk.z-1.1,a:Math.PI},'type',suit(3));clerk.o.position.y=-.36;person(2,{x:sofa.x+.3,z:sofa.z-.05,a:0},'sit')
  show();garage.ask()
}
function tick(dt){
  if(shown!==pick.rev)show()
  if(sat?.q.id!=='own'&&!still.matches)spin=net.now()/1000*SPIN%(Math.PI*2)
  made.holder.rotation.y=spin;live(net.now()/1000,dt)
  if(!greeted&&p.z<Z-2.2){greeted=true;speak(here.say||one(say.hello),here.say?6:5);here.say=''}
  if(sat){
    Object.assign(p,{x:sat.at.x,z:sat.at.z,moving:false});G.busyHands=true;moveDoors(null,dt)
    if(!ui.modal){w.prompt('E','Välju',getOut)}
    return 'Vaata autot: '+byType[sat.q.type].name+' · '+euro(byType[sat.q.type].price)+(sat.q.id==='own'?' · F proovi või osta':' · F vali see auto')
  }
  let at=null,best=1.25
  for(const q of cars()){const o=byDoor(q,seatOf(q.type),doorsOf(q.type).half),d=w.distance(o),near=q.id==='own'?1.7:best;if(d<near&&d<(at?best:9)){best=d;at=q}}
  moveDoors(at,dt)
  if(!ui.modal)prompts(at)
  return win?.open?' ':'Vali auto: istu sisse või vaata nimekirja · F'
}
function prompts(at){
  if(at)return w.prompt('E','Istu sisse · '+byType[at.type].name,()=>getIn(at))
  let i=-1,d0=1.35;for(let k=0;k<colors.length;k++){const d=w.distance(beforePot(k));if(d<d0){d0=d;i=k}}
  if(i>=0)return w.prompt('E','Värvi '+['punaseks','siniseks','mustaks','valgeks','halliks','roheliseks','kollaseks','lillaks'][i],()=>set({color:colors[i]}))
  for(let k=0;k<order.length;k++)if(w.distance({x:tyreStands[k].x-1,z:tyreStands[k].z})<1.15)return w.prompt('E','Pane alla '+(order[k]?about(order[k]).name.toLowerCase()+'id · '+euro(tyrePrice(order[k])):'tavarehvid'),()=>set({tyre:order[k]}))
  if(w.distance({x:desk.x,z:desk.z+1.2})<2.2)return w.prompt('E','Vali auto',()=>open())
  if(w.distance(keeper.o.position)<2.6)return w.prompt('E','Räägi müüjaga',talk)
  if(w.distance(table)<6)return w.prompt('E',nameOf()+' · proovi või osta',()=>open('sinu'))
}
// F: the list of cars; in a car on the floor that car.
function key(code){
  if(code!=='KeyF'||ui.modal)return false
  if(sat&&sat.q.id!=='own')set({type:sat.q.type,color:sat.q.color})
  open(sat?'sinu':'autod');return true
}
function view(camera){
  if(body)body.visible=!sat
  if(win?.open){
    const r=slab.getBoundingClientRect(),wide=r.width<innerWidth*.9,x=wide?r.right/innerWidth:0,y=wide?0:1-r.top/innerHeight
    camera.position.fromArray(EYE);camera.lookAt(...aim(Math.min(.8,x),Math.min(.8,y),camera.fov,camera.aspect));return true
  }
  if(!sat)return false
  // In the seat one looks round with the mouse, the finger or the stick as everywhere.
  camera.position.set(sat.at.x,sat.eye,sat.at.z);const up=.126-G.pitch;camera.lookAt(sat.at.x-Math.sin(p.a),sat.eye+up,sat.at.z-Math.cos(p.a));return true
}
function exit(){
  getOut();if(win){if(win.open)win.close();win.remove();win=null}
  w=made=car=plate=keeper=null;people=[];doors.clear();shown=-1;if(body)body.visible=true;body=null
}
fill({enter,tick,view,key,exit,mine:b=>{body=b}})
testApi({salon:{pick,set,open,buy,drive,getIn:id=>getIn(cars().find(q=>q.id===id)),getOut,cars,get sat(){return sat?.q.id||''},get win(){return win},get keeper(){return keeper?.o},say}})
