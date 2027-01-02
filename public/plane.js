// B1395: the plane the player flies. "Pääsuke P-1" (fictional) waits at the airport; E boards it, W opens the throttle,
// A/D steer and bank, Space lifts the nose and Shift lowers it, S closes the throttle and brakes on the ground. It
// shares the pilot's snapshot field p.heli with the helicopter (heli.js), marked k: 1, so everything that leaves a
// pilot alone does so here too. The shared city state key "plane" holds where it stands and who flies it.
// B1572: a second one, the jet "Kiirkajakas K-9", stands on the hangar apron at Ämari (camps-rules.js) under the key
// "plane2" and flies the same way, faster (plane-rules.js jet); its pilot is marked k: 2.
// B2152: and any plane that stands at the airport (airport.js, keys 'air:…', k: 10 and up): the little ones of the flying club,
// the freighter and the airliners at their gates, whose passengers' flight is then cancelled and whom the police come after.
import {riseOf} from './pad-street-rules.js'
import {T,group} from './art.js'
import {swallow,kajakas,cabin} from './airport-art.js'
import {ready} from './vessel-model.js'
import {paint} from './weld.js'
import {inside} from './city.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {hangar,hangars,craft,stepPlane,stepAt,canLeave,frames,airMark,airLook} from './plane-rules.js'
import {build,nearby,status,homeOf,engine,clockNow} from './airport.js'
import {keepIn} from './hangar-rules.js' // B2278
import {shaping} from './airport-art.js'
import {warm} from './bit-by-bit.js'
import {offend} from './police-play.js'
import {crashed,maker} from './craft-fall.js' // B2332
import {crimes} from './chase.js'
import {G,onFrame,onUi,onKey,onPrompt,ask,testApi,p,w,net,town,outside,camera,copter,pad,ui,wreck,distance,floor,roof,seldom,everybody,doHint} from './game.js'

