import {T,box,cyl,ink,white} from '../../art.js'
export const manifest={name:'Viis miinust',at:[11,-17],color:0xff993a,peaceful:true}
let w,ball,charging,shot,seen,spot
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
  ball.position.set(0,.37,3)
  ball.rotation.z=.38
  return ball
}
export function enter(world){
  w=world;charging=shot=seen=null;w.warp(0,4)
  // Look back at the shared city from the other side of the office.
  w.outside.visible=true;w.outside.position.set(30,-.24,21)
  spot=cyl(w.root,0xffd24b,0,.065,0,2.4,.035,2.4);spot.visible=false
  box(w.root,0x418c88,0,-.11,0,20,.22,23)
  box(w.root,0xcd6a51,0,.01,-5,5,.03,7)
  for(const d of [-1,1]){
    w.wall(0,d*11.5,20,.2,1,ink);w.wall(d*10,0,.2,23,1,ink)
    box(w.root,white,d*2.5,.04,-5,.1,.03,7)
    box(w.root,white,0,.04,d*9,17,.03,.1)
  }
  for(const [r,y,z,c] of [[.42,3.05,-6,0xff5522],[5.8,.05,-6,white]]){
    const ring=new T.Mesh(new T.TorusGeometry(r,.05,8,56),new T.MeshStandardMaterial({color:c}))
    ring.userData.own=true;ring.rotation.x=Math.PI/2;ring.position.set(0,y,z);w.root.add(ring)
  }
  cyl(w.root,ink,0,1.85,-7,.16,3.7,.16)
  box(w.root,white,0,3.65,-6.52,2.2,1.4,.1)
  box(w.root,ink,0,3.49,-6.45,.94,.6,.05)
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
  if(s.challenge)spot.position.set(s.attempt.x,.065,s.attempt.z)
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
    ball.position.set(0,.37,3)
    if(mine&&w.distance(ball.position)<2.7)w.prompt('E','Pick up ball',take)
  }
  const d=Math.hypot(w.p.x,w.p.z+6)
  const goal=charging?'Power '+Math.min(18,(w.now()-charging)/85).toFixed(1)+' / '+d.toFixed(1)+' m':held?'Aim at hoop · Hold F for distance':'Collect the ball'
  return (mine?goal:w.name(t)+' shooting')+' · '+(s.challenge?'Match from gold spot · ':'')+w.members.map(id=>w.name(id)+' −'+(s.scores?.[id]||0)).join('  ')+' · X leave'
}
export function exit(){w.outside.position.set(0,0,0);w=ball=spot=null;charging=null}