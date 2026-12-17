import {T,box,cyl,group,batch,ink,white} from '../../art.js'
import {solid} from '../../city.js'
import {along,frame} from '../../venues.js'
// The basketball court at Vana-Kalamaja 9 in Kalamaja, OSM way 26904027 (leisure=pitch,
// sport=basketball, two hoops; © OpenStreetMap contributors, ODbL 1.0, retrieved 2026-12-16).
// It is 30 × 18.5 m. The room uses the court's own frame: the west hoop's rim at (0,-6), its
// baseline at z −7.6, the centre line at z 7.4 and the east hoop mirrored at z 20.8.
export const court=frame(133.1,-577.86,1.378)
// The marker stands in the gap of the west side fence, on the footpath beside the court.
const door=court.world(-11.2,7.4)
export const manifest={name:'Viis miinust',at:along(door.x,door.z),icon:'●',color:0xff993a,peaceful:true}
let w,ball,charging,shot,seen,spot,ground
// The loose ball waits on the court just inside the side gap, within reach of a player who walks in.
const rest=[-7.8,.37,7.4]
function ring(g,r,y,z,c,arc=Math.PI*2,turn=0){
  const ring=new T.Mesh(new T.TorusGeometry(r,.05,8,56,arc).rotateZ(turn),new T.MeshStandardMaterial({color:c}))
  ring.userData.own=true;ring.rotation.x=Math.PI/2;ring.position.set(0,y,z);g.add(ring)
}
// One half of the court: key, free-throw line, three-point arc and the hoop on its post.
function half(g){
  box(g,0xcd6a51,0,.055,-4.7,4.9,.02,5.8)
  box(g,white,0,.065,-1.8,4.9,.02,.08)
  const cut=Math.asin(1.6/6.75)
  ring(g,6.75,.065,-6,white,Math.PI+2*cut,-cut)
  cyl(g,ink,0,1.7,-8.1,.18,3.4,.18)
  box(g,ink,0,3.3,-7.3,.12,.12,1.6)
  box(g,white,0,3.5,-6.52,1.8,1.05,.08)
  box(g,ink,0,3.35,-6.47,.6,.45,.03)
  box(g,white,0,3.35,-6.443,.51,.363,.031)
  box(g,0xff5522,0,3.052,-6.448,.251,.086,.165)
  box(g,0x246177,0,.785,-8.1,.378,1.49,.372)
  for(const d of [-1,1])box(g,ink,d*.418,3.503,-6.947,.087,.089,1.181).rotation.y=d*.755
  ring(g,.42,3.05,-6,0xff5522)
  // Two runs of crossed cords, open below the basket.
  for(let i=0;i<10;i++)for(const d of [-1,1]){
    const a=i*Math.PI/5,b=a+d*.53
    const x=.41*Math.cos(a),z=.41*Math.sin(a),u=.247*Math.cos(b),v=.247*Math.sin(b)
    const net=box(g,white,(x+u)/2,2.803,-6+(z+v)/2,.022,.022,Math.hypot(u-x,.494,v-z))
    net.lookAt(g.localToWorld(new T.Vector3(u,2.556,-6+v)))
  }
}
// The court as it stands in the city, drawn in court coordinates.
function draw(g){
  box(g,0x4f5d63,0,-.18,7.4,21,.42,33)
  box(g,0x418c88,0,-.17,7.4,18.5,.44,30)
  for(const d of [-1,1]){
    box(g,white,d*9.25,.065,7.4,.08,.02,30)
    box(g,white,0,.065,7.4+d*15,18.5,.02,.08)
  }
  box(g,white,0,.065,7.4,18.5,.02,.08)
  ring(g,1.8,.065,7.4,white)
  half(g);half(group(g,0,0,14.8,Math.PI))
  // A ball-stop fence behind each hoop and a low rail along the sides, open at the centre line.
  for(const z of [-8.6,23.4]){
    for(let x=-10.25;x<=10.3;x+=4.1)cyl(g,ink,x,1.6,z,.1,3.2,.1)
    for(const y of [1,2.1,3.2])box(g,0x2c3a44,0,y,z,20.5,.06,.06)
  }
  for(const d of [-1,1])for(const [a,b] of [[-8.6,5.4],[9.4,23.4]]){
    for(let z=a;z<=b+.05;z+=(b-a)/4)cyl(g,ink,d*10.25,.6,z,.1,1.2,.1)
    for(const y of [.55,1.15])box(g,0x2c3a44,d*10.25,y,(a+b)/2,.06,.06,b-a)
  }
  batch(g)
}
// The city tile under the marker draws the court and keeps trees and benches off it.
export function scenery(t){
  const {x,z}=court.world(0,7.4)
  ground=t.height(x,z)
  draw(group(t.g,court.x,ground,court.z,court.a))
  t.keep.push([x,z,18])
}
function basketball(root){
  const ball=new T.Mesh(new T.SphereGeometry(.28,32,24),new T.MeshStandardMaterial({color:0xff7923}))
  ball.userData.own=true
  root.add(ball)
  function seam(point){
    const points=Array.from({length:48},(_,i)=>point(i*Math.PI/24).multiplyScalar(.28))
    const path=new T.CatmullRomCurve3(points,true)
    const line=new T.Mesh(new T.TubeGeometry(path,64,.006,5,true),new T.MeshStandardMaterial({color:ink}))
    line.userData.own=true
    ball.add(line)
  }
  seam(a=>new T.Vector3(0,Math.sin(a),Math.cos(a)))
  seam(a=>new T.Vector3(Math.sin(a),0,Math.cos(a)))
  for(const d of [-1,1])seam(a=>{
    const x=.26+.43*Math.cos(a)**2,r=Math.sqrt(1-x*x)
    return new T.Vector3(d*x,r*Math.sin(a),r*Math.cos(a))
  })
  ball.position.set(...rest)
  ball.rotation.z=.38
  return ball
}
export function enter(world){
  w=world;charging=shot=seen=null
  // Play starts where the player stood: the city turns so the court lines up with the room.
  const at=court.local(w.back.x,w.back.z),clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
  w.warp(clamp(at.x,-9.4,9.4),clamp(at.z,-8,22.8),w.back.a-court.a)
  if(ground==null)draw(group(w.root,0,-.05,0))
  else{
    const o=court.local(0,0)
    w.outside.visible=true;w.outside.rotation.y=-court.a;w.outside.position.set(o.x,-ground-.05,o.z)
  }
  spot=cyl(w.root,0xffd24b,0,.075,0,2.4,.035,2.4);spot.visible=false
  // The fence posts stand in the city; the room keeps the matching colliders.
  for(const d of [-1,1])w.solids.push(solid(d*10.25,7.4,.2,32,1.2),solid(0,7.4+d*16,20.5,.2,3.2))
  ball=basketball(w.root)
}
function turn(){return w.members.includes(w.state.turn)?w.state.turn:w.members[0]}
function take(){
  if(w.distance(ball.position)>2.7)return w.toast('Move closer to the ball')
  w.change({owner:w.net.id,turn:w.net.id})
}
export function key(k){
  if(k==='KeyF'&&w.state.owner===w.net.id&&turn()===w.net.id&&!charging)charging=w.now()
}
export function release(k){
  if(k!=='KeyF'||!charging||turn()!==w.net.id)return
  const {x,z,a}=w.p,d=Math.hypot(x,z+6)
  const power=Math.min(18,(w.now()-charging)/85),aim=Math.atan2(x,z+6)
  if(w.state.challenge&&w.distance(w.state.attempt)>1.25){charging=null;return w.toast("Return to the gold spot")}
  const hit=Math.abs(power-d)<1.45&&Math.cos(a-aim)>.96
  charging=null
  const players=w.members,next=players[(players.indexOf(w.net.id)+1)%players.length]
  const scores={...w.state.scores},challenge=w.state.challenge
  if(!hit&&(challenge||players.length===1))scores[w.net.id]=(scores[w.net.id]||0)+1
  const out=scores[w.net.id]>=5
  const attempt={t:w.now(),x,z,X:hit?0:x-Math.sin(a)*power,Z:hit?-6:z-Math.cos(a)*power,hit,out,by:w.net.id}
  w.change({owner:null,turn:next,scores:out?{}:scores,challenge:hit&&!out,attempt},()=>{if(hit)w.stats.money+=5})
}
export function tick(){
  const s=w.state,t=turn(),mine=t===w.net.id,held=s.owner===t
  spot.visible=!!s.challenge
  if(s.challenge)spot.position.set(s.attempt.x,.075,s.attempt.z)
  if(s.attempt&&s.attempt.t!==seen){
    seen=s.attempt.t;shot=s.attempt
    w.toast(w.name(shot.by)+(shot.out?' · Five misses! New game':shot.hit?' · Basket!':' · Miss'))
  }
  const f=shot?(w.now()-shot.t)/1100:2
  if(f<1){
    const u=Math.max(0,f)
    ball.rotation.x=u*Math.PI*4
    ball.position.set(shot.x+(shot.X-shot.x)*u,1.6+1.45*u+11*u*(1-u),shot.z+(shot.Z-shot.z)*u)
  }else if(held){
    const owner=mine?w.p:w.others.find(p=>p.id===t)
    if(owner)ball.position.set(owner.x+.52,owner.y+1.22,owner.z)
  }else{
    ball.position.set(...rest)
    if(mine&&w.distance(ball.position)<2.7)w.prompt('E','Pick up ball',take)
  }
  const d=Math.hypot(w.p.x,w.p.z+6)
  const goal=charging?'Power '+Math.min(18,(w.now()-charging)/85).toFixed(1)+' / '+d.toFixed(1)+' m':held?'Aim at hoop · Hold F for distance':'Collect the ball'
  return (mine?goal:w.name(t)+' shooting')+' · '+(s.challenge?'Match from gold spot · ':'')+w.members.map(id=>w.name(id)+' −'+(s.scores?.[id]||0)).join('  ')+' · X leave'
}
export function exit(){w.outside.position.set(0,0,0);w.outside.rotation.y=0;w=ball=spot=null;charging=null}
