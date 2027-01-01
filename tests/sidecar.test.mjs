// B2276: the sidecar motorcycle.
import test from 'node:test'
import assert from 'node:assert/strict'
import {vehicles,controls} from '../public/motion.js'
import {drive,enclosed} from '../public/physics.js'
import {hulls} from '../public/thing-rules.js'
import {capacity,layouts,choose,seatPose} from '../public/seats.js'
import {spots} from '../public/lamp-rules.js'
import {onBar,spot} from '../public/hand-place-rules.js'
import {pose,seatedIn} from '../public/cycle-rules.js'
import {settle} from '../public/cycle-pose.js'
import {AT,wheels,paints,boat} from '../public/sidecar-rules.js'
import {T,vehicle,person} from '../public/art.js'
import '../public/cycle-art.js'
import '../public/sidecar-art.js'
import {split} from '../public/pieces.js'
import {body,strike,settle as toRest,rideForm,yawed} from '../public/topple-rules.js'
import {inside} from '../public/shapes.js'
import {normalAt} from '../public/crash.js'
import {validState} from '../server/state.mjs'

const mesh=o=>{let m=null;o.traverse(q=>{if(q.isMesh&&!m)m=q});return m},make=(c=paints[0])=>vehicle(new T.Group(),'Sidecar',c)
const corners=g=>{const p=g.attributes.position,c=g.attributes.color;return Array.from({length:p.count},(_,i)=>({x:p.getX(i),y:p.getY(i),z:p.getZ(i),kind:Math.floor(c.getX(i)/2)}))}
test('B2276 its body is one mesh of its hull\'s size, stands on three wheels, and its bar turns',()=>{
  const o=make(),b=new T.Box3().setFromObject(o),s=b.getSize(new T.Vector3()),[w,l]=hulls.Sidecar.size;let n=0;o.traverse(m=>{if(m.isMesh)n++})
  assert.equal(n,1);assert.ok(Math.abs(s.x-w)<.12&&Math.abs(s.z-l)<.16&&Math.abs(s.y-hulls.Sidecar.high)<.1,s.toArray()+'');assert.ok(Math.abs(b.min.y)<.01,'on the ground '+b.min.y)
  assert.ok(Math.abs(b.min.x+b.max.x)<.14&&Math.abs(b.min.z+b.max.z)<.14,'about its own middle '+b.min.toArray()+' '+b.max.toArray())
  const cut=split(mesh(o).geometry,true);assert.deepEqual(cut.pieces.map(q=>q.kind).sort(),['steer','wheel','wheel','wheel']);assert.equal(cut.pieces.filter(q=>q.front).length,1)
  for(const q of cut.pieces.filter(q=>q.kind==='wheel')){const r=corners(q.geometry).reduce((s,c)=>Math.max(s,Math.hypot(c.y,c.z)),0);assert.ok(Math.abs(r-q.radius)<.01)}
  assert.ok(mesh(o).geometry.attributes.position.count/3<9000,'triangles '+mesh(o).geometry.attributes.position.count/3)
  const full=corners(mesh(o).geometry);for(const [kind,at] of [[2,spots.Sidecar.front],[3,spots.Sidecar.rear]])for(const e of [-1,1])assert.ok(full.some(c=>c.kind===kind&&Math.hypot(c.x-e*at[0],c.y-at[1],c.z-at[2])<.12),kind+' lamp '+e)
})
test('B2276 the palms are on the grips, also with the bar turned, and the rider sits on the saddle',()=>{
  const bar=split(mesh(make()).geometry,true).pieces.find(q=>q.kind==='steer'),v=new T.Vector3()
  for(const a of [0,.4,-.4])for(const side of [-1,1]){const g=onBar('Sidecar',spot('Sidecar',side),a);assert.ok(corners(bar.geometry).filter(c=>v.set(c.x,c.y,c.z).applyMatrix4(new T.Matrix4().makeRotationY(a)).applyMatrix4(bar.matrix).distanceTo(new T.Vector3(...g))<.095).length>=16,a+' '+side)}
  const g=new T.Group(),o=person(g,0,{}),j=o.userData.joints,still=corners(split(mesh(make()).geometry,true).rest),at=(type,x,z)=>{settle(j,pose(type));o.position.set(x,0,z);g.updateMatrixWorld(true);return j.legs[1].getWorldPosition(new T.Vector3())}
  const hip=at('Sidecar',AT,0),saddle=Math.max(...still.filter(c=>Math.abs(c.x-AT)<.12&&Math.abs(c.z-hip.z)<.1&&c.y<.95).map(c=>c.y));assert.ok(hip.y-saddle<.1&&hip.y-saddle>-.1,hip.y+' '+saddle)
  for(const i of [0,1]){const sole=new T.Vector3(0,-.52,0).applyMatrix4(j.shins[i].matrixWorld);assert.ok(still.some(c=>Math.abs(c.y-sole.y)<.06&&Math.abs(c.x-sole.x)<.12&&Math.abs(c.z-sole.z)<.17),'boot '+sole.toArray())}
  // In the boat: the hips on the cushion, the legs and the trunk within its walls.
  const low=at('Boat',boat.x,boat.z);assert.ok(low.y>.35&&low.y<.55,'hip '+low.y)
  for(const i of [0,1]){const sole=new T.Vector3(0,-.52,0).applyMatrix4(j.shins[i].matrixWorld);assert.ok(sole.y>.2&&sole.y<.5&&sole.z>-.95&&Math.abs(sole.x-boat.x)<.2,'foot '+sole.toArray())}
})
test('B2276 it does not lean, is slower than the motorbike, and a wall stops it',()=>{
  const p={ride:'Sidecar',x:0,y:0,z:0,a:0,speed:0};for(let i=0;i<60*25;i++)controls(p,1,0,false,1/60);assert.ok(p.speed>20&&p.speed<=vehicles.Sidecar.speed,p.speed+'');for(let i=0;i<60;i++)controls(p,1,1,false,1/60);assert.ok(!p.lean);assert.ok(!enclosed('Sidecar'))
  const q={ride:'Sidecar',x:0,y:0,z:0,a:0,speed:0},wall={line:[[-5,-12],[5,-12],[5,-11],[-5,-11],[-5,-12]],holes:[],h:4,minX:-5,maxX:5,minZ:-12,maxZ:-11};for(let i=0;i<400;i++)drive(q,1,1/60,[wall],[],{});assert.ok(q.z>-10.9&&q.z<-5,q.z+'')
})
test('B2276 two ride along: the first in the boat, the second behind the rider',()=>{
  assert.equal(capacity('Sidecar'),2);const q=[{id:1,ride:'Sidecar'},{id:2,seat:{with:1,at:1}},{id:3}];assert.equal(choose(q.slice(0,1),2,1,'Sidecar'),1);assert.equal(choose(q,3,1,'Sidecar'),2)
  assert.equal(choose([{id:1,ride:'Sidecar',hitch:{at:1,look:0}}],2,1,'Sidecar'),2,'the story person keeps the boat')
  const s=seatPose({x:0,y:0,z:0,a:0},'Sidecar',1);assert.ok(s.x>0&&s.x<wheels[2][0]);assert.ok(Math.abs(layouts.Sidecar.seats[1][0]-AT)<1e-9)
  assert.ok(validState('city',{'ride:a':{id:'a',type:'Sidecar',x:0,z:0,a:0,color:paints[1]}}))
})
test('B2276 another player in the boat is known by their driver, for the wire has no type',()=>{
  const all={5:{ride:'Sidecar'}},of=id=>all[id];assert.equal(seatedIn({seat:{with:5,at:1}},of),'Sidecar');assert.equal(seatedIn({seat:{with:5,at:1,type:'Cargo'}},of),'Cargo');assert.equal(seatedIn({seat:{with:9,at:1}},of),'');assert.equal(seatedIn({},of),'')
})
test('B2276 knocked over it comes to rest on its wheels or lying, never balanced half way, and what is drawn is not in the ground',()=>{
  const p=mesh(make()).geometry.attributes.position,f=rideForm('Sidecar'),v=new T.Vector3();let half=0
  for(let i=0;i<40;i++){
    const b=body({kind:'Sidecar',kg:330,form:f,at:[0,f.com,0],q:yawed(i)});strike(b,i*.77,[3,6,9,14][i%4],.5,0,(i*.37)%1);toRest([b],{height:()=>0,walls:[],inside,normalAt})
    const e=b.way.rows.at(-1),q=new T.Quaternion(...e.slice(4,8));let low=9;for(let k=0;k<p.count;k++){v.fromBufferAttribute(p,k);v.y-=f.com;low=Math.min(low,v.applyQuaternion(q).y+e[2])}
    assert.ok(low>-.09&&low<.05,i+' drawn lowest '+low);const up=v.set(0,1,0).applyQuaternion(q).y;if(up>.55&&up<.97)half++
  }
  assert.ok(half<=2,half+' balance half way')
})