const {keys,actors}=G,pivot=1.2
const looks={1:swallow,2:kajakas}
function model(root,q){
  const o=group(root),frame=group(o,0,pivot,0),{skin,prop,at}=looks[q.k]()
  const add=(geo,m)=>{const s=new T.Mesh(geo,paint);s.castShadow=s.receiveShadow=true;s.userData.tileGeometry=false;m.add(s);return s}
  o.name='Lennuk '+q.name;frame.rotation.order='YXZ';add(skin,frame).position.y=-pivot
  o.frame=frame;o.prop=group(frame,at[0],at[1]-pivot,at[2]);add(prop,o.prop);o.k=q.k;return o
}
// B2152: an airport's plane round its pilot: null while its shapes are on the way.
function airliner(root,k){
  const {look,kind,spec}=airLook(k)
  if(!ready('planes')||!warm('plane'+kind+look,()=>shaping(kind,look)))return null
  const o=group(root),frame=group(o,0,spec.pivot,0),body=build({kind,look,name:nameOf(look),length:spec.long*2},frame)
  body.g.position.y=-spec.pivot;frame.rotation.order='YXZ';o.name='Lennuk · äraviidud';o.frame=frame;o.k=k;o.air=body;o.jet=kind==='jet'||kind==='freighter';return o
}
// B2332: as it lies crashed: its wheels in, its frame turned with the whole of it.
maker('plane',(root,f)=>{if(!ready('planes'))return null;const o=airLook(f.k)?airliner(root,f.k):model(root,stands.find(s=>s.k===f.k)||stands[0]);if(o?.air?.gear)o.air.gear.visible=false;if(o)o.rotor=null;return o})
const ids=[0,1,2,3,4,5,'s2'],nameOf=look=>homeOf(ids.find(i=>homeOf(i).look===look))?.name||''
const stands=hangars.map(q=>({...q,parked:null,asked:0,mark:{x:q.x,z:q.z,color:q.k===1?0x1f2f63:0x5d666e,icon:'✈',label:q.k===1?'Sinu lennuk · '+q.name:q.name+' · Ämari'}}))
let h=null,own=stands[0],bumped=-9,look=0
const home=q=>({x:q.x,z:q.z,a:q.a,y:floor(q.x,q.z)})
const state=(q=own)=>{const s=net.state[q.key];return !s||s.owner==null&&distance(s,q)<.5?home(q):s} // as in heli.js
const taken=(s,q=own)=>s.owner!=null&&(s.owner===net.id?!!h&&own===q:net.players.some(o=>o.id===s.owner))
// B2151: a fast plane takes several short steps a picture (plane-rules.js stepAt), each asking for the walls five times, so
// what it can reach in this picture is looked up once.
let close=[]
function gather(dt){
  const r=Math.max(own.spec.wing,own.spec.long||0)+3+Math.abs(h.speed)*dt*1.2
  close=G.walls.filter(b=>b.line?h.x>b.minX-r&&h.x<b.maxX+r&&h.z>b.minZ-r&&h.z<b.maxZ+r:Math.abs(b.x-h.x)<r+b.w/2+b.d/2&&Math.abs(b.z-h.z)<r+b.w/2+b.d/2)
}
function ground(x,z){
  let y=floor(x,z)
  for(const b of close)if(inside(b,x,z,0)&&!(b.base>h.y+.5)){const top=roof(b,x,z);if(top<=h.y+.5)y=Math.max(y,top)}
  return y
}
// The body and both wings must fit. The wings are narrower here than drawn, so that one can also taxi between lamps.
const solid=(x,y,z,r)=>close.some(b=>!(b.base>y+2.2)&&b.h>y+.7&&inside(b,x,z,r)&&roof(b,x,z)>y+.7)
// B2278: a door frame or a wall of the hangar stops the whole wing, also on the ground.
const jamb=(x,y,z)=>close.some(b=>b.wings&&!(b.base>y+.7)&&b.h>y&&inside(b,x,z,.3))
const blocked=(x,y,z,back)=>{
  const c=Math.cos(h.a),s=-Math.sin(h.a),wing=own.spec.wing,{long,half,wingY}=own.spec
  // B2152: a big one also has a nose and a tail. Backing out, only the tail must fit, so that one is never stuck.
  if(long){
    const lift=h.landed?0:Math.sin(h.pitch)*long,end=d=>solid(x+s*long*d,y+lift*d,z-c*long*d,half)
    if(back)return end(-1)
    const wide=h.landed?wing*.6:wing*Math.cos(h.roll)
    return end(1)||solid(x,y,z,half)||h.landed&&[-1,1].some(d=>jamb(x+c*d*wing,y+wingY,z+s*d*wing))||!h.landed&&end(-1)||[-1,-.6,.6,1].some(d=>solid(x+c*d*wide,y+wingY+(h.landed?0:d*Math.sin(h.roll)*wing),z+s*d*wide,.5))
  }
  const reach=h.landed?wing*.6:wing*Math.cos(h.roll)
  return solid(x,y,z,.9)||[-1,1].some(d=>solid(x+c*d*reach,y+(h.landed?.7:d*Math.sin(h.roll)*reach),z+s*d*reach,.4))
}
const round=v=>Math.round(v*100)/100
function share(){Object.assign(p,{x:h.x,y:h.y,z:h.z,a:h.a});p.heli={s:round(Math.max(h.power,h.landed?.25:.4)),p:round(h.pitch),r:round(h.roll),k:own.k}}
function board(q=stands[0]){
  const s=state(q)
  if(taken(s,q))return toast('Lennuk on juba õhus')
  if(p.ride||p.seat||p.carry||w.game)return
  net.change({[q.key]:{x:s.x,y:s.y,z:s.z,a:s.a,owner:net.id}},()=>{
    copter.stop();own=q;h=craft(s);h.title=[q.name,'Lennuk'];G.heli=h;keys.clear();G.aimHeld=G.fireHeld=false;G.vehicleLook=0;G.pitch=.16;look=p.a=h.a
    share();net.update();toast('W gaas, '+Math.round(q.spec.lift*.9*3.6)+' km/h juures Space tõstab nina · õhus A/D kallutab, kurvis tõmba nina üles, maandudes tõsta nina enne maad')
  },()=>toast(net.online?'Lennuk pole vaba':'Ühendus puudub'))
}
// B2152: a plane of the airport, q as airport.js draws it: at its stand, or where somebody left it.
const club='Lennuklubi Sitikas'
function take(q){
  const id=q.of??q.id,key='air:'+id,small=q.kind==='small',name=q.name||club
  if(p.ride||p.seat||p.carry||w.game)return
  if(status(id)==='flown')return toast('Lennuk on juba õhus')
  const at=q.at??clockNow(),s={x:q.x,y:q.y,z:q.z,a:q.a}
  net.change({[key]:{...s,at,owner:net.id}},()=>{
    copter.stop();own={key,id,air:true,at,name,spec:frames[q.kind],k:airMark(q.look)};h=craft(s);h.air=true;h.title=[name,small?'Väikelennuk':q.kind==='freighter'?'Kaubalennuk':'Reisilennuk'];G.heli=h
    keys.clear();G.aimHeld=G.fireHeld=false;G.vehicleLook=0;G.pitch=.16;look=p.a=h.a
    share();net.update()
    toast((q.doing==='hoolduses'?'Uks on otse ees · ':small?'':'Väravast välja tagurdab pidur · ')+'W gaas, '+Math.round(own.spec.lift*.9*3.6)+' km/h juures Space tõstab nina · mida suurem lennuk, seda varem alusta kurvi ja maandumist')
    if(!small)offend(crimes.hijack,true)
  },()=>toast(net.online?'Lennuk pole vaba':'Ühendus puudub'))
}
// Where it is left, or that it is wrecked: only while it is still this pilot's.
function giveBack(at,crash){
  const mine=net.state[own.key]
  if(mine&&mine.owner!==net.id)return
  const line=typeof own.id==='number',home=homeOf(own.id)
  const s=crash?line?{x:home.x,y:at.y,z:home.z,a:0,at:own.at,gone:true}:null:distance(at,home)<1?null:{x:at.x,y:at.y,z:at.z,a:at.a,at:own.at}
  net.change({[own.key]:s},null,()=>{})
}
function leave(crash=false,moved=false){
  if(!h)return
  const at=h,spot=own.air?null:crash?home(own):{x:at.x,y:at.y,z:at.z,a:at.a};h=null;G.heli=null;p.heli=undefined
  if(crash){
    const f=crashed(at,{k:own.k,a:at.a,p:at.pitch,r:at.roll,v:[-Math.sin(at.a)*at.speed,at.vy,-Math.cos(at.a)*at.speed]}),to={x:at.x,y:at.y,z:at.z,...f&&{f}} // B2332
    wreck.burst(to,p,G.elapsed);net.emit({wreck:to});p.fall=net.now()
    toast(own.air?typeof own.id==='number'?'Lennuk purunes · '+own.name+' saadab järgmise lennu ajaks uue':'Lennuk purunes · uus ootab lennujaamas':'Lennuk purunes · uus '+own.name+' ootab '+(own.k===1?'lennujaamas':'Ämaris'))
  }else if(!moved)for(const d of [-1,1]){
    const off=(own.spec.half||1.1)+1.3,x=at.x+Math.cos(at.a)*off*d,z=at.z-Math.sin(at.a)*off*d
    if(!G.walls.some(b=>inside(b,x,z)&&b.h>at.y+.3)){p.x=x;p.z=z;break}
  }
  G.vy=0;G.grounded=false;net.update()
  if(own.air)giveBack(at,crash);else net.change({[own.key]:spot},null,()=>{})
}
onFrame(226,dt=>{
  if(!h)return seldom
  // Anything that moves the player elsewhere (arrest, a room, a vehicle) ends the flight.
  if(p.room!=='city'||w.game||p.ride||p.seat){h.landed=true;return leave()}
  // B2152: nor does an arrest take the plane along: it stays where it is, the player where they were put.
  if(Math.hypot(p.x-h.x,p.z-h.z)>60)return leave(false,true)
  const key=k=>!ui.still&&keys.has(k)?1:0,stick=!ui.still&&pad.on
  const input={gas:stick?pad.forward:key('KeyW')-key('KeyS'),turn:stick?-pad.side:key('KeyA')-key('KeyD'),rise:riseOf(key,pad,ui.still)}
  const time=Math.min(dt,.1),rolling=h.landed;gather(time)
  let event='';for(let left=time,step;left>1e-4&&event!=='crash';left-=step)event=stepPlane(h,input,step=Math.min(left,stepAt(h)),ground,blocked,(x,z)=>town.water(x,z)&&h.y<floor(x,z)+.6,own.spec)||event
  if(event==='crash')return leave(true)
  if((event==='bump'||event==='land')&&G.elapsed-bumped>1){bumped=G.elapsed;G.shake=event==='land'?.2:.5;sound.thud(event==='land'?2:4);if(event==='bump')toast(!rolling?'Liiga järsk · lasku laugemalt':own.spec.reverse?'Lennuk puutus vastu · tagurda (S)':'Lennuk puutus vastu')}
  share()
})
// A plane somebody left far from its stand is brought back once nobody is near it and someone comes for it.
function fetch(q){
  const s=net.state[q.key]
  if(G.elapsed<q.asked||!s||taken(s,q)||distance(q)>140||distance(s,q)<400||w.others.some(o=>distance(o,s)<150))return
  q.asked=G.elapsed+5;net.change({[q.key]:home(q)},null,()=>{})
}
// B2152: one of the airport's planes left standing is towed away once nobody is near it and somebody is at the airport.
let towed=0
function tow(){
  if(G.elapsed<towed||distance({x:4100,z:2420})>1500)return
  towed=G.elapsed+3
  for(const id of [...ids,6,7,'s4','s5','s6']){
    const key='air:'+id,s=net.state[key]
    if(status(id)!=='left'||distance(s)<150||w.others.some(o=>distance(o,s)<150))continue
    return void net.change({[key]:typeof id==='number'?{x:s.x,y:s.y,z:s.z,a:s.a,at:s.at,gone:true}:null},null,()=>{})
  }
}
onFrame(483,dt=>{
  if(w.game)return
  tow()
  for(const q of stands){
    const s=state(q),show=!taken(s,q)&&p.room==='city'&&distance(s)<400
    if(show&&!q.parked&&ready('planes'))q.parked=model(outside,q)
    if(q.parked){q.parked.visible=show;if(show){q.parked.position.set(s.x,s.y,s.z);q.parked.rotation.y=s.a}}
    fetch(q)
  }
  let loud=0,jets=0
  for(const q of everybody()){
    const o=actors.get(q===p?'me':q.id)
    if(!o)continue
    const air=airLook(q.heli?.k),k=air||q.heli?.k===1||q.heli?.k===2?q.heli.k:0 // B1653: k 3 is the jetpack (jetpack.js)
    if(!k||o.plane&&o.plane.k!==k){if(o.plane){if(o.plane.air&&o.body)o.body.visible=true;o.plane.removeFromParent();o.plane=null;if(o.body&&!q.heli){o.body.position.set(0,0,0);o.body.rotation.set(0,0,0)}}if(!k)continue}
    if(!o.plane&&!ready('planes'))continue // B1827
    if(air){
      // The pilot sits inside, out of sight.
      o.plane??=airliner(o,k);if(!o.plane)continue
      const {frame,air:body,jet}=o.plane;frame.rotation.set(q.heli.p,0,q.heli.r);if(o.body)o.body.visible=false;if(o.gun)o.gun.visible=false
      body.gear.visible=q.y-floor(q.x,q.z)<55;if(body.props)for(const b of body.props)b.rotation.z+=dt*(12+q.heli.s*26)
      const far=o.position.distanceTo(camera.position)
      if(jet)jets=Math.max(jets,(.3+q.heli.s*.7)*Math.max(0,1-far/900));else loud=Math.max(loud,(.35+q.heli.s*.6)*Math.max(0,1-far/300))
      continue
    }
    o.plane??=model(o,stands.find(s=>s.k===k)||stands[0])
    const {frame,prop}=o.plane,[x,y,z]=cabin;frame.rotation.set(q.heli.p,0,q.heli.r);prop.rotation.z+=dt*q.heli.s*38
    if(o.body){o.body.rotation.copy(frame.rotation);o.body.position.set(x,y-pivot,z).applyEuler(frame.rotation);o.body.position.y+=pivot}
    if(o.gun)o.gun.visible=false
    loud=Math.max(loud,(.35+q.heli.s*.5)*(k===2?1.3:1)*Math.max(0,1-o.position.distanceTo(camera.position)/160))
  }
  if(loud>0)sound.buzz(Math.min(1,loud))
  engine.level=Math.min(1,jets)
})
// The camera follows behind; the mouse looks around the plane.
onFrame(506,dt=>{
  if(!h)return seldom
  look+=Math.atan2(Math.sin(p.a-look),Math.cos(p.a-look))*(1-Math.exp(-dt*(own.spec.view?2.5:5)))
  const yaw=look+G.vehicleLook,big=own.spec.view||0,d=(big||12)+Math.abs(h.speed)*.07,dx=Math.sin(yaw),dz=Math.cos(yaw)
  const [cx,cz,top]=keepIn(h,p.x+dx*d,p.z+dz*d)||[p.x+dx*d,p.z+dz*d,1e9] // B2278
  camera.position.set(cx,Math.max(floor(cx,cz)+1.2,p.y+Math.min(top,2.6+big*.1+d*Math.tan(G.pitch))),cz)
  camera.rotation.set(-G.pitch,yaw,0,'YXZ')
})
onKey(27,e=>{
  if(!h)return
  keys.add(e.code)
  if(e.code==='KeyE'&&G.action){e.preventDefault();doHint()}
  return true
})
onPrompt(7,()=>{
  if(!h)return
  if(canLeave(h))return ask('E','Välju lennukist',()=>leave(),true)
  return h.landed?ask('S','Pidurda · siis E väljub',()=>{},true):ask('Shift','Lasku sirgele teele või väljale',()=>{},true)
})
onPrompt(177,()=>{
  if(p.ride||p.seat||p.carry||h||G.heli||G.passenger)return
  for(const q of nearby()){
    if(q.speed||q.alt||!(q.standing||q.doing==='väravas'||q.doing==='hoolduses'))continue
    const c=Math.cos(q.a),s=-Math.sin(q.a),dx=p.x-q.x,dz=p.z-q.z,{half}=frames[q.kind]
    if(Math.abs(dx*c+dz*s)>half+2.4||Math.abs(dx*s-dz*c)>q.length/2+1.5||Math.abs(p.y-q.y)>2.5)continue
    return ask('E',q.kind==='small'?'Istu lennukisse · '+club:'Vii lennuk ära · '+q.name+' · politsei tuleb järele',()=>take(q))
  }
  for(const q of stands){
    const s=state(q)
    if(taken(s,q)||distance(s)>5||Math.abs(p.y-s.y)>3)continue
    return ask('E','Istu lennukisse',()=>board(q))
  }
})
onFrame(307,()=>{
  if(!h)return seldom
  if(w.game)return
  // B1880: the instruments a pilot reads: airspeed, height, climb or sink, and the warnings that matter now.
  const kmh=Math.round(h.speed*3.6),high=Math.round(h.y-floor(h.x,h.z)),slow=!h.landed&&h.speed<own.spec.stall*1.15,quick=!h.landed&&h.speed>own.spec.lift*1.6
  const vs=(h.vy>=0?'+':'')+h.vy.toFixed(1)+' m/s',bank=Math.round(Math.abs(h.roll)*180/Math.PI)
  const note=slow?'SAKKUMISOHT · nina alla, lisa gaasi (W)':h.landed?h.speed>=own.spec.lift*.85?'Space tõstab nina, lennuk tõuseb':'W gaas · S pidur'+(own.spec.reverse?', seistes tagurdab':'')+' · A/D pööre':
    high<40&&h.vy<-.5&&quick?'LIIGA KIIRE MAANDUMISEKS · gaas kinni ja hoia S':high<12&&h.vy<-.5?(h.vy<-own.spec.soft?'LIIGA KIIRE LASKUMINE · tõsta nina (Space)':'maandumine: tiivad otse, nina veidi üles'):
    bank>40?'järsk kallutus · tõmba nina üles või tiivad tagasi (A/D)':'A/D kallutab · Space/Shift nina · W/S gaas'
  G.goal('plane',(slow||quick&&high<40||bank>40?note+' · ':'')+kmh+' km/h · kõrgus '+high+' m · '+vs+' · gaas '+Math.round(h.power*100)+'%'+(slow||quick&&high<40||bank>40?'':' · '+note))
})
onUi(466,()=>{
  for(const q of stands){
    const s=state(q),pilot=s.owner!=null&&(h&&own===q?p:w.others.find(o=>o.id===s.owner&&o.heli?.k===q.k))
    Object.assign(q.mark,pilot?{x:pilot.x,z:pilot.z}:{x:s.x,z:s.z});if(!mapMarks.includes(q.mark))mapMarks.push(q.mark)
  }
})
testApi({plane:{get at(){return h},get key(){return h?own.key:''},get spec(){return h?own.spec:null},state,board,take,leave,hangar,stands,nearby,status}})
