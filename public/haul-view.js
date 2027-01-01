// B2113: the driver's eyes behind a lorry with a trailer (KeyG, haul.js): the camera at the trailer's back with its lines, and the mirror on
// the side to which the trailer has turned. As in a real cab the picture is mirrored, so left stays left. The plain view stands further
// back and higher than behind a car: over the trailer one has to see the road and the bend between the two.
import * as H from './haul-rules.js'
import {guide} from './haul-art.js'
import {view,job,t,atWheel} from './haul.js'
import {nearby} from './shoulder.js'
import {finishing,turned} from './finish-rules.js' // B2431
import {inside} from './city.js'
import {firstPerson} from './first-person.js'
import {onFrame,G,seldom,p,w,camera,renderer,outside,floor} from './game.js'

let flipped=false,arm=17
function mirror(on){if(on===flipped)return;flipped=on;if(finishing()){turned.on=on;return}renderer.domElement.style.transform=on?'scaleX(-1)':''}
view.on=n=>{if(!n){mirror(false);guide().visible=false}}
function high(dt){
  if(firstPerson()||G.zoom>.02||w.game)return
  const yaw=camera.rotation.y,sx=Math.sin(yaw),sz=Math.cos(yaw),near=nearby(G.walls,p.x,p.z,21);let d=17.5,up=8.4+Math.max(-3,Math.min(6,G.pitch*14))
  // A house in the way: in front of it if it is tall, over it if it is low.
  for(let u=6;u<=d;u+=.5){const x=p.x+sx*u,z=p.z+sz*u;for(const b of near)if(b.h>p.y+up&&!(b.base>p.y+up)&&inside(b,x,z,.3)){if(b.h<p.y+13)up=b.h-p.y+.6;else{d=u-.6;break}}}
  arm=d<arm?d:arm+(d-arm)*Math.min(1,dt*2);const x=p.x+sx*arm,z=p.z+sz*arm
  camera.position.set(x,Math.max(p.y+up,floor(x,z,p.y+up)+1.5),z);camera.rotation.x=-Math.atan2(camera.position.y-p.y-1.2,arm+7)
}
onFrame(500.4,dt=>{
  if(!view.cam){if(!atWheel()||job()?.step==='over')return seldom;return high(dt)}
  if(!atWheel()||w.game||!job()){view.cam=0;view.on(0);return}
  mirror(true)
  const on=job().on&&t,s=on?t:{x:p.x,z:p.z,a:p.a},d=on?H.TAIL:3.05,lines=guide()
  if(view.cam===1){
    const [x,z]=H.along(s,d-.15),y=floor(x,z,p.y+1),[u,v]=H.along(s,d),[e,f]=H.along(s,d+6)
    camera.position.set(x,y+(on?3.55:2.5),z);camera.rotation.set(-.74,s.a+Math.PI,0,'YXZ')
    if(lines.parent!==outside)outside.add(lines)
    lines.visible=true;lines.position.set(u,y+.1,v);lines.rotation.set(-Math.atan2(floor(e,f,p.y+1)-y,6),s.a,0,'YXZ')
  }else{
    lines.visible=false
    // Turned left of the lorry (a larger heading) its tail comes out on the right.
    const bend=on?H.bendOf(t,p):0,side=bend>.02?1:-1,c=Math.cos(p.a),n=Math.sin(p.a)
    camera.position.set(p.x+c*side*1.72-n*2.1,p.y+2.75,p.z-n*side*1.72-c*2.1);camera.rotation.set(-.16,p.a+Math.PI+side*.13+bend*.35,0,'YXZ')
  }
})
