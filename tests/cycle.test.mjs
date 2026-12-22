import test from 'node:test'
import assert from 'node:assert/strict'
import {cycles,boards,leans,parkedAs,mount,paints,reach,pedal,pose,crank,seat,deck} from '../public/cycle-rules.js'
import {settle} from '../public/cycle-pose.js'
import {vehicles} from '../public/motion.js'
import {drive,enclosed} from '../public/physics.js'
import {hulls} from '../public/thing-rules.js'
import {capacity} from '../public/seats.js'
import {T,vehicle,person,pedestrian} from '../public/art.js'
import '../public/cycle-art.js'
import {validState} from '../server/state.mjs'

const close=(a,b,by=1e-6,note)=>assert.ok(Math.abs(a-b)<by,`${note||''} ${a} ${b}`)
test('B1393: bicycles and boards stand among the scooters, the same for everyone',()=>{
  const n={};for(let i=0;i<4000;i++){const x=i*7.3,z=i*-3.1,q=parkedAs(x,z);assert.deepEqual(q,parkedAs(x,z));n[q.type]=(n[q.type]||0)+1;if(q.type!=='Bolt')assert.ok(paints[q.type].includes(q.color))}
  assert.ok(n.Bolt>2300&&n.Bike>500&&n.Bike<1000&&n.Cargo>90&&n.Cargo<250&&n.Skate>250&&n.Solo>100,JSON.stringify(n))
})
test('some of the street folk ride, most walk',()=>{
  const list=Array.from({length:400},(_,i)=>mount(i)).filter(Boolean),of=type=>list.filter(q=>q.type===type)
  assert.ok(list.length>50&&list.length<90);assert.ok(of('Bike').length>of('Skate').length&&of('Skate').length>8&&of('Solo').length>8)
  for(const q of list)assert.ok(q.speed>2.9&&q.speed<5.2&&q.speed<=vehicles[q.type].speed&&paints[q.type].includes(q.color))
})
test('the rides are open, lean into a bend and keep to their speeds',()=>{
  const run=(type,seconds,steer=0)=>{const p={ride:type,x:0,y:0,z:0,a:0,speed:0};for(let i=0;i<seconds*60;i++)drive(p,1,1/60,[],[],{steer});return p}
  for(const type of cycles){
    assert.ok(!enclosed(type)&&leans(type)&&hulls[type]);assert.ok(validState('city',{'ride:a':{id:'a',type,x:0,z:0,a:0,color:paints[type][0]}}))
    const p=run(type,20);assert.ok(p.speed>vehicles[type].speed*.8&&p.speed<=vehicles[type].speed+.01,type+' '+p.speed)
    const left=run(type,6,1);assert.ok(left.a>1&&left.lean>.05,type+' '+left.lean)
    assert.equal(capacity(type),boards(type)?0:1)
  }
  assert.ok(vehicles.Skate.speed<vehicles.Solo.speed&&vehicles.Solo.speed<vehicles.Bike.speed&&vehicles.Bike.speed<vehicles.Bolt.speed)
})
test('the feet stay on the pedals all the way round, and on the deck of a board',()=>{
  const sole=(q,i)=>{const [t,k]=q.legs[i];return [.415*Math.sin(t)+.49*Math.sin(t+k),.415*Math.cos(t)+.49*Math.cos(t+k)]}
  for(let turn=0;turn<6.3;turn+=.2)for(const i of [0,1]){
    const [f,d]=sole(pose('Bike',{turn}),i),[F,D]=pedal(i,turn);close(f,F,.02,'ahead');close(d,D,.02,'below')
    assert.ok(pose('Bike',{turn}).legs[i][1]<-.05,'the knee bends backwards')
    // The pedal itself: the cranks' circle.
    close(Math.hypot(seat.back-F-crank.z,.91+seat.up-D-.015-crank.y),crank.arm,1e-6)
  }
  for(const type of ['Skate','Solo']){const q=pose(type);close(.91+q.up-sole(q,0)[1]*Math.cos(.2),deck[type]+.005,.004,type)}
  assert.deepEqual(reach(0,5).map(v=>+v.toFixed(1)),[.1,-.2].map((v,i)=>+reach(0,.901)[i].toFixed(1)))
  assert.notDeepEqual(pose('Skate',{push:.3}).legs[1],pose('Skate').legs[1])
})
test('players and walkers sit on it: hips over the saddle, side on on a board',()=>{
  for(const make of [g=>person(g,0,{}),g=>pedestrian(g,0,{},true)]){
    const o=make(new T.Group()),{body,legs}=o.userData.joints,hip=new T.Vector3(0,.91,0)
    settle(o.userData.joints,pose('Bike'));body.updateMatrix();hip.applyMatrix4(body.matrix)
    close(hip.y,.91+seat.up);close(hip.z,seat.back);close(hip.x,0)
    settle(o.userData.joints,pose('Solo'));assert.ok(Math.abs(legs[0].position.z-legs[1].position.z)>.3)
  }
})
test('each has a model of its size whose wheels can turn, the cranks of a bicycle too',()=>{
  for(const type of cycles){
    const o=vehicle(new T.Group(),type,paints[type][0]),size=new T.Box3().setFromObject(o).getSize(new T.Vector3()),[w,l]=hulls[type].size
    assert.ok(Math.abs(size.z-l)<.15&&size.x<w+.12&&Math.abs(size.y-hulls[type].high)<.15,type+' '+size.toArray())
    let parts=[];o.traverse(m=>{if(m.isMesh)parts=m.geometry.userData.pieces||[]})
    parts=parts.filter(q=>q.kind==='wheel');assert.equal(parts.length,{Bike:3,Cargo:3,Skate:0,Solo:1}[type]);assert.equal(parts.filter(q=>q.tell).length,['Bike','Cargo'].includes(type)?1:0)
  }
})
