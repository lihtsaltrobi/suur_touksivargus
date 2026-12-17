// B933: a helicopter the player flies. The "Kiil K-2" (fictional) waits on the
// Linnahall heliport pad; E boards it, the rotor spins up, Space climbs, Shift
// sinks, W/S tilt forward/back, A/D yaw. It lands only slowly and E steps out
// on the ground. The pilot's snapshot carries p.heli (rotor and tilt) and the
// shared city state key "heli" holds where it stands and who flies it.
import {T,group,box,orb,cyl,sign,dispose,ink,white} from './art.js'
import {inside} from './city.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {helipad,craft,stepHeli,canLeave,tilt,heli} from './heli-rules.js'
import {G,onFrame,onUi,onKey,onPrompt,ask,testApi,p,w,net,outside,camera,copter,pad,ui,wreck,distance,floor,roof} from './game.js'

const {keys,actors}=G
const glass=new T.MeshStandardMaterial({color:0x9fdcff,transparent:true,opacity:.4,roughness:.2})
const body=0x1d8a99,stripe=0xffc21a
// The model's skids touch y=0 and its nose points at local -Z, like the vehicles.
function model(root){
  const o=group(root),frame=group(o,0,1.43,0,Math.PI/2)
  orb(frame,body,0,0,0,4.4,2.1,2.35)
  orb(frame,body,1,.26,0,2.68,1.52,2.28).material=glass
  box(frame,body,-3,.29,0,4,.46,.49)
  box(frame,stripe,-1.2,-.2,0,2.6,.3,2.36)
  box(frame,stripe,-4.7,.76,0,.71,1.58,.26).rotation.z=.28
  for(const s of [-1,1]){
    box(frame,ink,0,-1.36,s*.78,3.54,.12,.14)
    for(const x of [-1,1])box(frame,ink,x,-1,s*.78,.13,.8,.14)
  }
  sign(frame,'KIIL',-1.6,.35,1.2,1.4,.42,'#1d8a99','#ffc21a')
  box(frame,ink,0,1.1,0,.21,.94,.21)
  const rotor=group(frame,0,1.57,0),tail=group(frame,-4.9,.9,.2)
  for(const a of [0,Math.PI/2])box(rotor,ink,0,0,0,9,.07,.29).rotation.y=a
  box(tail,ink,0,0,0,1.5,.16,.04)
  cyl(frame,white,0,-.6,0,.3,.1,.3)
  Object.assign(o,{frame,rotor,tail});o.name='Kopter Kiil K-2'
  return o
}
let parked,padMark,h=null,spinOut=0,bumped=0
const state=()=>net.state.heli||{...helipad,y:floor(helipad.x,helipad.z)}
const taken=s=>s.owner!=null&&(s.owner===net.id?!!h:net.players.some(q=>q.id===s.owner))
// The floor under the craft: the ground or a roof no higher than the skids.
function ground(x,z){
  let y=floor(x,z)
  for(const b of G.walls)if(inside(b,x,z,0)&&!(b.base>h.y+.5)){const top=roof(b,x,z);if(top<=h.y+.5)y=Math.max(y,top)}
  return y
}
const blocked=(x,y,z)=>G.walls.some(b=>!(b.base>y+3)&&b.h>y+.4&&inside(b,x,z,2.2)&&roof(b,x,z)>y+.4)
function share(){
  Object.assign(p,{x:h.x,y:h.y,z:h.z,a:h.a})
  const {p:pitch,r}=tilt(h)
  p.heli={s:Math.round(h.spin*100)/100,p:Math.round(pitch*100)/100,r:Math.round(r*100)/100}
}
function board(){
  const s=state()
  if(taken(s))return toast('Kopter on juba õhus')
  if(p.ride||p.seat||p.carry||w.game)return
  net.change({heli:{x:s.x,y:s.y,z:s.z,a:s.a,owner:net.id}},()=>{
    copter.stop()
    h=craft(s);G.heli=h;keys.clear();G.aimHeld=G.fireHeld=false;G.vehicleLook=0;G.pitch=.2
    share();net.update()
    toast('Kiil K-2 · rootor käivitub · Space tõuseb, Shift laskub, W/S kalle, A/D pööre')
  },()=>toast(net.online?'Kopter pole vaba':'Ühendus puudub'))
}
// Leave the craft: on the ground beside it, or thrown out of a wreck.
function leave(crash=false){
  if(!h)return
  const at=h,spot=crash?{...helipad,y:floor(helipad.x,helipad.z)}:{x:at.x,y:at.y,z:at.z,a:at.a}
  h=null;G.heli=null;p.heli=undefined;spinOut=at.spin
  const step=()=>{
    for(const dir of [-1,1]){
      const x=at.x+Math.cos(at.a)*3.2*dir,z=at.z-Math.sin(at.a)*3.2*dir
      if(!G.walls.some(b=>inside(b,x,z)&&b.h>at.y+.3)){p.x=x;p.z=z;break}
    }
    G.vy=0;G.grounded=false;net.update()
  }
  if(crash){
    wreck.burst(at,p,G.elapsed);net.emit({wreck:{x:at.x,y:at.y,z:at.z}})
    p.fall=net.now();G.vy=0;G.grounded=false;spinOut=0
    toast('Kopter purunes · uus Kiil ootab Linnahalli kopteriplatsil')
  }else step()
  net.change({heli:spot},null,()=>{})
}
function fly(dt){
  if(!h)return
  // Anything that moves the player elsewhere (arrest, a room, a vehicle) grounds the flight.
  if(p.room!=='city'||w.game||p.ride||p.seat){h.landed=true;return leave()}
  const key=k=>!ui.modal&&keys.has(k)?1:0,stick=!ui.modal&&pad.on
  const input={forward:stick?pad.forward:key('KeyW')-key('KeyS'),turn:stick?-pad.side:key('KeyA')-key('KeyD'),
    rise:key('Space')-(key('ShiftLeft')||key('ShiftRight'))}
  const event=stepHeli(h,input,Math.min(dt,.1),ground,blocked)
  if(event==='crash')return leave(true)
  if(event==='bump'&&G.elapsed-bumped>1){bumped=G.elapsed;G.shake=.5;sound.thud(4);toast('Liiga järsk · lasku aeglasemalt')}
  share()
}
function draw(dt){
  const s=state(),show=!taken(s)&&!w.game&&distance(s)<400
  if(!parked){parked=model(outside);padMark=group(outside)
    cyl(padMark,0x2b3038,0,.04,0,18,.08,18);cyl(padMark,white,0,.05,0,15.6,.08,15.6);cyl(padMark,0x2b3038,0,.06,0,14.8,.08,14.8)
    for(const x of [-1.6,1.6])box(padMark,stripe,x,.1,0,.8,.06,6)
    box(padMark,stripe,0,.1,0,2.4,.06,.8)
  }
  parked.visible=show;padMark.visible=!w.game&&distance(helipad)<500
  if(padMark.visible)padMark.position.set(helipad.x,floor(helipad.x,helipad.z),helipad.z)
  if(show){parked.position.set(s.x,s.y,s.z);parked.rotation.y=s.a;spinOut=Math.max(0,spinOut-dt/4);parked.rotor.rotation.y+=dt*spinOut*30}
  // Every pilot, this player included, sits in a craft drawn around the actor.
  let loud=0
  for(const q of [p,...w.others]){
    const o=actors.get(q===p?'me':q.id)
    if(!o)continue
    if(!q.heli){if(o.heli){dispose(o.heli);o.heli=null;if(o.body)o.body.position.z=0}continue}
    if(!o.heli)o.heli=model(o)
    const {frame,rotor,tail}=o.heli
    frame.rotation.set(q.heli.r,Math.PI/2,q.heli.p,'YXZ')
    rotor.rotation.y+=dt*q.heli.s*30;tail.rotation.z+=dt*q.heli.s*45
    if(o.body){o.body.position.set(0,.45,-.75);o.body.rotation.x=0}
    if(o.gun)o.gun.visible=false
    loud=Math.max(loud,q.heli.s*Math.max(0,1-o.position.distanceTo(camera.position)/90))
  }
  if(loud>0)sound.buzz(loud)
}
// The chase camera behind and above the craft; the mouse looks around it.
function view(){
  if(!h)return
  const yaw=p.a+G.vehicleLook,d=17,dx=Math.sin(yaw),dz=Math.cos(yaw)
  const y=Math.max(floor(p.x+dx*d,p.z+dz*d)+1.2,p.y+3+d*Math.tan(G.pitch))
  camera.position.set(p.x+dx*d,y,p.z+dz*d)
  camera.rotation.set(-G.pitch,yaw,0,'YXZ')
}
const status=()=>{
  const high=Math.round(h.y-floor(h.x,h.z)),speed=Math.round(Math.hypot(h.vx,h.vz))
  if(h.spin<1&&h.landed)return 'Kiil K-2 · rootor '+Math.round(h.spin*100)+'%'
  return 'Kiil K-2 · kõrgus '+high+' m · '+speed+' m/s · W/S kalle · A/D pööre · Space üles · Shift alla'
}
// While flying, the keys belong to the craft: phone and menus (lower orders) still work.
onKey(25,e=>{
  if(!h)return
  keys.add(e.code)
  if(e.code==='KeyE'&&G.action){e.preventDefault();G.action.fn()}
  return true
})
onPrompt(5,()=>{
  if(h)return canLeave(h)?ask('E','Välju kopterist',()=>leave()):ask('Shift','Maandu aeglaselt, siis E väljub',()=>{})
})
onPrompt(175,()=>{
  const s=state()
  if(p.ride||p.seat||p.carry||taken(s)||distance(s)>5||Math.abs(p.y-s.y)>3)return
  return ask('E','Kopter Kiil K-2 · lenda',board)
})
onFrame(225,dt=>fly(dt))
// B889: the map tells this player-flown craft apart from the coral Päästekopter (airlift.js).
const mark={x:helipad.x,z:helipad.z,color:body,icon:'H',label:'Sinu kopter · Kiil K-2'}
onUi(457,()=>{
  const s=state(),pilot=s.owner!=null&&(h?p:w.others.find(q=>q.id===s.owner&&q.heli))
  Object.assign(mark,pilot?{x:pilot.x,z:pilot.z}:{x:s.x,z:s.z})
  if(!mapMarks.includes(mark))mapMarks.push(mark)
})
onFrame(306,()=>{if(h&&!w.game)G.objective=status()})
// After the actors (470) and the drone's own buzz (480).
onFrame(482,dt=>{if(!w.game)draw(dt)})
onFrame(505,()=>view())
testApi({heli:{get at(){return h},state,board,leave,helipad,spec:heli}})
