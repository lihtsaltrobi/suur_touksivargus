// B2114: a lorry driven from its cab (first person, the comma key): the inside with its wheel, hands, needles and mirrors, a gearbox by hand
// for who wants it, the retarder, the indicators, the high beams and the wipers. The rules are cab-rules.js, the shape cab-art.js, the look
// cab-paint.js, the picture in the mirrors cab-mirror.js, the sounds cab-sound.js, the radio cab-radio.js. Of the cab there is one, made
// when somebody first sits at a lorry's wheel; the lorries of the traffic know nothing of it. While one looks out of it one's own lorry is
// left out of the picture (by its layer), but not of the sun's maps, the mirrors and what carries it from picture to picture (taa-movers.js).
import {T} from './art.js'
import * as C from './cab-rules.js'
import {cabShape,paneShape,J,WHEEL,HANDS,ELBOWS,PANEL,MIDS,WIPERS,SCREEN} from './cab-art.js'
import {shared,inside,panes,wet,panel,write} from './cab-paint.js'
import {hiss,winkTick,choke,clunk,clack,retarderHum} from './cab-sound.js'
import {lookOf} from './phone-hand.js'
import {wipe,sweep,wipes,stroke} from './parts-rules.js'
import {view as haulView,job,cabKit,tankShare} from './haul.js'
import {byId} from './haul-places.js'
import {firstPerson} from './first-person.js'
import {allowed} from './first-person-rules.js'
import {roofAt,lightNow} from './view.js'
import {nearby} from './shoulder.js'
import {inside as within} from './city.js'
import {lightsIn} from './light-list.js'
import {today} from './weather.js'
import {aboard} from './input.js'
import {setting} from './settings-list.js'
import {offer} from './pad-extras.js'
import {toast} from './hud.js'
import {G,p,w,ui,town,camera as eyes,outside,scene,copter,onFrame,onKey,onUi,testApi,distance,seldom} from './game.js'

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pick=l=>l[Math.floor(Math.random()*l.length)]
// ---- The setting: the gears by themselves or by hand.
const kept='gearbox';let box=(()=>{try{return localStorage.getItem(kept)==='hand'?'hand':'auto'}catch{return 'auto'}})()
export function chooseBox(v){box=v==='hand'?'hand':'auto';own.gear=0;try{localStorage.setItem(kept,box)}catch{}}
setting({id:'gearbox',tab:'juhtimine',order:14,name:'Veoauto käigukast',help:'Käsitsi vahetad käike ise. Püsikiirusega vahetab ikka auto.',
  items:()=>[['auto','Ise'],['hand','Käsitsi']],now:()=>box,pick:chooseBox,reset:()=>chooseBox('auto')})

