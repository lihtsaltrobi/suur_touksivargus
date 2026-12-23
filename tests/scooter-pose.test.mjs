// B1765: the rider of a kick scooter: the soles on the deck, the palms at the grips, and the poses of the ride.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T,vehicle,person,pedestrian} from '../public/art.js'
import {load,use} from '../public/person-model.js'
import '../public/cycle-art.js'
import {statures} from '../public/appearance.js'
import {spot,lay} from '../public/hand-place-rules.js'
import {fresh,step,solve,joints,decks,spring,standing,toWorld,toLocal,rides,sole} from '../public/scooter-pose-rules.js'

const dt=1/60,flat=()=>0
// A figure on a scooter that is moved by hand, as scooter-pose.js moves it.
function rig(type,profile={},single=false){
  const root=new T.Group(),bike=new T.Group();root.rotation.order='YXZ';root.add(bike)
  const body=single?pedestrian(bike,1,profile,true,true):person(bike,1,profile,true),j=body.userData.joints
  body.position.y=type==='Bolt'?.23:.155
  // The corners of the soles, before the limbs are welded together.
  const r={sx:body.scale.x,sy:body.scale.y,sz:body.scale.z,x:0,y:body.position.y,z:0,wide:j.legs[1].position.x,broad:j.arms[1].position.x}
  const s=fresh(),out=joints(),m={type,x:0,y:0,z:0,a:0,pitch:0,lean:0,roll:0}
  const k={root,bike,body,j,s,out,m,r,v:0,how:{},time:0,ride(acc=0,more={}){
    k.v=Math.max(more.back?-9:0,k.v+acc*dt);m.a+=(more.turn||0)*dt;m.x-=Math.sin(m.a)*k.v*dt;m.z-=Math.cos(m.a)*k.v*dt
    if(more.y!=null)m.y=more.y;m.pitch=more.pitch||0;m.lean=more.lean||0;k.time+=dt
    step(s,m,dt,{size:r.sz,ground:more.ground||flat,air:!!more.air,two:!!k.how.two});solve(s,type,r,m.roll,out,{...k.how,steer:more.steer||0});return k.put(more.steer||0)
  },put(steer=0){
    root.position.set(m.x,m.y,m.z);root.rotation.set(m.pitch,m.a,0);bike.rotation.z=m.roll
    j.body.position.copy(out.at);j.body.quaternion.fromArray(out.torso)
    for(const i of [0,1]){j.legs[i].position.copy(out.hips[i]);j.legs[i].quaternion.fromArray(out.legs[i]);j.shins[i].rotation.set(out.knees[i],0,0);j.feet[i].quaternion.fromArray(out.feet[i]);lay(j.arms[i],j.forearms[i],new T.Vector3().copy(out.arms[i]))}
    root.updateMatrixWorld(true);return k
  },
  sole(i,frame=bike){return [[-.1,-.238],[.1,-.238],[-.1,.122],[.1,.122]].map(([x,z])=>frame.worldToLocal(j.feet[i].localToWorld(new T.Vector3(x,-sole,z))))},
  gap(i){return this.sole(i).map(q=>q.y-decks[type].top)},
  hand(i){return bike.worldToLocal(j.forearms[i].localToWorld(new T.Vector3(0,-.37,0))).distanceTo(new T.Vector3(...spot(type,i?1:-1)))}}
  return k
}
const go=(k,seconds,acc,more,each)=>{for(let i=0;i<seconds*60;i++){k.ride(acc,more);each?.(k,i)}return k}
const everybody=[0,1].flatMap(model=>[0,5,statures.length-1].map(tall=>({model,tall,mass:model?3:7})))
const onDeck=(k,i,note)=>{for(const g of k.gap(i))assert.ok(Math.abs(g)<.002,`${note} foot ${i} ${g}`)}

