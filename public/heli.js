// B933: a helicopter the player flies. The "Kiil K-2" (fictional) waits on the
// Linnahall heliport pad, and another at the airport (B1395); E boards it, the rotor spins up, Space climbs, Shift
// sinks, W/S tilt forward/back, A/D yaw. It lands only slowly and E steps out
// on the ground. The pilot's snapshot carries p.heli (rotor and tilt) and the
// shared city state keys "heli" and "heli2" hold where each stands and who flies it.
import {riseOf} from './pad-street-rules.js'
import {group,box,cyl,dispose,white} from './art.js'
import {airframe} from './airframe.js'
import {crashed,falling,maker} from './craft-fall.js' // B2332
import {inside} from './city.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {helipad,pads,craft,stepHeli,canLeave,tilt,heli} from './heli-rules.js'
import {craftBy,craftKey,recovery} from './autod-rules.js' // B2069
import {isTrial} from './own-id-rules.js' // B2344
import {heliModel} from './own-craft-art.js'
import {mineOf,pilotOf} from './own-craft-state.js'
import {layouts} from './seats.js'
import {G,onFrame,onUi,onKey,onPrompt,ask,testApi,p,w,net,outside,camera,copter,pad,ui,wreck,distance,floor,roof,seldom,everybody} from './game.js'