// ---- What the driver has switched on, for as long as he sits in this lorry.
const own={key:'',gear:0,shiftAt:-9,retard:0,blink:{side:0,turned:0,t:0},high:false,air:{},fuel:.8,glance:0,labour:{},hang:C.hang(),wipe:0,wet:0,a:0,speed:0,lit:false,answered:0,askedAt:0,wide:0}
// on: one looks out of the cab in this picture; side: the indicator (haul.js: the trailer's too); others ask it as G.cab.
// hand: the gears are changed by hand; touch(): what a phone's buttons show.
const cab=G.cab={on:false,at:false,hand:false,wide:0,side:0,lit:false,look,roof,touch:()=>({gears:cab.hand,retard:own.retard,left:own.blink.side>0,right:own.blink.side<0})}
export const atWheel=()=>C.isLorry(p.ride)&&p.room==='city'&&!w.game&&!G.passenger&&!p.seat&&!G.boat&&!G.heli&&!copter.flying
export const byHand=()=>box==='hand'&&!G.cruise
const wants=()=>cab.at&&firstPerson()&&!haulView.cam&&!!G.actors.get('me')&&allowed({passenger:!!G.passenger||aboard(),seated:!!p.seat,drone:copter.flying,bino:!!G.bino})
function leave(){
  if(!cab.at)return
  cab.at=cab.on=cab.hand=false;cab.side=cab.wide=0;G.highBeam=false;own.key='';own.glance=0;delete p.byHand;delete p.retard;retarderHum(0,0)
  const o=G.actors.get('me');if(o?.userData.blinkers?.cab)delete o.userData.blinkers;show(false)
}
const palms={left:{visible:false},right:{visible:false},cab:true}
onFrame(219.5,dt=>{
  if(!atWheel()){leave();return seldom}
  const key=p.ride+'|'+(G.rideId||'')
  if(key!==own.key){
    Object.assign(own,{key,gear:0,retard:0,blink:{side:0,turned:0,t:0},high:false,air:{},glance:0,labour:{},hang:C.hang(),a:p.a,speed:p.speed||0,answered:0})
    let n=7;for(const c of key)n=(n*31+c.charCodeAt(0))%997;own.fuel=.4+.55*n/997
  }
  cab.at=true;cab.hand=byHand();prepare()
  const v=p.speed||0,pedal=G.pedal||0,brake=v>.1&&pedal<0?-pedal:G.keys?.has?.('Space')?1:0
  // The gears.
  if(byHand()&&v>-.3){
    own.gear||=C.fitting(p.ride,v);p.byHand=own.gear
    const r=C.labour(own.labour,{type:p.ride,gear:own.gear,speed:v,pedal},dt)
    if(r){own.gear=p.byHand=r.gear;own.shiftAt=G.elapsed;G.shake=Math.max(G.shake,.16);p.speed=v*.5;choke()}
  }else{delete p.byHand;own.gear=byHand()?1:0}
  p.retard=own.retard;retarderHum(pedal>0?0:own.retard,clamp(Math.abs(v)/25,0,1))
  // The indicators, on the lorry's own lamps and in the dash.
  const turn=Math.atan2(Math.sin(p.a-own.a),Math.cos(p.a-own.a));own.a=p.a
  C.indicate(own.blink,{turn,steer:p.steer||0,speed:v},dt)
  const side=own.blink.side,lit=!!side&&C.lit(own.blink.t);if(lit!==own.lit){own.lit=lit;if(side||cab.side)winkTick(lit)}
  cab.side=side;cab.lit=lit
  const o=G.actors.get('me')
  if(o){if(side){palms.left.visible=lit&&side>0;palms.right.visible=lit&&side<0;o.userData.blinkers=palms}else if(o.userData.blinkers?.cab)delete o.userData.blinkers}
  G.highBeam=own.high
  if(own.high)answered()
  if(C.airOf(own.air,{brake,speed:v},dt))hiss(.8)
  const tank=tankShare();own.fuel=tank??C.fuelOf(own.fuel,Math.abs(v)*dt) // B2115: one's own lorry has a real tank
  const ax=dt>0?clamp((v-own.speed)/dt,-9,9):0;own.speed=v;C.swing(own.hang,clamp(v*(p.yaw||0),-9,9),-ax,dt)
  if(own.glance&&Math.abs(G.vehicleLook||0)<.04)own.glance=0 // the view came back ahead by itself
  own.wide=C.wider(cab.on?v:9,own.wide,dt);cab.wide=own.wide<.02?0:own.wide
})
// Somebody who comes towards one has his say about the high beams, seldom.
function answered(){
  if(G.elapsed<own.askedAt||lightNow.sky>.45)return
  own.askedAt=G.elapsed+.7;const s=Math.sin(p.a),c=Math.cos(p.a),since=G.elapsed-(own.answered||-99)
  for(const q of town.about.cars){
    const a=q.actor;if(!a||q.stolen||!(q.speed>2))continue
    const dx=a.position.x-p.x,dz=a.position.z-p.z
    if(C.answers({ahead:-dx*s-dz*c,side:dx*c-dz*s,facing:Math.cos(a.rotation.y-p.a)},since,Math.random())){own.answered=G.elapsed;toast(pick(C.flashes));return}
  }
}