test('B1765 both soles lie on the deck, one behind the other, the palms on the grips, whoever rides whichever scooter',()=>{
  assert.deepEqual(Object.keys(decks).filter(rides),['Bolt','Kick']);assert.equal(rides('Bike'),false)
  for(const type of ['Bolt','Kick'])for(const profile of everybody){
    const k=rig(type,profile),note=type+JSON.stringify(profile);go(k,2,3);go(k,2,0)
    for(const i of [0,1]){onDeck(k,i,note);assert.ok(k.hand(i)<.01,note+' hand '+k.hand(i))}
    const [l,r]=[0,1].map(i=>k.sole(i).reduce((s,q)=>s+q.z/4,0));assert.ok(l<r-.2,note+' the left foot ahead')
    const face=new T.Vector3(0,0,-1).applyQuaternion(k.j.body.quaternion);assert.ok(face.x>.1&&face.x<.45,note+' turned a little to the side '+face.x)
  }
})
test('B1765 the deck is where the model has it',()=>{
  for(const type of ['Bolt','Kick']){
    const g=new T.Group(),o=vehicle(g,type,0x30343c);let top=-9;o.traverse(m=>{if(!m.isMesh)return;const p=m.geometry.attributes.position;for(let i=0;i<p.count;i++)if(Math.abs(p.getZ(i))<.3&&Math.abs(p.getX(i))<.11)top=Math.max(top,p.getY(i)<.5?p.getY(i):-9)})
    assert.ok(Math.abs(top-decks[type].top)<.012,type+' '+top)
  }
})
test('B1765 it stands with a foot on the ground, leaning to it, and starts with a kick or two that do not slide',()=>{
  const k=rig('Bolt');go(k,1,0)
  assert.equal(k.s.foot.phase,'down');assert.ok(Math.abs(k.m.roll-standing)<.005);onDeck(k,0,'standing')
  for(const q of k.sole(1,new T.Group()))assert.ok(Math.abs(q.y)<.005,'the sole on the ground '+q.y)
  let last=null,downs=0,was='down';const seen=[],toe=new T.Vector3()
  go(k,3,3.3,{},()=>{
    const f=k.s.foot;if(f.phase!==was){seen.push(f.phase+' '+f.to);was=f.phase}
    onDeck(k,0,'kick')
    k.j.feet[1].localToWorld(toe.set(0,-sole,-.238))
    if(f.phase==='down'){if(last)assert.ok(toe.distanceTo(last)<.002,'slid '+toe.distanceTo(last));last=toe.clone();assert.ok(Math.abs(toe.y)<.006);downs++}else last=null
  })
  assert.deepEqual(seen,['swing push','down push','swing deck','deck deck']);assert.ok(downs>20);assert.equal(k.s.stand<.01,true);onDeck(k,1,'under way')
  // It stops: the foot comes down again, and stays off the ground until then.
  while(k.v>0){k.ride(-9);if(k.v>1.2)onDeck(k,1,'braking')}
  go(k,1,0);assert.equal(k.s.foot.phase,'down')
})
test('B1765 a foot on the ground holds on a kerb and on a slope',()=>{
  const k=rig('Bolt');go(k,1,0,{ground:x=>x>.2?.12:0});for(const q of k.sole(1,new T.Group()))assert.ok(Math.abs(q.y-.12)<.012)
  for(const up of [.15,-.15]){const c=rig('Bolt');go(c,1,0,{pitch:up,ground:(x,z)=>-z*Math.tan(up)});onDeck(c,0,'slope')
    for(const q of c.sole(1,new T.Group()))assert.ok(Math.abs(q.y+q.z*Math.tan(up))<.012,'on the slope')}
})
test('B1765 the weight goes forward, back and into the bend',()=>{
  const at=k=>({z:k.out.hips.reduce((s,h)=>s+h.z/2,0),y:k.out.hips[1].y,x:k.out.hips.reduce((s,h)=>s+h.x/2,0)})
  const k=rig('Bolt');go(k,3,3.3);const fast=at(k);go(k,2,0);const calm=at(k);go(k,.5,-9);const brake=at(k)
  assert.ok(fast.z<calm.z-.015&&brake.z>calm.z+.1,'forward and back');assert.ok(brake.y<calm.y-.1,'the knees bend')
  for(const side of [1,-1]){
    const b=rig('Bolt');go(b,2,3.3);go(b,1,0,{lean:.35*side,turn:.3*side});onDeck(b,0,'bend');onDeck(b,1,'bend')
    const head=b.j.body.localToWorld(new T.Vector3(0,1.8,0)).sub(b.root.position).applyAxisAngle(new T.Vector3(0,1,0),-b.m.a),steep=Math.atan2(-head.x*side,head.y)
    assert.ok(steep>.3&&steep<.45,'the head in the bend '+steep);assert.ok(b.hand(0)<.01&&b.hand(1)<.01)
  }
})
test('B1765 the legs are drawn up in the air, the knees take the landing and a kerb, and nothing snaps',()=>{
  const k=rig('Bolt');go(k,2,3.3);go(k,1,0);const calm=k.out.hips[1].y;let y=0,vy=4.6,air=calm,low=calm,last=calm,most=0
  const see=()=>{onDeck(k,0,'jump');onDeck(k,1,'jump');const h=k.out.hips[1].y;most=Math.max(most,Math.abs(h-last));last=h;return h}
  for(;;){y+=vy*dt;vy-=19*dt;if(y<=0)break;k.ride(0,{y,air:true});air=see()}
  for(let i=0;i<60;i++){k.ride(0,{y:0});low=Math.min(low,see())}
  assert.ok(air<calm-.12,'drawn up');assert.ok(low<air-.03,'landing '+low+' air '+air+' '+calm);assert.ok(Math.abs(last-calm)<.03,'back up');assert.ok(most<.07,'no snap '+most)
  k.ride(0,{y:.12});const kerb=k.out.hips[1].y;assert.ok(kerb<calm-.08&&kerb>calm-spring.most);go(k,1,0,{y:.12});assert.ok(Math.abs(k.out.hips[1].y-calm)<.03)
})
test('B1765 the same ride looks the same at 30 and at 120 pictures a second',()=>{
  const ends=[30,120].map(rate=>{const s=fresh(),out=joints(),m={type:'Bolt',x:0,y:0,z:0,a:0,pitch:0,lean:0,roll:0};let v=0
    for(let i=0;i<rate*4;i++){const t=i/rate;v=t<2?t*3.3:Math.max(0,6.6-(t-2)*3);m.z-=v/rate;step(s,m,1/rate,{ground:flat});solve(s,'Bolt',{sx:.9,sy:.9,sz:.9,x:0,y:.23,z:0,wide:.116,broad:.268},m.roll,out)}
    return [out.hips[0].y,out.hips[0].z,out.knees[0]]})
  ends[0].forEach((q,i)=>assert.ok(Math.abs(q-ends[1][i])<.05,i+' '+q+' '+ends[1][i]))
})
test('B1765 the one behind stands on the same deck, behind the rider',()=>{
  const k=rig('Bolt');k.how.two=true;go(k,3,3.3);onDeck(k,0,'rider');onDeck(k,1,'rider')
  const b=rig('Bolt');b.r.z=.38;solve(k.s,'Bolt',b.r,0,b.out,{two:true,pillion:true,bars:false});b.put()
  b.body.position.z=.38;b.root.updateMatrixWorld(true);onDeck(b,0,'pillion');onDeck(b,1,'pillion')
  const chest=q=>q.j.body.localToWorld(new T.Vector3(0,1.2,0)).z-q.root.position.z;assert.ok(chest(b)>chest(k)+.24,'room between them '+(chest(b)-chest(k)))
})
test('B1765 places go to the scooter\'s frame and back as three.js has it',()=>{
  const m={x:118989.5,y:31,z:112994.25,a:2.1,pitch:.2,roll:-.3},o=new T.Group();o.rotation.order='YXZ';o.position.set(m.x,m.y,m.z);o.rotation.set(m.pitch,m.a,m.roll);o.updateMatrixWorld()
  const w=toWorld(m,.3,.1,-.2,{}),v=o.localToWorld(new T.Vector3(.3,.1,-.2));assert.ok(v.distanceTo(w)<1e-9);const l=toLocal(m,w.x,w.y,w.z,{});assert.ok(Math.hypot(l.x-.3,l.y-.1,l.z+.2)<1e-9)
})
test('B1765 a figure without ankles is the one it was, and one with them has its shoes at the same height',()=>{
  const low=o=>new T.Box3().setFromObject(o).min.y
  for(const fit of [[0,0,0,0,0,0],[0,0,0,0,2,0],[0,0,0,0,3,0],[0,0,0,0,4,0]]){
    const a=person(new T.Group(),1,{fit}),b=person(new T.Group(),1,{fit},true);assert.equal(a.userData.joints.feet,undefined);assert.equal(b.userData.joints.feet.length,2);assert.ok(Math.abs(low(a)-low(b))<1e-6)
  }
  assert.equal(pedestrian(new T.Group(),1,{},true,true).userData.joints.feet.length,2)
})
test('B1765 the Blender figure (B1823) has ankles too, its soles where the hand-built ones are',async()=>{
  const old=use(await load())
  try{
    const o=person(new T.Group(),0,{model:0,skin:2,hair:0,hairColor:2,gear:0,bag:3,fit:[0,0,0,1,0,6]},true),box=new T.Box3()
    assert.equal(o.userData.joints.feet.length,2);o.updateMatrixWorld(true)
    for(const [i,foot] of o.userData.joints.feet.entries()){assert.ok(foot.children.length);assert.ok(o.userData.joints.shins[i].children.includes(foot));assert.ok(Math.abs(box.setFromObject(foot).min.y-(.91-.415-.49))<.001,'sole '+box.min.y)}
  }finally{use(old)}
})
