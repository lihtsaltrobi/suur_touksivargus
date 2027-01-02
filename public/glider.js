// B1510: paragliding from high places. A rental box on the Patkuli viewing platform and on the roof of Toompuiestee 35
// (the stairwell goes up there now) hands out a wing for €5 with E. Jump or step off, and Space in the air opens it
// once there are a few metres under the feet: the pilot glides at about 10 m/s and sinks 1.2 m/s, A and D turn, W
// flies faster, S slower, and the wind drifts him. He lands on the ground, on a roof or in the water (and swims); a
// wall folds the wing for a moment and hurts a little. The wing is carried until a flight lands. Rules in
// glider-rules.js; others see the canopy through the bank in the position snapshot (p.glide).
import {T,group,box,sign} from './art.js'
import {local,inside} from './city.js'
import {nearby} from './shoulder.js'
import {toast} from './hud.js'
import {damage} from './wounds.js'
import {now} from './season.js'
import {citySeconds} from './clock.js'
import * as sound from './sound.js'
import {G,onFrame,onKey,onPrompt,ask,testApi,p,w,net,town,stats,outside,floor,roof,down,distance,seldom} from './game.js'
import {spots,fee,canOpen,windAt,open,fly,hitWall,land,said} from './glider-rules.js'
import {airAt,lee} from './glider-course-rules.js'

let wing=null,carried=false,last=null
// B1944: the points flight (glider-course.js) sets these: menu(take) at the Patkuli box, whether this flight is one, landed().
export const flight={menu:null,scored:()=>false,landed(){},flying:()=>!!wing}
const roofTop=()=>town.current(0,0)?.officeTop||0
// Where each rental box stands in the world, once the ground or the roof under it is built.
function where(s){
  if(s.u!=null){const q=local(s.u,s.v),y=roofTop();return y?{x:q.x,z:q.z,y}:null}
  const y=town.current(s.x,s.z)?floor(s.x,s.z,99):0
  return y>0?{x:s.x,z:s.z,y}:null
}
const built=new Map()
// The box: an orange locker with a folded wing on top and its sign.
function kiosk(s,at){
  const g=group(outside,at.x,at.y,at.z,s.u!=null?Math.PI/4:s.a)
  box(g,0xe8732c,0,.6,0,1.1,1.2,.7);box(g,0x2b2f36,0,1.23,0,1.2,.06,.8)
  box(g,0x2a6fdb,0,1.42,0,.9,.3,.5);box(g,0xf2c12e,0,1.42,0,.92,.08,.52)
  for(const d of [0,Math.PI])sign(g,'PARAPLAAN €'+fee,0,.8,d?-.362:.362,1,.26,'#2b2f36','#ffffff').rotation.y=d
  return g
}
onFrame(216,()=>{
  if(w.game||p.room!=='city')return
  for(const s of spots){
    const at=where(s),had=built.get(s.id)
    if(!at||had&&Math.abs(had.position.y-at.y)<.05)continue
    had?.removeFromParent();built.set(s.id,kiosk(s,at))
  }
  return seldom
})
export const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.carry&&!G.passenger&&!G.heli&&!G.boat&&!down()
function take(){
  if(carried)return toast('Paraplaan on juba seljas')
  if(stats.money<fee)return toast('Paraplaan maksab €'+fee+' · raha ei jätku')
  stats.money-=fee;carried=true;sound.blip()
  toast('Paraplaan seljas · hüppa alla · Space avab õhus')
}
onPrompt(153,()=>{
  if(!free()||!G.grounded)return false
  for(const s of spots){
    const at=where(s)
    if(at&&distance(at)<2.2&&Math.abs(p.y-at.y)<2)return ask('E',carried?'Paraplaan on seljas · hüppa alla · Space avab õhus':'Laenuta paraplaan · €'+fee,carried||s.u!=null||!flight.menu?take:()=>flight.menu(take))
  }
})
// The ground under a point at height y: the terrain, or a roof no higher than a step above y.
function ground(x,z,y){
  let at=floor(x,z,y)+.09,top=false
  for(const b of nearby(G.walls,x,z,1))if(inside(b,x,z)){const h=roof(b,x,z);if(h<=y+.32&&h>at){at=h;top=true}}
  return {y:at,roof:top}
}
const blocked=(x,z,y)=>nearby(G.walls,x,z,4).some(b=>b.h>y+.32&&inside(b,x,z,.32)&&roof(b,x,z)>y+.32)
export const high=()=>p.y-ground(p.x,p.z,p.y).y
function close(){wing=null;delete p.glide}
function unfold(){
  wing=open(p.a,G.vy,6);p.glide=0
  delete p.jump;delete p.landed
  sound.blip();toast('Kuppel avaneb · A ja D pööravad, W kiiremini, S aeglasemalt')
  net.update()
}
// B1944: into the air at s {x,y,z,a,speed,vy} with the wing full.
export function launch(s){
  Object.assign(p,{x:s.x,y:s.y,z:s.z,a:s.a,glide:0,fall:0,moving:false,swimming:false})
  delete p.jump;delete p.landed;delete p.bench
  wing={...open(s.a,s.vy,s.speed),fill:1};carried=false
  G.vy=s.vy;G.air=1;G.grounded=false;G.wall=null;G.pitch=0
  sound.blip();net.update()
}
// Space in the air with a wing on the back, before the jump and the wall jump (movement.js, 100).
onKey(96,e=>{
  if(e.code!=='Space'||wing||!carried||!free()||G.grounded)return
  if(!canOpen({carried,air:G.air,high:high(),swimming:p.swimming}))return
  e.preventDefault();unfold();return true
})
onPrompt(204,()=>{
  if(wing||!carried||!free()||G.grounded)return false
  if(canOpen({carried,air:G.air,high:high(),swimming:p.swimming}))return ask('Space','Ava paraplaan',()=>{})
})
function finish(g){
  const water=town.water(p.x,p.z),kind=water?'water':g.roof?'roof':now.season==='winter'?'snow':'ground'
  const end=land(wing,kind)
  last={...end,at:net.now(),x:p.x,y:p.y,z:p.z}
  close();carried=false
  G.vy=0;G.air=0;G.grounded=!water;G.wall=null
  if(end.harm)damage(end.harm,null,'Kukkumine')
  if(end.stumble){p.fall=net.now();sound.thud(4)}
  if(!flight.scored()||end.harm)toast(said[end.kind]+(end.harm?' · −'+end.harm+' elu':''))
  net.update()
  flight.landed()
}
// One frame of the flight, from movement.js move() in place of walking; false hands the frame back to walking.
G.glide=(dt,{forward,side,arrow})=>{
  if(!wing)return false
  if(!free()){close();return false}
  // B1944: movement.js finds the water a little above its floor, so a landing in it ends here (it went unsaid before).
  if(p.swimming){finish({roof:false});return false}
  wing.a=p.a // the mouse turns the wing too
  // B1944: over Toompark the air also rises in one place and blows across in another; a points flight has little wind else.
  const day=windAt(G.wind,citySeconds(net.now(),net.epoch),p.x,p.z),wind=flight.scored()?lee(day):day,own=airAt(p.x,p.y,p.z)
  const m=fly(wing,{steer:arrow-side,trim:forward},{x:wind.x+own.x,y:own.y,z:wind.z+own.z},dt)
  const x=p.x+m.dx,z=p.z+m.dz
  p.y+=m.dy
  if(blocked(x,z,p.y)){
    if(wing.limp<=0){
      const harm=hitWall(wing)
      sound.thud(6);toast('Prõmm! Sein ees · kuppel vajus kokku'+(harm?' · −'+harm+' elu':''))
      if(harm)damage(harm,null,'Kukkumine')
    }
  }else{p.x=x;p.z=z}
  p.a=wing.a;p.glide=Math.round(wing.bank*100)/100;p.moving=false
  G.vy=wing.vy;G.grounded=false;G.air+=dt;G.wall=null;G.kick=0
  const g=ground(p.x,p.z,p.y)
  if(p.y<=g.y){p.y=g.y;finish(g)}
  return true
}
// Cut away when something else takes the pilot (a knockout, a car, a minigame, a room).
onFrame(219,()=>{if(!wing)return seldom;if(!free()||p.room!=='city')close()})