// ---- Keys. All of them mean this only at a lorry's wheel, and before whoever else has the key (boats.js B, weapons-play.js Q).
const act={
  up(by=1){if(!byHand())return false;const g=C.shifted(p.ride,own.gear||1,by);if(g===own.gear)return true;own.gear=g;own.shiftAt=G.elapsed;clunk();return true},
  retard(){own.retard=C.nextStep(own.retard);clack();toast(C.retardWords[own.retard]);return true},
  blink(side){own.blink=C.point(own.blink,side);clack();return true},
  high(){own.high=!own.high;clack();toast(own.high?'Kaugtuled põlevad':'Lähituled');return true},
  glance(){if(!cab.on)return false;own.glance=(own.glance+1)%C.glances.length;G.vehicleLook=C.glances[own.glance];G.lookedAt=G.elapsed;return true}
}
export {act}
onKey(48.5,e=>{
  if(!cab.at||ui.modal||e.ctrlKey||e.metaKey||e.altKey)return
  const k=e.code
  if(k==='ShiftLeft'||k==='ShiftRight'||k==='KeyZ')return e.repeat?byHand():act.up(k==='KeyZ'?-1:1)||undefined
  if(k==='KeyU'&&G.action?.key==='U')return
  const f={KeyB:()=>act.retard(),KeyQ:()=>act.blink(1),KeyT:()=>act.blink(-1),KeyU:()=>act.high(),KeyG:()=>act.glance()}[k]
  if(f)return e.repeat||f()||undefined
})
offer('KeyB',()=>cab.at&&'Aeglusti · '+(own.retard?own.retard+(own.retard<3?' → '+(own.retard+1):' → väljas'):'väljas'))
offer('KeyQ',()=>cab.at&&(own.blink.side>0?'Vasak suunatuli välja':'Vasak suunatuli'))
offer('KeyT',()=>cab.at&&(own.blink.side<0?'Parem suunatuli välja':'Parem suunatuli'))
offer('KeyU',()=>cab.at&&G.action?.key!=='U'&&(own.high?'Kaugtuled välja':'Kaugtuled'),null,true)
offer('KeyG',()=>cab.on&&['Vaata paremasse peeglisse','Vaata vasakusse peeglisse','Vaata ette'][own.glance])

// ---- The cab itself: made in small steps while one sits down, then warmed up for some pictures without being seen.
let made=null,making=null,warm=0
function* build(kit){
  const S=cabShape(kit);yield
  const lit=S.light();while(!lit.next().done)yield
  const geo=new T.BufferGeometry(),a=(name,list,n)=>geo.setAttribute(name,new T.BufferAttribute(new Float32Array(list),n))
  a('position',S.pos,3);a('normal',S.nor,3);yield
  a('color',S.col,3);a('how',S.how,4);yield
  const Q=paneShape(),flat=new T.BufferGeometry();flat.setAttribute('position',new T.BufferAttribute(new Float32Array(Q.pos),3));flat.setAttribute('spot',new T.BufferAttribute(new Float32Array(Q.uv),3));flat.setIndex(Q.index)
  const {x,x1,y0,y1,z0,z1}=SCREEN,glass=new T.BufferGeometry();glass.setAttribute('position',new T.BufferAttribute(new Float32Array([-x,y0,z0-.012,x,y0,z0-.012,x1,y1,z1-.012,-x1,y1,z1-.012]),3));glass.setIndex([0,1,2,0,2,3])
  panel(MIDS,C.SPAN);yield
  const group=new T.Group();group.name='lorry cab';group.matrixAutoUpdate=false
  const mesh=(g,m,name,order)=>{const o=new T.Mesh(g,m);o.name=name;o.frustumCulled=false;o.castShadow=o.receiveShadow=false;o.renderOrder=order;group.add(o);return o}
  // Drawn first of all: what it covers of the city is then not painted at all.
  const body=mesh(geo,inside,'lorry cab',-3);mesh(flat,panes,'lorry panes',-3);const drops=mesh(glass,wet,'lorry drops',3);drops.visible=false
  body.onBeforeRender=(r,s,c)=>{if(seen)shared.toEye.value.multiplyMatrices(c.matrixWorldInverse,base)}
  outside.add(group);warm=0
  return {group,body,drops,kit:kit.join()}
}
function prepare(){
  // B2115: what the driver has bought for the cab is part of its one mesh: it is made anew when that changes.
  const kit=cabKit();if(made&&made.kit!==kit.join()){made.group.removeFromParent();for(const o of made.group.children)o.geometry.dispose();made=null;show(false)}
  if(made){if(warm<120&&!cab.on){warm++;if(!seen){shared.toEye.value.makeScale(0,0,0);made.group.visible=made.drops.visible=warm<120}}return}
  making??=build(kit);const r=making.next();if(r.done){made=r.value;making=null}
}
const ready=()=>!!made&&warm>=8

