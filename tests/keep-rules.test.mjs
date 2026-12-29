// B1982: the standing things chosen for several pictures at once (public/keep-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.module.min.js'
import {used,widen,nearest,Wide,choose,forget,parts,partOf,quota,skyDue,keep,BEYOND,TURN,LAST,PARTS,castChoice,castDue,ROOM,AWAY,LONGEST,ahead,off,going,step} from '../public/keep-rules.js'

let n=7;const rnd=()=>(n=n*16807%2147483647)/2147483647,near=k=>(rnd()-.5)*2*k
const pose=c=>({x:c.position.x,y:c.position.y,z:c.position.z,qx:c.quaternion.x,qy:c.quaternion.y,qz:c.quaternion.z,qw:c.quaternion.w,fov:c.fov,aspect:c.aspect})
const planes=c=>{c.updateMatrixWorld();c.updateProjectionMatrix();return new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))}
test('whatever comes into the picture before the next choice was in the last one',()=>{
  const was=new T.PerspectiveCamera(70,16/9,.1,400),now=was.clone(),ball=new T.Sphere(),box=new T.Box3(),axis=new T.Vector3();let edge=0,seen=0
  for(let k=0;k<400;k++){
    was.position.set(near(50),near(5),near(50));was.quaternion.setFromEuler(new T.Euler(near(.3),near(3),near(.1),'YXZ'));was.fov=70
    axis.set(near(1),near(1),near(1)).normalize();const share=rnd(),wider=rnd()<.3?3*rnd():0
    now.fov=70+wider;now.quaternion.setFromAxisAngle(axis,Math.max(0,TURN*share-wider*Math.PI/180*16/9)).multiply(was.quaternion)
    now.position.copy(was.position).add(new T.Vector3(near(1),near(1),near(1)).normalize().multiplyScalar(BEYOND*rnd()))
    const a=planes(was),b=planes(now),wide=new Wide().take(a,was.position);assert.ok(used(pose(was),pose(now))<=1.001)
    for(let i=0;i<60;i++){
      ball.center.set(near(150),near(20),near(150)).add(was.position);ball.radius=rnd()*rnd()*12;ball.getBoundingBox(box)
      if(b.intersectsSphere(ball)){seen++;if(!a.intersectsSphere(ball))edge++;assert.ok(wide.intersectsSphere(ball));assert.ok(wide.intersectsBox(box))}
    }
  }
  assert.ok(seen>3000&&edge>100,seen+' '+edge)
})
test('and wherever the camera is on the way it was about to go, looking along it or to its side',()=>{
  const was=new T.PerspectiveCamera(70,16/9,.1,300),now=was.clone(),ball=new T.Sphere(),box=new T.Box3(),axis=new T.Vector3(),go=new T.Vector3();let edge=0,seen=0
  for(let k=0;k<500;k++){
    was.position.set(near(50),near(5),near(50));was.quaternion.setFromEuler(new T.Euler(near(.3),near(3),near(.1),'YXZ'))
    go.set(near(1),near(.2),near(1)).normalize().multiplyScalar(.3+rnd()*1.7);const way=ahead(go);assert.ok(way&&Math.abs(way.long-Math.min(LONGEST,go.length()*AWAY))<1e-9)
    const share=rnd();axis.set(near(1),near(1),near(1)).normalize();now.quaternion.setFromAxisAngle(axis,TURN*share).multiply(was.quaternion)
    now.position.copy(was.position).addScaledVector(new T.Vector3(way.x,way.y,way.z),rnd()).add(new T.Vector3(near(1),near(1),near(1)).normalize().multiplyScalar(BEYOND*rnd()))
    const a=planes(was),b=planes(now),wide=new Wide().take(a,was.position,way);assert.ok(used({...pose(was),way},pose(now))<=1.001)
    const again=new Wide().copy(wide),far=350*rnd(),look=now.getWorldDirection(new T.Vector3()),had=was.getWorldDirection(new T.Vector3())
    for(let i=0;i<60;i++){
      ball.center.set(near(330),near(20),near(330)).add(was.position);ball.radius=rnd()*rnd()*12;ball.getBoundingBox(box)
      const from=ball.center.clone().sub(was.position),d=from.length(),{x,y,z}=from,there=ball.center.distanceTo(now.position)
      assert.ok(there>=off(way,x,y,z)-BEYOND-1e-6,'as near as this, no nearer')
      if(from.dot(had)>0)assert.ok(ball.center.clone().sub(now.position).dot(look)>=nearest(from.dot(had),d)-way.long-1e-6)
      if(b.intersectsSphere(ball)){seen++;if(!a.intersectsSphere(ball))edge++;for(const f of [wide,again]){assert.ok(f.intersectsSphere(ball));assert.ok(f.intersectsBox(box))}}
    }
  }
  assert.ok(seen>3000&&edge>300,seen+' '+edge)
})
test('how the camera goes is evened out, asked again in the same picture it is the same, and a leap is no way',()=>{
  for(let f=1000;f<1040;f++)going({x:f*1.4,y:0,z:0},f)
  assert.ok(Math.abs(step.x-1.4)<1e-3);const x=step.x;going({x:9e9,y:0,z:0},1039);assert.equal(step.x,x)
  assert.ok(Math.abs(ahead(step).long-1.4*AWAY)<.1);going({x:0,y:0,z:0},1040);assert.equal(step.x,0);assert.equal(ahead(step),null)
  assert.equal(ahead({x:.2,y:0,z:0}),null,'on foot and through the town as before');assert.equal(ahead({x:5,y:0,z:0}).long,LONGEST)
})
test('what lies in the fog now and may come out of it is not left out',()=>{
  const way=new T.Vector3(),to=new T.Vector3(),p=new T.Vector3(),axis=new T.Vector3(),eye=new T.Vector3();
  for(let i=0;i<20000;i++){
    way.set(near(1),near(1),near(1)).normalize();p.set(near(300),near(300),near(300));if(p.dot(way)<0)p.negate() // (what is behind is in no fog)
    const least=nearest(p.dot(way),p.length())
    axis.set(near(1),near(1),near(1)).cross(way).normalize();to.copy(way).applyAxisAngle(axis,TURN*rnd());eye.set(near(1),near(1),near(1)).normalize().multiplyScalar(BEYOND*rnd())
    const is=p.clone().sub(eye).dot(to);assert.ok(is>=least-1e-6)
  }
  // And no more careful than it must be: turned right away from it and gone all the way towards it.
  for(let t=0;t<1.5;t+=.01)assert.ok(Math.abs(nearest(300*Math.cos(t),300)-(300*Math.cos(t+TURN)-BEYOND))<1e-9)
})
test('a turn, a step, a wider view or another shape of the picture use the room up',()=>{
  const c=new T.PerspectiveCamera(70,1.7,.1,400),a=pose(c);assert.equal(used(a,pose(c)),0);assert.equal(used(null,a),Infinity);assert.equal(used(a,{...a,aspect:1}),Infinity)
  c.position.x=BEYOND/2;assert.ok(Math.abs(used(a,pose(c))-.5)<1e-9);c.rotation.y=TURN*1.1;assert.ok(used(a,pose(c))>1)
  assert.ok(used(a,{...a,fov:85})>1);assert.equal(used(a,{...a,fov:60}),0)
})
test('in peace one part a picture goes round; a fast turn renews more, and none runs out of its room; a stirred one comes at once',()=>{
  const c=new T.PerspectiveCamera(70,1.7,.1,400),run=(pictures,step)=>{let most=0,sum=0,worst=0;for(let i=0;i<pictures;i++){step();keep.frame++;choose(true,pose(c));const n=parts(pose(c));most=Math.max(most,n);sum+=n}return {most,mean:sum/pictures}}
  forget();keep.frame=0;keep.on=true;assert.equal(run(1,()=>{}).most,PARTS,'the first picture')
  const calm=run(80,()=>{});assert.ok(calm.most<=1&&calm.mean>.8)
  // The pad's full speed at 60 pictures a second, from standing.
  const turn=run(125,()=>{c.rotation.y+=3/60});assert.ok(turn.most<=4,'at most '+turn.most);assert.ok(turn.mean>1)
  const drive=run(125,()=>{c.position.x+=14/60;c.rotation.y+=14/12/60});assert.ok(drive.most<=2,'in a bend '+drive.most)
  const was=[...keep.ids];keep.stale[5]=1;parts(pose(c));assert.notEqual(keep.ids[5],was[5]);assert.ok(keep.ids.filter((v,p)=>v!==was[p]).length<=2);assert.equal(keep.stale[5],0)
  // At 200 km/h, 40 and 60 pictures a second: as few as standing (it was 6 and 4 of them in each picture). In a bend too, and none out of its room.
  for(const fps of [40,60]){
    c.rotation.y=0;run(60,()=>{c.position.z-=55.6/fps}) // (up to speed)
    const skies=keep.skies,fast=run(200,()=>{c.position.z-=55.6/fps});assert.ok(fast.most<=2&&fast.mean<1.1,fps+': '+fast.most+' '+fast.mean);assert.ok(keep.skies-skies<=30,'the fog and the squares '+(keep.skies-skies))
    const bend=run(200,()=>{c.rotation.y+=.2/fps;c.position.x-=Math.sin(c.rotation.y)*55.6/fps;c.position.z-=Math.cos(c.rotation.y)*55.6/fps});assert.ok(bend.mean<1.6,fps+' in a bend '+bend.mean)
  }
  // A leap of the camera: all of them.
  c.position.x+=50;choose(true,pose(c));assert.equal(parts(pose(c)),PARTS)
  assert.equal(choose(false,pose(c)),0);assert.equal(keep.stale.reduce((a,b)=>a+b),PARTS,'a room, another tier: all anew after it');assert.equal(choose(true,pose(c)),1)
})
test('squares side by side are of different parts, and every part has its squares',()=>{
  const n=new Set();for(let x=-4;x<4;x++)for(let z=-4;z<4;z++){const p=partOf(x*80+1,z*80+1);n.add(p);assert.ok(p>=0&&p<PARTS);assert.notEqual(p,partOf(x*80+81,z*80+1));assert.notEqual(p,partOf(x*80+1,z*80+81))}
  assert.equal(n.size,PARTS);assert.ok(skyDue(.5,1,0)&&!skyDue(.1,2,3)&&skyDue(0,LAST,3));assert.equal(quota(0,true),0);assert.equal(quota(2,false),PARTS)
})
test('a map chooses its casters anew when it has moved, or when they were gathered anew',()=>{
  const c=castChoice(),found=[],at={x:0,y:0,z:0};assert.ok(castDue(c,at,found));c.at=at;c.from=found
  assert.ok(!castDue(c,{x:ROOM/2,y:0,z:0},found));assert.ok(castDue(c,{x:0,y:0,z:-ROOM},found));assert.ok(castDue(c,at,[]))
})
