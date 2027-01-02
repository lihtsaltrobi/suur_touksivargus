// B1109 (M027): the head turns to whoever one talks with, within what a neck can do, and comes back to the front.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {person,pedestrian,figure} from '../public/person-art.js'
import {towards,step,share,stance,setHead,neck,side,up,down,find,lose,reach,fast} from '../public/head-turn-rules.js'
import {load,use} from '../public/person-model.js'

const made=await load()

test('to the left is +, to the right -, up is +; no further than a neck turns',()=>{
  assert.ok(towards(-1,0,2)[0]>.4&&towards(1,0,2)[0]<-.4&&towards(0,1,2)[1]>.3&&towards(0,-1,2)[1]<-.3)
  for(let i=0;i<200;i++){
    const a=i/200*Math.PI*2,to=towards(Math.sin(a)*2,(i%9-4)/2,Math.cos(a)*2)
    if(to)assert.ok(Math.abs(to[0])<=side&&to[1]<=up&&to[1]>=-down)
    else assert.ok(Math.cos(a)<Math.cos(find)+.01,'only one far round is not looked at')
  }
  assert.equal(towards(0,0,reach+.1),null);assert.equal(towards(0,0,.1),null)
})
test('one who walks round behind is let go, and not taken again until well in sight',()=>{
  const at=a=>[Math.sin(a)*2,0,Math.cos(a)*2]
  assert.ok(towards(...at((find+lose)/2),true)&&!towards(...at((find+lose)/2),false))
  assert.equal(towards(...at(lose+.05),true),null)
  const s={yaw:-side,pitch:0};for(let i=0;i<120;i++)step(s,null,1/60)
  assert.deepEqual([s.yaw,s.pitch],[0,0],'back to the front')
})
test('it turns smoothly: never faster than a neck, at any frame rate, and a runner less than a walker',()=>{
  for(const dt of [1/144,1/60,1/20]){
    const s={yaw:side,pitch:up};let last=s.yaw
    for(let t=0;t<2;t+=dt){step(s,[-side,-down],dt);assert.ok(Math.abs(s.yaw-last)<=fast*dt+1e-9);last=s.yaw}
    assert.ok(Math.abs(s.yaw+side)<.02&&Math.abs(s.pitch+down)<.02)
  }
  assert.equal(share(0),1);assert.equal(share(1.5),1);assert.ok(Math.abs(share(8)-.4)<1e-9)
})
test('in a talk the feet stay while the head can follow, across the turn of the circle too',()=>{
  assert.equal(stance(null,2),2);assert.equal(stance(1,1+side-.01),1);assert.equal(stance(1,1-side+.01),1)
  assert.equal(stance(1,1+side+.01),1+side+.01);assert.equal(stance(3.1,-3.1),3.1)
})
test('the joint turns about the neck',()=>{
  const g=new T.Group(),v=new T.Vector3()
  for(const [y,p] of [[.9,0],[-1,.3],[.4,-.4]]){
    setHead(g,y,p);g.updateMatrixWorld(true)
    assert.ok(v.set(0,neck,0).applyMatrix4(g.matrixWorld).distanceTo(new T.Vector3(0,neck,0))<1e-6)
    v.set(0,neck,-1).applyMatrix4(g.matrixWorld)
    assert.equal(Math.sign(v.x),-Math.sign(y),'+ to the left');if(p)assert.equal(Math.sign(v.y-neck),Math.sign(p),'+ is up')
  }
})
test('players, officers and walkers of Blender have the joint; the face goes with it, the body and the legs stay',()=>{
  const old=use(made)
  try{
  const makers=[g=>{const o=person(g,1,{model:1,hair:4,jewel:3});o.userData.outline();return o},g=>figure(g,2,{model:0}),g=>pedestrian(g,1,{model:1,hair:3})]
  for(const make of makers){
    const o=make(new T.Group()),{head,body}=o.userData.joints;assert.ok(head);assert.equal(head.parent,body);assert.equal(o.userData.eyes.lids.parent,head)
    const skin=o.children.find(m=>m.isSkinnedMesh),{position,skinIndex}=skin.geometry.attributes,bone=skin.skeleton.bones.indexOf(head);assert.ok(bone>=0)
    let faces=0;for(let i=0;i<position.count;i++)if(skinIndex.getX(i)===bone){faces++;assert.ok(position.getY(i)>1.05,'hair at the lowest')}
    assert.ok(faces>300)
    const goes=b=>b===head||b.parent===head // the pupils too
    const v=new T.Vector3(),shot=()=>{o.updateMatrixWorld(true);skin.skeleton.update();const out=[];for(let i=0;i<position.count;i+=7){v.fromBufferAttribute(position,i).applyMatrix4(skin.skeleton.bones[skinIndex.getX(i)].matrixWorld);out.push([goes(skin.skeleton.bones[skinIndex.getX(i)]),v.x,v.y,v.z])}return out}
    const a=shot();setHead(head,.8,.1);const b=shot()
    a.forEach((q,i)=>{const moved=Math.hypot(q[1]-b[i][1],q[2]-b[i][2],q[3]-b[i][3]);if(!q[0])assert.ok(moved<1e-6,'the rest stays')})
    assert.ok(a.some((q,i)=>q[0]&&Math.abs(q[1]-b[i][1])>.08))
  }
  }finally{use(old)}
})

// B2003: the map reader's head floated before his neck: the joint stands at the feet, so whoever tips it does it with setHead.
test('nobody tips a person\'s head joint without setHead',async()=>{
  const {readdirSync,readFileSync}=await import('node:fs'),dir=new URL('../public/',import.meta.url)
  const own=new Set(['head-turn-rules.js','kaarsild-pair.js','animal-model.js','farm-events.js','horse-model.js','santa-art.js','beasts-art.js','hand-torch.js']) // moved with it, or heads of their own
  const bad=readdirSync(dir).filter(f=>f.endsWith('.js')&&!own.has(f)&&/\bhead\.rotation\.(x\s*[-+]?=[^=]|set\()/.test(readFileSync(new URL(f,dir),'utf8')))
  assert.deepEqual(bad,[])
})