// The canopy over a pilot, for every player whose snapshot has the bank (sync.js).
// B1944: no depth: with it TAA (taa.js) carried all that is seen between the lines along with the pilot, and tore it.
const lineMaterial=new T.LineBasicMaterial({color:0x2b2f36,transparent:true,depthWrite:false})
const cells=[0xe8732c,0xf2c12e,0x2a6fdb,0xf2c12e,0xe8732c,0xf2c12e,0x2a6fdb,0xf2c12e,0xe8732c]
function canopy(o){
  const g=group(o),r=7.2,points=[]
  cells.forEach((c,i)=>{
    const t=(i-(cells.length-1)/2)*.13,x=Math.sin(t)*r,y=1.3+Math.cos(t)*r
    box(g,c,x,y,-.6,1.02,.22,2.6).rotation.z=-t
    for(const z of [-1.4,.2])points.push(Math.sign(x)*.2,1.45,0,x,y-.12,z)
  })
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  const lines=new T.LineSegments(geo,lineMaterial);lines.userData.tileGeometry=true;g.add(lines)
  return g
}
export function drawWing(o,q){
  const on=Number.isFinite(q.glide)&&!q.ride&&!!o.body
  if(!on){if(o.wing)o.wing.visible=false;return}
  o.wing??=canopy(o)
  o.wing.visible=true
  o.wing.rotation.z=q.glide*.35
  // Sitting in the harness with both hands up on the brake lines.
  const {legs,shins,arms,forearms}=o.body.userData.joints
  for(const i of [0,1]){
    const side=i?1:-1
    legs[i].rotation.x=1.25;shins[i].rotation.x=-.9
    arms[i].rotation.set(0,0,side*2.6)
    forearms[i].rotation.x=.3
  }
}
testApi({glider:{spots,where,take,unfold,get carried(){return carried},set carried(v){carried=!!v},
  get flying(){return !!wing},get wing(){return wing&&{...wing}},get last(){return last},high,
  get canOpen(){return canOpen({carried,air:G.air,high:high(),swimming:p.swimming})}}})