// ---- Where the eyes are (view.js asks, in place of the bonnet's camera).
const base=new T.Matrix4(),back=new T.Matrix4(),q=new T.Quaternion(),turned=new T.Quaternion(),turnBy=new T.Euler(0,0,0,'YXZ'),at=new T.Vector3(),one=new T.Vector3(1,1,1),m=new T.Matrix4(),n=new T.Matrix4(),v3=new T.Vector3()
function placed(o){
  q.setFromEuler(o.rotation);base.compose(o.position,q,one)
  const l=C.lorries[p.ride];base.multiply(m.makeTranslation(0,l.y,l.z));back.copy(base).invert()
}
function look(camera){
  if(!wants()||!ready())return false
  const o=G.actors.get('me');placed(o)
  const g=C.gaze(G.vehicleLook,G.pitch);camera.position.set(g.x,g.y,g.z).applyMatrix4(base)
  camera.quaternion.copy(q).multiply(turned.setFromEuler(turnBy.set(g.pitch,g.yaw,0,'YXZ')))
  return true
}
// The rain falls round the camera: not in here (weather.js leaves out what lies under a roof).
function roof(x,z){
  if(cab.on){const e=back.elements,h=G.actors.get('me')?.position.y??p.y,a=e[0]*x+e[4]*h+e[8]*z+e[12],b=e[2]*x+e[6]*h+e[10]*z+e[14];if(Math.abs(a)<1.24&&b>-.1&&b<2.6)return h+99}
  return roofAt(x,z)
}

// ---- Each picture, once the camera has its last word (camera-blend.js 595).
let seen=false,marked=null,markAt=0,lens=null,sun=null,shade=1,shadeAt=0,sunny=1,covered=0
const LAYER=1
function mark(o,on){o.traverse(c=>{if(!c.isLight)c.layers.set(on?LAYER:0)})}
function show(on){
  if(seen===on&&!on)return
  const o=G.actors.get('me')
  if(marked&&(marked!==o||!on)){mark(marked,false);marked=null}
  if(on&&o&&(marked!==o||G.elapsed>markAt)){
    marked=o;markAt=G.elapsed+.4;mark(o,true)
    if(!lens){lens=[];lightsIn(scene,lens);sun=lens.find(l=>l.isDirectionalLight);for(const l of lens)l.shadow?.camera.layers.enable(LAYER)}
  }
  if(!on&&made)made.group.visible=false
  seen=cab.on=on
}
onFrame(595.6,()=>{
  if(!cab.at)return seldom
  if(!wants()||!ready()){show(false);return}
  const o=G.actors.get('me'),c=eyes.position;placed(o);at.copy(c).applyMatrix4(back)
  const on=Math.abs(at.x)<1.3&&at.y>.2&&at.y<2.4&&at.z>.2&&at.z<2.5
  show(on);if(!on)return
  G.tool=['Parem peegel','Vasak peegel','Ette'][own.glance] // the phone's button for G
  made.group.visible=true;light();pose()
})

