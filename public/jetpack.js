// B1653: the jetpack „Tõusik T-1“ (fictional) on the Ämari air base apron beside the jet (jetpack-rules.js stand). E
// straps it on: it hovers, Space climbs, Shift sinks, W/S fly forward and back, A/D turn; on a phone the craft
// buttons Üles and Alla (touch-rules.js) do the same, as G.heli is set. A minute of fuel, filled again on the ground;
// an empty tank lets the pilot down softly. Landed, E takes it off where one stands. The pilot's snapshot carries it in
// p.heli with k: 3 (heli-rules.js validHeli), so everything that leaves a pilot alone does so here too and others see
// the pack and its flames; the shared city state key "jetpack" holds where it stands and who wears it. Taking it under
// the guards' eyes sounds the camp's alarm and calls the police (camps.js); one left far away is brought back to the
// apron once nobody is near it, as the planes are (plane.js fetch).
import {riseOf} from './pad-street-rules.js'
import {T,group,box,cyl} from './art.js'
import {inside} from './city.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {damage} from './wounds.js'
import {jetpack,stand,mark,pack,stepJet,lean,canLeave,fuelLeft} from './jetpack-rules.js'
import {G,onFrame,onUi,onKey,onPrompt,ask,testApi,p,w,net,outside,camera,copter,pad,ui,distance,floor,roof,seldom,everybody,doHint} from './game.js'

