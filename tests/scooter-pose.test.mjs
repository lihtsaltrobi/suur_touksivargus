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