// The light in there: the sky through the panes, the sun if no house stands before it, the glow of the dials in the dark.
function light(){
  const dt=1/60,day=lightNow.sky;covered+=((roofAt(p.x,p.z)>p.y+3.4?1:0)-covered)*.06
  const l=C.daylight(day,covered,today.cloud),fog=scene.fog.color
  shared.sky.value.set(l*(.72+.5*fog.r),l*(.72+.5*fog.g),l*(.74+.55*fog.b)).multiplyScalar(1.25)
  shared.glow.value+=(C.dimmer(l)-shared.glow.value)*.08
  if(sun){
    v3.copy(sun.position).sub(sun.target.position).normalize()
    if(G.elapsed>shadeAt){shadeAt=G.elapsed+.22;shade=v3.y>.02&&!blocked(v3)?1:0}
    sunny+=(shade*(1-covered)-sunny)*Math.min(1,dt*7)
    const k=sun.intensity*.62*sunny;shared.sunTone.value.set(sun.color.r*k,sun.color.g*k,sun.color.b*k)
    v3.transformDirection(back);shared.sunWay.value.copy(v3)
  }
  const L=shared.lamps.value;L.set(cab.lit&&cab.side>0?1:0,cab.lit&&cab.side<0?1:0,own.high?1:0,own.retard?1:0)
}
function blocked(way){
  for(let d=5;d<70;d+=d<20?4:9){const x=p.x+way.x*d,z=p.z+way.z*d,y=p.y+2.4+way.y*d;if(y>p.y+45)return false;for(const b of nearby(G.solids||G.walls,x,z,1))if(b.h>y&&!(b.base>y)&&within(b,x,z))return true}
  return false
}
const joints=shared.joint.value,rx=(a,t=m)=>t.makeRotationX(a),set=(j,x,y,z)=>joints[j].makeTranslation(x,y,z)
const X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3(),wrist=[new T.Vector3(),new T.Vector3()],lever=new T.Vector3(),wheelAt=new T.Matrix4()
let dressed='',drawnAt=-9,revs=.18
function hand(i,turn,reach){
  const a=HANDS[i]+turn,s=i?-1:1,c=Math.cos(a),k=Math.sin(a)
  X.set(c*.8-k*.5*s,.1,-k*.8-c*.5*s).normalize();Y.set(0,1,0).addScaledVector(X,-X.y).normalize();Z.crossVectors(X,Y)
  n.makeBasis(X,Y,Z).setPosition(c*WHEEL.R,0,-k*WHEEL.R);const h=joints[i?J.handR:J.handL].multiplyMatrices(wheelAt,n)
  if(reach>0){const e=h.elements;e[12]+=(lever.x-e[12])*reach;e[13]+=(lever.y+.01+.05*Math.sin(reach*Math.PI)-e[13])*reach;e[14]+=(lever.z-e[14])*reach}
  const from=wrist[i].set(.12,-.002,0).applyMatrix4(h);Z.set(...ELBOWS[i]).sub(from);const long=Z.length();Z.multiplyScalar(1/long)
  X.set(0,1,0).cross(Z).normalize();Y.crossVectors(Z,X);Z.multiplyScalar(long);joints[i?J.armR:J.armL].makeBasis(X,Y,Z).setPosition(from)
}
function pose(){
  const v=p.speed||0,steer=clamp(p.steer||0,-1,1)/(1+(v/11)**2*.8),turn=steer*2.7
  wheelAt.makeTranslation(...WHEEL.p).multiply(rx(WHEEL.tilt));joints[J.wheel].multiplyMatrices(wheelAt,n.makeRotationY(turn))
  const since=G.elapsed-own.shiftAt,push=since<.62?Math.sin(clamp(since/.62,0,1)*Math.PI):0
  set(J.gear,.1,.6,.9).multiply(rx((own.gear%2?.14:-.14)*(byHand()?1:0)-.12+push*.08)).multiply(n.makeRotationZ(-.1));lever.set(0,.3,0).applyMatrix4(joints[J.gear])
  hand(0,clamp(turn,-.8,.8),0);hand(1,clamp(turn,-.8,.8),Math.min(1,push*1.5))
  set(J.winker,-.465,.91,.64).multiply(n.makeRotationZ(.2*own.blink.side));set(J.retard,-.375,.91,.64).multiply(n.makeRotationZ(-.11*own.retard))
  revs+=((p.rpm||.18)-revs)*.25
  C.dials({speed:v,rpm:revs,fuel:own.fuel,air:own.air.air??1}).forEach((a,i)=>set(J.speed+i,...PANEL.p).multiply(rx(-PANEL.tilt)).multiply(n.makeTranslation(MIDS[i][0],MIDS[i][1],.004)).multiply(n.makeRotationZ(a)))
  const {a,b}=own.hang,sway=Math.sin(G.elapsed*1.7)*.012*Math.min(1,Math.abs(v)/3)
  set(J.pennant,.18,1.95,.42).multiply(n.makeRotationZ(a[0]+sway)).multiply(rx(a[1]))
  joints[J.tail].copy(joints[J.pennant]).multiply(n.makeTranslation(0,-.172,0)).multiply(n.makeRotationZ(clamp(b[0]-a[0],-.6,.6)+sway)).multiply(rx(clamp(b[1]-a[1],-.6,.6)))
  set(J.moose,.62,1.145,.338).multiply(n.makeRotationY(-.5)).multiply(rx(clamp(-b[1]*.5,-.3,.3)+Math.sin(G.elapsed*9)*Math.min(.05,(G.rough||0)*1.4))).multiply(n.makeRotationZ(clamp(-b[0]*.6,-.35,.35)))
  weather();dress()
  if(G.elapsed-drawnAt>.25){drawnAt=G.elapsed;const j=job(),to=j&&byId[j.to];write(C.screen({gear:p.gear||1,byHand:byHand(),speed:v,set:G.cruise?.set??null,left:j?.on&&to?distance(to):null,minutes:G.minutes,retard:own.retard,tip:byHand()?C.advice(p.ride,own.gear||1,v):0}))}
}
let wetAt=0
function weather(){
  const now=G.elapsed,dt=clamp(now-wetAt,0,.1),rain=covered>.5?0:today.rain;wetAt=now
  own.wipe=wipe(own.wipe,rain,dt,1);own.wet+=((wipes(rain)?.55+.45*rain:0)-own.wet)*(1-Math.exp(-dt*(rain>own.wet?.5:.12)))
  const lean=Math.atan2(SCREEN.z1-SCREEN.z0,SCREEN.y1-SCREEN.y0);WIPERS.forEach((q,i)=>set(J.wipeL+i,q.x,.965,SCREEN.z0-.034).multiply(rx(lean)).multiply(n.makeRotationZ(q.from+sweep(own.wipe))))
  const on=own.wet>.03;made.drops.visible=on;if(!on)return
  const u=wet.uniforms;u.wipe.value.set(own.wipe,own.wipe>0||wipes(rain)?1:0,rain>.55?1.15:rain>.2?1.7:2.6,own.wet);u.rain.value.set(.25+rain*.75,now*(.3+Math.abs(p.speed||0)*.03)%64,today.snow?1:0,0)
}
function dress(){
  const key=[p.color,p.look,p.ride,JSON.stringify(p.profile||{})].join('|');if(key===dressed)return;dressed=key
  const l=lookOf(p.look,p.profile||{}),c=new T.Color(),[,paint,skin,sleeve]=shared.tint.value,put=(to,v)=>{c.set(v);to.set(c.r,c.g,c.b)}
  put(paint,p.color??0x8a3b34);put(skin,l.skin);put(sleeve,l.sleeve??l.skin)
}
testApi({cab:{get on(){return cab.on},get at(){return cab.at},get ready(){return ready()},get own(){return own},get box(){return box},chooseBox,act,get draws(){return made&&seen?made.group.children.filter(o=>o.visible).length:0},shared,get wide(){return cab.wide}}})
export {own,stroke}
onUi(63.5,()=>{const t=document.getElementById('gear');if(t){const s=cab.at&&byHand()&&!cab.on?C.screen({gear:p.gear||1,byHand:true,speed:p.speed||0,tip:C.advice(p.ride,own.gear||1,p.speed||0)}).gear:'';if(t.textContent!==s){t.textContent=s;t.hidden=!s}}})
