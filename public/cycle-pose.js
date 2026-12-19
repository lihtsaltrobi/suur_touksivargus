// B1393: puts a rider on a bicycle or a board: the players' figures (cycle.js) and the street folk (city.js).
import {T} from './art.js'
import {pose,crank} from './cycle-rules.js'
import {toward,linearRate} from './frame-rules.js'

const hips=new T.Vector3(),hip=.91
// B1636: the speed and the bend ease at the rates of the old min(1,dt*6) and min(1,dt*5) at 60 Hz, alike at any frame rate.
const pace=linearRate(6),lean=linearRate(5)
// joints: of person() or pedestrian(); q: from pose().
export function settle({body,legs,shins,arms,forearms},q){
  // The torso turns about the hips, as hinge() in art.js does for a walker.
  body.rotation.set(...q.body,'YXZ');body.position.set(0,hip+q.up,q.back).sub(hips.set(0,hip,0).applyEuler(body.rotation))
  const a=q.body[1],C=Math.cos(a),S=Math.sin(a)
  for(const i of [0,1]){
    const side=i?1:-1,x=side*(a?.17:.1),[bend,knee,out]=q.legs[i]
    legs[i].position.set(x*C,hip+q.up,q.back-x*S);legs[i].rotation.set(bend,a,out,'YXZ');shins[i].rotation.set(knee,0,0)
    arms[i].rotation.set(q.arms[0],0,side*q.arms[2]);forearms[i].rotation.set(q.arms[1],0,0)
  }
}
const kept=new WeakMap(),heading=o=>{let a=0;for(let q=o;q?.parent;q=q.parent)a+=q.rotation.y;return a}
// How far the cranks have turned (close by exactly as parts.js shows them) and the kicks of a skateboarder.
function state(o,model,type,speed,time){
  const s=kept.get(o)||{turn:0,push:9,v:0,at:time,a:heading(o),bend:0};kept.set(o,s)
  const dt=Math.min(.1,Math.max(0,time-s.at));s.at=time
  s.turn=model.userData.turned??s.turn-speed*dt/crank.radius;s.push+=dt
  // One kicks off again while the board is slow or picking up speed.
  if(type==='Skate'&&s.push>1.3&&speed>.3&&speed>s.v-.05&&(speed<3.6||speed>s.v+.1))s.push=0
  s.v+=(speed-s.v)*toward(pace,dt)
  // B1448: how far a quad rider leans into the bend, from the turning of the vehicle itself.
  const a=heading(o);if(dt>0){const by=Math.atan2(Math.sin(a-s.a),Math.cos(a-s.a))/dt;s.bend+=(Math.max(-.32,Math.min(.32,by*speed/14))-s.bend)*toward(lean,dt)}
  s.a=a
  return {turn:s.turn,push:s.push,time,speed,bend:s.bend||0}
}
// o: the figure with its joints; model: the group the vehicle was drawn in.
export const roll=(o,model,type,speed,time)=>settle(o.userData.joints,pose(type,state(o,model,type,speed,time)))
