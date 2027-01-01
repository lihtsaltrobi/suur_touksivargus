// B2357: 200 km from the middle of the map the graphics card's numbers step by 1.6 cm. What stands still there must not tremble as the camera goes.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.js'
import {CAMERA,NORMAL,HEAD,fillCamera,fillHead,standsSo} from '../public/own/text.js'
import {Limbs} from '../public/weld.js'

const f=Math.fround,add=(a,b)=>a.map((n,i)=>f(n+b[i])),sub=(a,b)=>a.map((n,i)=>f(n-b[i]))
const turn=(m,v)=>[0,1,2].map(r=>f(f(f(m[r]*v[0])+f(m[4+r]*v[1]))+f(m[8+r]*v[2])))
// The sums of own/text.js viewOf(), as the card does them.
const seen=(cam,own,p)=>turn(cam,add(add(turn(own,p),sub([...own.slice(12,15)],[...cam.slice(CAMERA.eye,CAMERA.eye+3)])),sub([0,1,2].map(c=>own[NORMAL+4*c+3]),[...cam.slice(CAMERA.fine,CAMERA.fine+3)])))
const camera=new T.PerspectiveCamera(60,16/9,.1,3000),cam=new Float32Array(CAMERA.size),own=new Float32Array(HEAD),k=540/Math.tan(Math.PI/6)
const look=(i,X,Z)=>{camera.position.set(X+6*Math.sin(i*.003)+i*.0007,44+.3*Math.sin(i*.01),Z+6*Math.cos(i*.003));camera.lookAt(X,42,Z);camera.updateMatrixWorld();camera.matrixWorldInverse.copy(camera.matrixWorld).invert();fillCamera(cam,camera,1920,1080)}
const pixel=q=>[q[0]/-q[2]*k,q[1]/-q[2]*k]
const worst=(X,Z,at)=>{let w=0;for(let i=0;i<300;i++){look(i,X,Z);const [s,e]=at().map(pixel);w=Math.max(w,Math.hypot(s[0]-e[0],s[1]-e[1]))}return w}
const voru=[133000,176000]

test('a still thing stands still in the picture at Võru, and so does one whose corners are told from the middle of the map',()=>{
  for(const [name,X,Z] of [['Tallinn',400,-300],['Võru',...voru]]){
    const o=new T.Object3D();o.position.set(X+.123,41.77,Z+.456);o.rotation.y=.7;o.updateMatrixWorld();fillHead(own,0,o.matrixWorld)
    const p=[.5,.25,.3125],off=worst(X,Z,()=>[seen(cam,own,p),new T.Vector3(...p).applyMatrix4(o.matrixWorld).applyMatrix4(camera.matrixWorldInverse).toArray()])
    assert.ok(off<.01,name+': '+off+' pixels off')
    const flat=new T.Object3D(),q=[f(X+.5),42,f(Z+.5)];flat.updateMatrixWorld();fillHead(own,0,flat.matrixWorld)
    const far=worst(X,Z,()=>[seen(cam,own,q),new T.Vector3(...q).applyMatrix4(camera.matrixWorldInverse).toArray()])
    assert.ok(far<.01,name+', from the middle: '+far+' pixels off')
  }
})
test('a thing that moves by less than the card can tell is still a thing that moved',()=>{
  const o=new T.Object3D();o.position.set(voru[0],40,voru[1]);o.updateMatrixWorld();fillHead(own,0,o.matrixWorld)
  assert.ok(standsSo(own,o.matrixWorld.elements));o.position.x+=.003;o.updateMatrixWorld()
  assert.equal(f(o.matrixWorld.elements[12]),own[12]);assert.equal(standsSo(own,o.matrixWorld.elements),false)
})
test('the joints of people and animals count from near them, and the corners stay where they were',()=>{
  for(const Kind of [Limbs,T.Skeleton])for(const [X,Z] of [[400,-300],voru]){
    const body=new T.Object3D(),bone=new T.Bone();body.position.set(X+.123,40,Z+.456);body.rotation.y=.4;bone.position.set(.1,1.2,.05);bone.rotation.x=.3;body.add(bone)
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array([.2,.4,.1]),3));geo.setAttribute('skinIndex',new T.BufferAttribute(new Uint16Array(4),4));geo.setAttribute('skinWeight',new T.BufferAttribute(new Float32Array([1,0,0,0]),4))
    const mesh=new T.SkinnedMesh(geo,new T.MeshBasicMaterial()),joints=Kind===Limbs?new Limbs([bone]):new T.Skeleton([bone],[new T.Matrix4()]);mesh.bind(joints,new T.Matrix4());body.add(mesh)
    body.updateMatrixWorld(true);joints.update()
    const p=[f(.2),f(.4),f(.1)],b=joints.boneMatrices,back=Float32Array.from(mesh.bindMatrixInverse.elements),inWorld=add(turn(b,p),[...b.slice(12,15)]),local=add(turn(back,inWorld),[...back.slice(12,15)])
    const exact=new T.Vector3(...p).applyMatrix4(bone.matrix),off=Math.hypot(local[0]-exact.x,local[1]-exact.y,local[2]-exact.z)
    assert.ok(off<.0008,X+': '+off+' m off')
    const same=mesh.applyBoneTransform(0,new T.Vector3(...p));assert.ok(same.distanceTo(exact)<1e-6,'asked on the processor: '+same.distanceTo(exact))
  }
})
