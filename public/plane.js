// B1395: the plane the player flies. "Pääsuke P-1" (fictional) waits at the airport; E boards it, W opens the throttle,
// A/D steer and bank, Space lifts the nose and Shift lowers it, S closes the throttle and brakes on the ground. It
// shares the pilot's snapshot field p.heli with the helicopter (heli.js), marked k: 1, so everything that leaves a
// pilot alone does so here too. The shared city state key "plane" holds where it stands and who flies it.
import {T,group} from './art.js'
import {swallow,cabin} from './airport-art.js'
import {paint} from './weld.js'
import {inside} from './city.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {hangar,craft,stepPlane,canLeave,plane} from './plane-rules.js'
import {G,onFrame,onUi,onKey,onPrompt,ask,testApi,p,w,net,town,outside,camera,copter,pad,ui,wreck,distance,floor,roof} from './game.js'

const {keys,actors}=G,pivot=1.2
function model(root){
  const o=group(root),frame=group(o,0,pivot,0),{skin,prop,at}=swallow()
  const add=(geo,m)=>{const q=new T.Mesh(geo,paint);q.castShadow=q.receiveShadow=true;q.userData.tileGeometry=false;m.add(q);return q}
  o.name='Lennuk Pääsuke P-1';frame.rotation.order='YXZ';add(skin,frame).position.y=-pivot
  o.frame=frame;o.prop=group(frame,at[0],at[1]-pivot,at[2]);add(prop,o.prop);return o
}
let parked,h=null,bumped=-9,look=0,asked=0
const home=()=>({...hangar,y:floor(hangar.x,hangar.z)}),state=()=>{const s=net.state.plane;return !s||s.owner==null&&distance(s,hangar)<.5?home():s} // as in heli.js
const taken=s=>s.owner!=null&&(s.owner===net.id?!!h:net.players.some(q=>q.id===s.owner))
function ground(x,z){
  let y=floor(x,z)
  for(const b of G.walls)if(inside(b,x,z,0)&&!(b.base>h.y+.5)){const top=roof(b,x,z);if(top<=h.y+.5)y=Math.max(y,top)}
  return y
}
// The body and both wings must fit. The wings are narrower here than drawn, so that one can also taxi between lamps.
const solid=(x,y,z,r)=>G.walls.some(b=>!(b.base>y+2.2)&&b.h>y+.7&&inside(b,x,z,r)&&roof(b,x,z)>y+.7)
const blocked=(x,y,z)=>{
  const c=Math.cos(h.a),s=-Math.sin(h.a),reach=h.landed?plane.wing*.6:plane.wing*Math.cos(h.roll)
  return solid(x,y,z,.9)||[-1,1].some(d=>solid(x+c*d*reach,y+(h.landed?.7:d*Math.sin(h.roll)*reach),z+s*d*reach,.4))
}
const round=v=>Math.round(v*100)/100
function share(){Object.assign(p,{x:h.x,y:h.y,z:h.z,a:h.a});p.heli={s:round(Math.max(h.power,h.landed?.25:.4)),p:round(h.pitch),r:round(h.roll),k:1}}
function board(){
  const s=state()
  if(taken(s))return toast('Lennuk on juba õhus')
  if(p.ride||p.seat||p.carry||w.game)return
  net.change({plane:{x:s.x,y:s.y,z:s.z,a:s.a,owner:net.id}},()=>{
    copter.stop();h=craft(s);G.heli=h;keys.clear();G.aimHeld=G.fireHeld=false;G.vehicleLook=0;G.pitch=.16;look=p.a=h.a
    share();net.update();toast('Pääsuke P-1 · W annab gaasi, '+Math.round(plane.lift*3.6)+' km/h juures Space tõstab nina')
  },()=>toast(net.online?'Lennuk pole vaba':'Ühendus puudub'))
}
function leave(crash=false){
  if(!h)return
  const at=h,spot=crash?home():{x:at.x,y:at.y,z:at.z,a:at.a};h=null;G.heli=null;p.heli=undefined
  if(crash){
    wreck.burst(at,p,G.elapsed);net.emit({wreck:{x:at.x,y:at.y,z:at.z}});p.fall=net.now()
    toast('Lennuk purunes · uus Pääsuke ootab lennujaamas')
  }else for(const d of [-1,1]){
    const x=at.x+Math.cos(at.a)*2.4*d,z=at.z-Math.sin(at.a)*2.4*d
    if(!G.walls.some(b=>inside(b,x,z)&&b.h>at.y+.3)){p.x=x;p.z=z;break}
  }
  G.vy=0;G.grounded=false;net.update();net.change({plane:spot},null,()=>{})
}
onFrame(226,dt=>{
  if(!h)return
  // Anything that moves the player elsewhere (arrest, a room, a vehicle) ends the flight.
  if(p.room!=='city'||w.game||p.ride||p.seat){h.landed=true;return leave()}
  const key=k=>!ui.modal&&keys.has(k)?1:0,stick=!ui.modal&&pad.on
  const input={gas:stick?pad.forward:key('KeyW')-key('KeyS'),turn:stick?-pad.side:key('KeyA')-key('KeyD'),rise:key('Space')-(key('ShiftLeft')||key('ShiftRight'))}
  let event='';for(let left=Math.min(dt,.1);left>1e-4&&event!=='crash';left-=1/60)event=stepPlane(h,input,Math.min(left,1/60),ground,blocked,(x,z)=>town.water(x,z)&&h.y<floor(x,z)+.6)||event
  if(event==='crash')return leave(true)
  if((event==='bump'||event==='land')&&G.elapsed-bumped>1){bumped=G.elapsed;G.shake=event==='land'?.2:.5;sound.thud(event==='land'?2:4);if(event==='bump')toast('Liiga järsk · lasku laugemalt')}
  share()
})
// A plane somebody left far from the airport is brought back once nobody is near it and someone comes for it.
function fetch(s){
  if(G.elapsed<asked||!s||taken(s)||distance(hangar)>140||distance(s,hangar)<400||w.others.some(q=>distance(q,s)<150))return
  asked=G.elapsed+5;net.change({plane:home()},null,()=>{})
}
onFrame(483,dt=>{
  if(w.game)return
  const s=state(),show=!taken(s)&&p.room==='city'&&distance(s)<400
  if(show&&!parked)parked=model(outside)
  if(parked){parked.visible=show;if(show){parked.position.set(s.x,s.y,s.z);parked.rotation.y=s.a}}
  fetch(net.state.plane)
  let loud=0
  for(const q of [p,...w.others]){
    const o=actors.get(q===p?'me':q.id)
    if(!o)continue
    if(!q.heli?.k){if(o.plane){o.plane.removeFromParent();o.plane=null;if(o.body&&!q.heli){o.body.position.set(0,0,0);o.body.rotation.set(0,0,0)}}continue}
    o.plane??=model(o)
    const {frame,prop}=o.plane,[x,y,z]=cabin;frame.rotation.set(q.heli.p,0,q.heli.r);prop.rotation.z+=dt*q.heli.s*38
    if(o.body){o.body.rotation.copy(frame.rotation);o.body.position.set(x,y-pivot,z).applyEuler(frame.rotation);o.body.position.y+=pivot}
    if(o.gun)o.gun.visible=false
    loud=Math.max(loud,(.35+q.heli.s*.5)*Math.max(0,1-o.position.distanceTo(camera.position)/160))
  }
  if(loud>0)sound.buzz(loud)
})
// The camera follows behind; the mouse looks around the plane.
onFrame(506,dt=>{
  if(!h)return
  look+=Math.atan2(Math.sin(p.a-look),Math.cos(p.a-look))*(1-Math.exp(-dt*5))
  const yaw=look+G.vehicleLook,d=12+h.speed*.07,dx=Math.sin(yaw),dz=Math.cos(yaw)
  camera.position.set(p.x+dx*d,Math.max(floor(p.x+dx*d,p.z+dz*d)+1.2,p.y+2.6+d*Math.tan(G.pitch)),p.z+dz*d)
  camera.rotation.set(-G.pitch,yaw,0,'YXZ')
})
onKey(27,e=>{
  if(!h)return
  keys.add(e.code)
  if(e.code==='KeyE'&&G.action){e.preventDefault();G.action.fn()}
  return true
})
onPrompt(7,()=>{
  if(!h)return
  if(canLeave(h))return ask('E','Välju lennukist',()=>leave())
  return h.landed?ask('S','Pidurda, siis E väljub',()=>{}):ask('Shift','Lasku sirgele teele või väljale',()=>{})
})
onPrompt(177,()=>{
  const s=state()
  if(p.ride||p.seat||p.carry||h||taken(s)||distance(s)>5||Math.abs(p.y-s.y)>3)return
  return ask('E','Lennuk Pääsuke P-1 · lenda',board)
})
onFrame(307,()=>{
  if(!h||w.game)return
  const kmh=Math.round(h.speed*3.6),high=Math.round(h.y-floor(h.x,h.z)),slow=!h.landed&&h.speed<plane.lift
  G.objective='Pääsuke P-1 · gaas '+Math.round(h.power*100)+'% · '+kmh+' km/h · kõrgus '+high+' m · '+(slow?'LIIGA AEGLANE · lisa gaasi (W)':
    h.landed?h.speed>=plane.lift?'Space tõuseb õhku':'W gaas · S pidur · A/D pööre':'Space nina üles · Shift alla · A/D pööre · W/S gaas')
})
const mark={x:hangar.x,z:hangar.z,color:0x1f2f63,icon:'✈',label:'Sinu lennuk · Pääsuke P-1'}
onUi(466,()=>{
  const s=state(),pilot=s.owner!=null&&(h?p:w.others.find(q=>q.id===s.owner&&q.heli?.k))
  Object.assign(mark,pilot?{x:pilot.x,z:pilot.z}:{x:s.x,z:s.z});if(!mapMarks.includes(mark))mapMarks.push(mark)
})
testApi({plane:{get at(){return h},state,board,leave,hangar}})