const {keys,actors}=G,name='Tõusik T-1'
const olive=0x4f5b33,steel=0x6d747c,dark=0x2b3038
const flameMat=new T.MeshBasicMaterial({color:0xffa53a,transparent:true,opacity:.85,depthWrite:false})
const flameGeo=new T.ConeGeometry(.09,1,8).translate(0,-.5,0)
// The pack, its back to +z of the wearer (who faces -z): a tank pair, a frame and two nozzles with their flames.
function model(root){
  const o=group(root,0,0,0)
  box(o,olive,0,1.22,.2,.4,.5,.16)
  for(const x of [-.12,.12]){cyl(o,steel,x,1.25,.33,.16,.56,.16);cyl(o,dark,x,.93,.33,.1,.08,.1)}
  box(o,dark,0,1.5,.2,.44,.06,.2)
  o.flames=[-.12,.12].map(x=>{const f=new T.Mesh(flameGeo,flameMat);f.position.set(x,.89,.33);f.visible=false;o.add(f);return f})
  o.name='Jetpack '+name
  return o
}
let j=null,parked=null,asked=0,bumped=-9,look=0
const home=()=>({x:stand.x,z:stand.z,a:stand.a,y:floor(stand.x,stand.z)})
const state=()=>{const s=net.state[stand.key];return !s||s.owner==null&&distance(s,stand)<.5?home():s}
const taken=s=>s.owner!=null&&(s.owner===net.id?!!j:net.players.some(o=>o.id===s.owner))
function ground(x,z){
  let y=floor(x,z)
  for(const b of G.walls)if(inside(b,x,z,0)&&!(b.base>j.y+.5)){const top=roof(b,x,z);if(top<=j.y+.5)y=Math.max(y,top)}
  return y
}
const blocked=(x,y,z)=>G.walls.some(b=>!(b.base>y+1.8)&&b.h>y+.3&&inside(b,x,z,.45)&&roof(b,x,z)>y+.3)
const round=v=>Math.round(v*100)/100
function share(){
  Object.assign(p,{x:j.x,y:j.y,z:j.z,a:j.a})
  const t=lean(j);p.heli={s:round(j.thrust),p:round(t.p),r:round(t.r),k:mark}
}
function strap(){
  const s=state()
  if(taken(s))return toast('Jetpack on juba kellegi seljas')
  if(p.ride||p.seat||p.carry||w.game||G.heli)return
  net.change({[stand.key]:{x:s.x,y:s.y,z:s.z,a:s.a,owner:net.id}},()=>{
    copter.stop();j=pack({...s,a:p.a});j.title=[name,'Lennuseljakott'];G.heli=j;keys.clear();G.aimHeld=G.fireHeld=false;G.vehicleLook=0;G.pitch=.22;look=p.a
    share();net.update()
    toast('Space tõuseb, Shift laskub, W/S edasi-tagasi, A/D pööre · kütust minutiks')
  },()=>toast(net.online?'Jetpack pole vaba':'Ühendus puudub'))
}
// Take it off where one stands: it stays there for the next one, or goes home once nobody is near (fetch).
function unstrap(){
  if(!j)return
  const at=j;j=null;G.heli=null;p.heli=undefined
  G.vy=0;G.grounded=false;net.update()
  net.change({[stand.key]:{x:round(at.x),y:round(at.y),z:round(at.z),a:round(at.a)}},null,()=>{})
}
function fly(dt){
  if(!j)return
  if(p.room!=='city'||w.game||p.ride||p.seat||p.dead>0){j.landed=true;return unstrap()}
  const key=k=>!ui.still&&keys.has(k)?1:0,stick=!ui.still&&pad.on
  const input={forward:stick?pad.forward:key('KeyW')-key('KeyS'),turn:stick?-pad.side:key('KeyA')-key('KeyD'),
    rise:riseOf(key,pad,ui.still)}
  const event=stepJet(j,input,Math.min(dt,.1),ground,blocked)
  if(event==='empty')toast('Kütus otsas · laskud aeglaselt alla')
  if(event==='hard'){G.shake=.6;sound.thud(6);damage(15,null,'Fall')}
  else if((event==='bump'||event==='land')&&G.elapsed-bumped>1){bumped=G.elapsed;G.shake=event==='land'?.15:.4;sound.thud(event==='land'?2:4)}
  share()
}
// One left far from the apron goes back there once nobody is near it and someone comes for it.
function fetch(){
  const s=net.state[stand.key]
  if(G.elapsed<asked||!s||taken(s)||distance(stand)>140||distance(s,stand)<400||w.others.some(o=>distance(o,s)<150))return
  asked=G.elapsed+5;net.change({[stand.key]:home()},null,()=>{})
}
function draw(){
  const s=state(),show=!taken(s)&&p.room==='city'&&distance(s)<300
  if(show&&!parked){parked=model(outside);parked.scale.setScalar(1.15)}
  if(parked){parked.visible=show;if(show){parked.position.set(s.x,s.y-.5,s.z);parked.rotation.y=s.a}}
  fetch()
  let loud=0
  for(const q of everybody()){
    const o=actors.get(q===p?'me':q.id)
    if(!o)continue
    const on=q.heli?.k===mark
    if(!on){if(o.jetpack){o.jetpack.removeFromParent();o.jetpack=null;if(o.body&&!q.heli)o.body.rotation.set(0,0,0)}continue}
    o.jetpack??=model(o)
    const f=q.heli.s
    for(const [i,fl] of o.jetpack.flames.entries()){fl.visible=f>0;fl.scale.set(1,.35+f*.9+.08*Math.sin(G.elapsed*40+i),1)}
    if(o.body)o.body.rotation.set(q.heli.p,0,q.heli.r)
    if(o.gun)o.gun.visible=false
    loud=Math.max(loud,f*Math.max(0,1-o.position.distanceTo(camera.position)/90))
  }
  if(loud>0)sound.roar(Math.min(.6,loud*.6))
}
// The camera behind and a little above; the mouse looks around.
function view(dt){
  if(!j)return
  look+=Math.atan2(Math.sin(p.a-look),Math.cos(p.a-look))*(1-Math.exp(-dt*5))
  const yaw=look+G.vehicleLook,d=7.5,dx=Math.sin(yaw),dz=Math.cos(yaw)
  camera.position.set(p.x+dx*d,Math.max(floor(p.x+dx*d,p.z+dz*d)+1.2,p.y+2.2+d*Math.tan(G.pitch)),p.z+dz*d)
  camera.rotation.set(-G.pitch,yaw,0,'YXZ')
}
onKey(25.7,e=>{
  if(!j)return
  keys.add(e.code)
  if(e.code==='KeyE'&&G.action){e.preventDefault();doHint()}
  return true
})
onPrompt(6.5,()=>{
  if(!j)return
  return canLeave(j)?ask('E','Võta jetpack seljast',()=>unstrap(),true):ask('Shift','Lasku maha, siis E võtab jetpacki seljast',()=>{},true)
})
onPrompt(176.5,()=>{
  if(p.ride||p.seat||p.carry||G.heli)return
  const s=state()
  if(taken(s)||distance(s)>3||Math.abs(p.y-s.y)>3)return
  return ask('E','Jetpack '+name+' · pane selga',()=>strap())
})
onFrame(227,dt=>j?fly(dt):seldom)
onFrame(308,()=>{
  if(!j)return seldom
  if(w.game)return
  const high=Math.round(j.y-floor(j.x,j.z)),left=fuelLeft(j)
  G.goal('jetpack',name+' · kütus '+left+'% · kõrgus '+high+' m · '+(j.landed?left<100?'tangib · Space tõuseb':'Space tõuseb':
    j.fuel>0?'Space üles · Shift alla · W/S · A/D':'KÜTUS OTSAS · laskud alla'))
})
onFrame(484,()=>{if(!w.game)draw()})
onFrame(507,dt=>j?view(dt):seldom)
const where={x:stand.x,z:stand.z,color:olive,icon:'J',label:'Jetpack '+name+' · Ämari'}
onUi(467,()=>{
  const s=state(),pilot=s.owner!=null&&(j?p:w.others.find(o=>o.id===s.owner&&o.heli?.k===mark))
  Object.assign(where,pilot?{x:pilot.x,z:pilot.z}:{x:s.x,z:s.z})
  if(!mapMarks.includes(where))mapMarks.push(where)
})
testApi({jetpack:{get at(){return j},state,strap,unstrap,stand,spec:jetpack}})