const {keys,actors}=G
const body=0x1d8a99,stripe=0xffc21a
// Keep the skids on the ground and point the nose along local -Z.
// B2069: look {type,color,wear}: one of the player-owned makes (own-craft-art.js), the Kiil K-2 without it.
function model(root,look){
  if(look)return heliModel(group(root),look.type,look.wear>=3?0x2c2c2e:look.color)
  const o=group(root),frame=group(o,0,1.43,0,Math.PI/2)
  Object.assign(o,{frame,...airframe(frame,false)});o.name='Kopter Kiil K-2'
  return o
}
const stands=pads.map(q=>({...q,make:'Kiil K-2',parked:null,mark:null,spinOut:0}))
// B2069: the players' own helicopters in the city (state 'craft:<id>') are stands too, without a pad and a home: one stays where it
// was left, and a crashed one lies there as a wreck until its owner has it brought back (autod.js).
let known=null
function owned(){
  const list=mineOf(net.state,'heli');if(list===known)return
  known=list
  for(let i=stands.length-1;i>=0;i--){const q=stands[i];if(q.mine&&!(h&&q===own)&&!list.some(v=>v.id===q.id)){if(q.parked)dispose(q.parked);stands.splice(i,1)}}
  for(const v of list){
    const q=stands.find(q=>q.id===v.id)
    if(!q)stands.push({key:craftKey(v.id),id:v.id,mine:true,look:v,make:craftBy[v.type].make,spec:craftBy[v.type].fly,eye:craftBy[v.type].eye,parked:null,mark:null,spinOut:0,x:v.x,z:v.z})
    else{if(q.parked&&q.look.wear!==v.wear){dispose(q.parked);q.parked=null}q.look=v}
  }
}
let h=null,own=stands[0],bumped=0
maker('heli',(root,f)=>{const o=model(root,f.t&&craftBy[f.t]?{type:f.t,color:f.c,wear:0}:undefined);o.frame.rotation.set(0,Math.PI/2,0);return o})
// B2332: where one of somebody's own came to lie is where its wreck is fetched from.
G.craftLies=(key,{p:at},mine)=>{
  const s=key&&mine&&net.state[key];if(!s||s.owner!=null||!(s.wear>=3)||s.id===undefined)return
  const n=v=>Math.round(v*100)/100;net.change({[key]:{...s,x:n(at[0]),y:n(ground(at[0],at[2],at[1]+2)),z:n(at[2])}},null,()=>{})
}
// B2079: the ones that stand somewhere, not left out by far({x,z}), for one on foot (craft-mates.js).
export const parkedAt=far=>stands.flatMap(q=>{const s=state(q);return q.hid||far(s)||taken(s,q)?[]:[{x:s.x,y:s.y,z:s.z,a:s.a,type:q.look?.type||'kiil',ref:'stand:'+q.key}]})
const home=q=>({x:q.x,z:q.z,a:q.a,y:floor(q.x,q.z)})
// On its own pad a free craft stands on the ground each player sees: whoever wrecked it may have been far from there.
const state=(q=own)=>{const s=net.state[q.key];if(q.mine)return resting(q,s||q.look);return !s||s.owner==null&&Math.hypot(s.x-q.x,s.z-q.z)<.5?home(q):s}
// B2069: one of somebody's own stands on the ground or the roof this page has there: whoever left it may not have had the heights
// of the ground yet. Looked up twice a second, near by only.
function resting(q,s){
  if(s.on&&s.owner==null){const at=G.yachtAt?.(s.on);if(at)return {...s,...at}} // B2079: it stands on a yacht, wherever that is
  if(s.owner!=null||distance(s)>400)return s
  if(q.rest?.of!==s||G.elapsed-q.rest.t>.5)q.rest={of:s,t:G.elapsed,s:{...s,y:ground(s.x,s.z,s.y)}}
  return q.rest.s
}
const taken=(s,q)=>s.owner!=null&&(s.owner===net.id?!!h&&own===q:net.players.some(o=>o.id===s.owner))
// The floor under the craft: the ground or a roof no higher than the skids.
function ground(x,z,from=h.y){
  let y=floor(x,z)
  for(const b of G.walls)if(inside(b,x,z,0)&&!(b.base>from+.5)){const top=roof(b,x,z);if(top<=from+.5)y=Math.max(y,top)}
  const deck=G.yachtFloor?.(x,z,from);if(deck!=null)y=Math.max(y,deck) // B2079
  return y
}
const blocked=(x,y,z)=>G.yachtHit?.(x,y,z,2.2)||G.walls.some(b=>!(b.base>y+3)&&b.h>y+.4&&inside(b,x,z,2.2)&&roof(b,x,z)>y+.4)
function share(){
  Object.assign(p,{x:h.x,y:h.y,z:h.z,a:h.a})
  const {p:pitch,r}=tilt(h)
  p.heli={s:Math.round(h.spin*100)/100,p:Math.round(pitch*100)/100,r:Math.round(r*100)/100,...own.look&&{t:own.look.type}}
}
function start(q,s){
  copter.stop();own=q
  h=craft(s);if(q.spec)h.spec=q.spec;h.title=[q.make,'Kopter'];G.heli=h;keys.clear();G.aimHeld=G.fireHeld=false;G.vehicleLook=0;G.pitch=.2
  share();net.update()
}
// B2344: a test flight from the yard (salon-drive.js): the server has already put this player into that one. It flies as one's own does; when it
// crashes or is over the server takes it back, so nobody falls out of it. end(): out of it without a step.
export const trial={
  start(id){owned();const q=stands.find(q=>q.id===id);if(!q||h)return false;const v=net.state[q.key];start(q,{...v,y:ground(v.x,v.z,floor(v.x,v.z))});return true},
  end(){if(!h||!isTrial(own.id))return;h=null;G.heli=null;p.heli=undefined;keys.clear();Object.assign(G,{vy:0,air:0,grounded:true});net.update()},
  get on(){return h&&isTrial(own.id)?own.id:''}, crashed(){}
}
function board(q=stands[0]){
  const s=state(q)
  if(taken(s,q))return toast('Kopter on juba õhus')
  if(p.ride||p.seat||p.carry||w.game)return
  if(q.mine&&!net.state[q.key]||s.wear>=3)return
  net.change({[q.key]:q.mine?{...net.state[q.key],owner:net.id}:{x:s.x,y:s.y,z:s.z,a:s.a,owner:net.id}},()=>{
    start(q,s)
    toast('Rootor käivitub · Space tõuseb, Shift laskub, W/S kalle, A/D pööre')
  },()=>toast(net.online?'Kopter pole vaba':'Ühendus puudub'))
}
// B2069: the entry of one of one's own as it is left: a wreck lies on the ground under it.
function wayOf(at,crash){
  const {owner,...s}=net.state[own.key]||own.look,round=n=>Math.round(n*100)/100
  delete s.on;const on=!crash&&G.yachtPlace?.(at.x,at.y,at.z,at.a);if(on)s.on=on // B2079: left on a yacht, it goes with it
  return {...s,x:round(at.x),y:round(crash?ground(at.x,at.z,at.y):at.y),z:round(at.z),a:round(at.a),...crash&&{wear:3}}
}
// B2332: the wreck comes down from where it was, in every page.
function falls(at){
  const {p:pitch,r}=tilt(at),f=crashed(at,{t:own.look?.type,c:own.look?.color,i:own.mine&&!isTrial(own.id)?own.key:undefined,a:at.a,p:pitch,r,v:[at.vx,at.vy,at.vz],w:at.turnRate||0})
  const spot={x:at.x,y:at.y,z:at.z,...f&&{f}};wreck.burst(spot,p,G.elapsed);net.emit({wreck:spot})
}
// Leave the craft: on the ground beside it, or thrown out of a wreck.
function leave(crash=false){
  if(!h)return
  if(isTrial(own.id)){
    if(crash)falls(h)
    const at={y:h.y};trial.end();p.y=at.y;return trial.crashed(crash)
  }
  const at=h,spot=own.mine?wayOf(at,crash):crash?home(own):{x:at.x,y:at.y,z:at.z,a:at.a}
  h=null;G.heli=null;p.heli=undefined;own.spinOut=at.spin
  const step=()=>{
    for(const dir of [-1,1]){
      const x=at.x+Math.cos(at.a)*3.2*dir,z=at.z-Math.sin(at.a)*3.2*dir
      if(!G.walls.some(b=>inside(b,x,z)&&b.h>at.y+.3)){p.x=x;p.z=z;break}
    }
    G.vy=0;G.grounded=false;net.update()
  }
  if(crash){
    falls(at)
    p.fall=net.now();G.vy=0;G.grounded=false;own.spinOut=0
    toast(own.mine?'Kopter purunes · Sõidukid toob selle tagasi, remont €'+recovery(own.look):'Kopter purunes · uus Kiil ootab: '+own.name)
  }else step()
  put(own.key,spot)
}
// B2069: said again when the city's state moved on meanwhile: one's own is not to go back to where it was boarded.
function put(key,spot,tries=5){net.change({[key]:spot},null,()=>{if(tries&&net.online&&key.startsWith('craft:'))setTimeout(()=>net.state[key]?.owner===net.id&&!h&&put(key,spot,tries-1),200)})
}
function fly(dt){
  if(!h)return
  // Anything that moves the player elsewhere (arrest, a room, a vehicle) grounds the flight.
  if(p.room!=='city'||w.game||p.ride||p.seat){h.landed=true;return leave()}
  const key=k=>!ui.still&&keys.has(k)?1:0,stick=!ui.still&&pad.on
  const input={forward:stick?pad.forward:key('KeyW')-key('KeyS'),turn:stick?-pad.side:key('KeyA')-key('KeyD'),
    rise:riseOf(key,pad,ui.still)}
  const event=stepHeli(h,input,Math.min(dt,.1),ground,blocked)
  if(event==='crash')return leave(true)
  if(event==='bump'&&G.elapsed-bumped>1){bumped=G.elapsed;G.shake=.5;sound.thud(4);toast('Liiga järsk · lasku aeglasemalt')}
  share()
}
function stand(q,dt){
  const s=state(q),show=!taken(s,q)&&!w.game&&distance(s)<400&&!(q.hid=!!q.mine&&s.wear>=3&&falling(q.key)),close=!w.game&&distance(q)<500
  if(!q.parked){
    if(!show&&!close)return
    q.parked=model(outside,q.look)
    if(q.mine)q.parked.name='Kopter '+q.make
  }
  if(!q.mark&&!q.mine){
    const padMark=q.mark=group(outside)
    cyl(padMark,0x2b3038,0,.04,0,18,.08,18);cyl(padMark,white,0,.05,0,15.6,.08,15.6);cyl(padMark,0x2b3038,0,.06,0,14.8,.08,14.8)
    for(const x of [-1.6,1.6])box(padMark,stripe,x,.1,0,.8,.06,6)
    box(padMark,stripe,0,.1,0,2.4,.06,.8)
  }
  const {parked,mark}=q;parked.visible=show;if(mark)mark.visible=close
  if(close&&mark)mark.position.set(q.x,floor(q.x,q.z),q.z)
  if(show){parked.position.set(s.x,s.y,s.z);parked.rotation.set(0,s.a,s.wear>=3?.32:0,'YXZ');q.spinOut=Math.max(0,q.spinOut-dt/4);parked.rotor.rotation.y+=dt*q.spinOut*30;parked.tail.rotation.z+=dt*q.spinOut*45}
}
function draw(dt){
  owned()
  for(const q of stands)stand(q,dt)
  // Every pilot, this player included, sits in a craft drawn around the actor.
  let loud=0
  for(const q of everybody()){
    const o=actors.get(q===p?'me':q.id)
    if(!o)continue
    if(!q.heli||q.heli.k){if(o.heli){dispose(o.heli);o.heli=null;if(o.body)o.body.position.z=0}continue}
    // B2069: which one it is: the entry of the city's state that says this player flies it.
    const look=pilotOf(net.state,q===p?net.id:q.id,'heli'),kind=look?look.type+look.color:''
    if(o.heli&&o.heli.kind!==kind){dispose(o.heli);o.heli=null}
    if(!o.heli){o.heli=model(o,look);o.heli.kind=kind}
    const {frame,rotor,tail}=o.heli
    frame.rotation.set(q.heli.r,Math.PI/2,q.heli.p,'YXZ')
    rotor.rotation.y+=dt*q.heli.s*30;tail.rotation.z+=dt*q.heli.s*45
    if(o.body){const L=layouts[look?.type]||layouts.kiil;o.body.position.set(L.pilot[0],L.y,L.pilot[1]);o.body.rotation.x=0}
    if(o.gun)o.gun.visible=false
    loud=Math.max(loud,q.heli.s*Math.max(0,1-o.position.distanceTo(camera.position)/90))
  }
  if(loud>0)sound.buzz(loud)
}
// The chase camera behind and above the craft; the mouse looks around it.
function view(){
  if(!h)return
  const yaw=p.a+G.vehicleLook,d=own.eye||17,dx=Math.sin(yaw),dz=Math.cos(yaw)
  const y=Math.max(floor(p.x+dx*d,p.z+dz*d)+1.2,p.y+3+d*Math.tan(G.pitch))
  camera.position.set(p.x+dx*d,y,p.z+dz*d)
  camera.rotation.set(-G.pitch,yaw,0,'YXZ')
}
const status=()=>{
  const high=Math.round(h.y-floor(h.x,h.z)),speed=Math.round(Math.hypot(h.vx,h.vz))
  if(h.spin<1&&h.landed)return own.make+' · rootor '+Math.round(h.spin*100)+'%'
  return own.make+' · kõrgus '+high+' m · '+speed+' m/s · W/S kalle · A/D pööre · Space üles · Shift alla'
}
// While flying, the keys belong to the craft: phone and menus (lower orders) still work.
onKey(25,e=>{
  if(!h)return
  keys.add(e.code)
  if(e.code==='KeyE'&&G.action){e.preventDefault();G.action.fn()}
  return true
})
onPrompt(5,()=>{
  if(h)return canLeave(h)?ask('E','Välju kopterist',()=>leave(),true):ask('Shift','Maandu aeglaselt · siis E väljub',()=>{},true)
})
onPrompt(175,()=>{
  if(p.ride||p.seat||p.carry||h)return
  const q=stands.find(q=>{const s=state(q);return distance(s)<=5&&Math.abs(p.y-s.y)<=3&&!taken(s,q)&&!(s.wear>=3)&&!isTrial(q.id)})
  return q&&ask('E','Istu kopterisse',()=>board(q))
})
onFrame(225,dt=>h?fly(dt):seldom)
// B889: the map tells this player-flown craft apart from the coral Päästekopter (airlift.js).
const marks=stands.slice().map(q=>({x:q.x,z:q.z,color:body,icon:'H',label:'Sinu kopter · Kiil K-2'}))
onUi(457,()=>{
  for(const [i,q] of stands.entries()){
    if(q.mine)break // after the two on their pads: own-craft.js
    const s=state(q),mark=marks[i],pilot=s.owner!=null&&(h&&own===q&&s.owner===net.id?p:w.others.find(o=>o.id===s.owner&&o.heli))
    Object.assign(mark,pilot?{x:pilot.x,z:pilot.z}:{x:s.x,z:s.z})
    if(!mapMarks.includes(mark))mapMarks.push(mark)
  }
})
onFrame(306,()=>{if(!h)return seldom;if(!w.game)G.objective=status()})
// After the actors (470) and the drone's own buzz (480).
onFrame(482,dt=>{if(!w.game)draw(dt)})
onFrame(505,()=>h?view():seldom)
testApi({heli:{get at(){return h},state,board,leave,helipad,pads:stands,spec:heli}})
