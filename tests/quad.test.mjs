// B1448: the cargo bike and the quad bike.
import test from 'node:test'
import assert from 'node:assert/strict'
import {vehicles,controls,turningCircle} from '../public/motion.js'
import {drive,enclosed} from '../public/physics.js'
import {posts,farmyard,beside,paints,axle} from '../public/quad-rules.js'
import {pose} from '../public/cycle-rules.js'
import {settle} from '../public/cycle-pose.js'
import {hulls} from '../public/thing-rules.js'
import {capacity,layouts} from '../public/seats.js'
import {T,vehicle,person} from '../public/art.js'
import '../public/cycle-art.js'
import '../public/quad-art.js'
import {validState} from '../server/state.mjs'

const run=(type,seconds,steer=0,hold=1)=>{const p={ride:type,x:0,y:0,z:0,a:0,speed:0,turned:0};for(let i=0;i<seconds*60;i++)p.turned+=controls(p,1,steer,false,1/60,0,1,hold);return p}
test('a cargo bike starts slowly, leans slowly and needs room to turn',()=>{
  assert.ok(run('Cargo',3).speed<run('Bike',3).speed*.75);assert.ok(run('Cargo',30).speed<vehicles.Bike.speed)
  assert.ok(run('Cargo',8,.5).lean>.05&&run('Cargo',8,1).lean<.5)
  assert.ok(turningCircle('Cargo',3)>turningCircle('Bike',3)*1.3);assert.equal(capacity('Cargo'),1)
})
test('a quad bike is open and quick, stays level and holds on ice far better than a motorbike',()=>{
  assert.ok(!enclosed('Quad'));const p=run('Quad',20);assert.ok(p.speed>18&&p.speed<=22);assert.ok(!run('Quad',4,1).lean)
  // The turn of its way: a motorbike's nose may point further in than it goes (B1997).
  const kept=type=>{const q=hold=>{const p={ride:type,speed:15,steer:1};let t=0;for(let i=0;i<60;i++)t+=controls(p,0,1,false,1/60,0,1,hold);return t-(p.slip||0)};return q(.3)/q(1)}
  assert.ok(kept('Quad')>kept('Moto')*1.8,kept('Quad')+' '+kept('Moto'))
  // It drives into a wall and stops there.
  const q={ride:'Quad',x:0,y:0,z:0,a:0,speed:0},wall={line:[[-5,-12],[5,-12],[5,-11],[-5,-11],[-5,-12]],holes:[],h:4,minX:-5,maxX:5,minZ:-12,maxZ:-11}
  for(let i=0;i<300;i++)drive(q,1,1/60,[wall],[],{});assert.ok(q.z>-11&&q.z<-5,String(q.z))
})
test('the bodies have their size, four wheels that roll and two that steer',()=>{
  for(const [type,wheels] of [['Quad',4],['Cargo',2]]){
    const o=vehicle(new T.Group(),type,paints[0]),size=new T.Box3().setFromObject(o).getSize(new T.Vector3()),[w,l]=hulls[type].size;let parts=[]
    o.traverse(m=>{if(m.isMesh)parts=m.geometry.userData.pieces||[]})
    assert.ok(Math.abs(size.x-w)<.1&&Math.abs(size.z-l)<.1&&Math.abs(size.y-hulls[type].high)<.1,type+' '+size.toArray())
    assert.equal(parts.filter(q=>q.kind==='wheel'&&!q.tell).length,wheels);assert.equal(parts.filter(q=>q.front).length,wheels/2)
  }
  assert.ok(axle[1]<0&&axle[2]>0);assert.ok(validState('city',{'ride:a':{id:'a',type:'Quad',x:0,z:0,a:0,color:paints[1]}}))
})
test('riders sit on it: the hips on the seat of the quad, inside the box of the cargo bike',()=>{
  const o=person(new T.Group(),0,{}),{body}=o.userData.joints,at=type=>{settle(o.userData.joints,pose(type));body.updateMatrix();return new T.Vector3(0,.91,0).applyMatrix4(body.matrix)}
  const quad=at('Quad'),box=at('Box');assert.ok(quad.y>.9&&quad.y<1&&quad.z>.1&&quad.z<.5)
  assert.ok(box.y*layouts.Cargo.scale>.45&&box.y*layouts.Cargo.scale<.7);assert.ok(layouts.Cargo.seats[0][1]+box.z>-.8&&layouts.Cargo.seats[0][1]+box.z<-.2)
  assert.ok(pose('Quad',{bend:.2}).body[2]>0)
})
test('quads stand at the beaches and in farmyards of the country, never in a town',()=>{
  assert.deepEqual(beside({x:5,z:5},()=>true),{x:5,z:5});assert.equal(beside({x:5,z:5},()=>false),null)
  const out=beside({x:0,z:0},(x,z)=>Math.max(Math.abs(x),Math.abs(z))>8);assert.ok(Math.max(Math.abs(out.x),Math.abs(out.z))>9&&Math.hypot(out.x,out.z)<15)
  assert.equal(posts.length,5);assert.ok(posts.every(q=>Number.isFinite(q.x+q.z+q.a)&&q.name))
  const house=(x,z,w=12,d=9,h=5)=>({line:[[x,z],[x+w,z],[x+w,z+d],[x,z+d],[x,z]],h}),yards=[]
  for(let i=0;i<90;i++){const t={x:i*300,z:6000,blocks:[house(i*300,6000),house(i*300+30,6010,6,6)]},q=farmyard(t,()=>true);if(q)yards.push([t,q]);assert.deepEqual(farmyard(t,()=>true),q)}
  assert.ok(yards.length>18&&yards.length<45,String(yards.length))
  for(const [t,q] of yards){const x=q.x-t.x,z=q.z-t.z;assert.ok(x<0||x>12||z<0||z>9);assert.ok(x>-2.5&&x<14.5&&z>-2.5&&z<11.5);assert.ok(paints.includes(q.color))}
  const [t]=yards[0];assert.equal(farmyard(t,()=>false),null);assert.equal(farmyard({...t,blocks:[...t.blocks,house(t.x+60,6000,20,20,15)]},()=>true),null)
  assert.equal(farmyard({...t,blocks:Array.from({length:20},(_,k)=>house(t.x-120+k*12,6000,9,9))},()=>true),null)
})
