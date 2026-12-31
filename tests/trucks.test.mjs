import test from 'node:test'
import assert from 'node:assert/strict'
import {load,least,lorries,heavy,paints,tow,follow,hook,boxOf,pieces,shoved,blade,yards,bulk} from '../public/trucks-rules.js'
import {vehicles} from '../public/motion.js'
import {hulls} from '../public/thing-rules.js'
import {clearance,trafficObstacles} from '../public/spacing.js'
import {drive} from '../public/physics.js'
import {T,vehicle,bodies} from '../public/art.js'
import '../public/trucks-art.js'
import {validState} from '../server/state.mjs'

test('B1396: some vans of the traffic are lorries, long ones only on wide streets, the same for everyone',()=>{
  const count=(width,country)=>{const n={};for(let i=0;i<4000;i++){const id=[i*300,300,i%18].join(','),q=load(id,width,country,true);assert.deepEqual(q,load(id,width,country,true));n[q.type]=(n[q.type]||0)+1;if(q.type!=='Van')assert.ok(paints[q.type].includes(q.color))}return n}
  const lane=count(5.5,false),town=count(9,false),road=count(9,true)
  assert.ok(!lane.Rig&&!lane.Timber&&lane.Truck>400&&lane.Van>1500)
  assert.ok(town.Van>town.Truck&&town.Truck>town.Rig&&town.Rig>town.Timber&&town.Timber>0)
  assert.ok(road.Timber>town.Timber*3&&road.Van<town.Van)
  assert.ok(least('Rig')>least('Truck')&&least('Van')===5)
})
test('a trailer follows its lorry, cuts the bend and never folds up further than against the cab',()=>{
  for(const type of Object.keys(tow)){
    let s=follow(null,type,0,0,0);assert.deepEqual([s.x,s.z,s.a].map(v=>+v.toFixed(6)),[0,tow[type].hitch,0])
    let x=0,z=0,a=0
    for(let i=0;i<400;i++){if(i>100&&i<180)a+=Math.PI/160;x-=Math.sin(a)*.25;z-=Math.cos(a)*.25;s=follow(s,type,x,z,a)
      assert.deepEqual(hook(type,x,z,a),[s.x,s.z]);if(i===179)assert.ok(s.a<a-.15,type+' lags behind')}
    assert.ok(Math.abs(s.a-a)<.02,type+' straightens out')
    for(let i=0;i<200;i++){a+=.05;s=follow(s,type,x,z,a);assert.ok(Math.abs(Math.atan2(Math.sin(s.a-a),Math.cos(s.a-a)))<1.2501)}
    // Far away it is simply put behind the lorry.
    assert.equal(follow(s,type,x+500,z,1).a,1)
  }
})
test('the rest of the traffic keeps its distance from a lorry and from its trailer',()=>{
  const at={x:0,y:0,z:0},lorry={stolen:false,type:'Truck',actor:{position:{x:0,y:0,z:-20},rotation:{y:0}}},out=[]
  trafficObstacles(out,[],[],[{walkers:[],cars:[lorry]}]);const far={...out[0],z:-12}
  assert.ok(Math.abs(clearance(at,0,false,[far])-(12-2.22-hulls.Truck.size[1]/2-.65))<1e-9)
  // A lorry stops further from what is ahead of its middle than a van does.
  const car={x:0,y:0,z:-12,a:0,ride:true,flow:true}
  assert.ok(clearance(at,0,hulls.Truck.size[1]/2+.1,[car])<clearance(at,0,true,[car])-1.5)
  const s=follow(null,'Rig',0,-30,0),list=pieces('Rig',s,0),end=Math.max(...list.map(q=>q.z)),box=boxOf('Rig',s)
  assert.ok(Math.abs(end+2.3-(box.z+box.d/2))<.4);assert.ok(list.every((q,i)=>!i||Math.hypot(q.x-list[i-1].x,q.z-list[i-1].z)<5))
  const gap=clearance({x:0,y:0,z:-8},0,false,list);assert.ok(gap>4.3&&gap<5.6,String(gap))
})
test('the lorries drive: slower off the mark than a car, 90 km/h at most, a wider turn',()=>{
  const run=(type,seconds,steer=0)=>{const p={ride:type,x:0,y:0,z:0,a:0,speed:0};for(let i=0;i<seconds*60;i++)drive(p,1,1/60,[],[],{steer});return p}
  const car=run('Car',6)
  for(const type of lorries){
    const p=run(type,6);assert.ok(p.speed>5&&p.speed<car.speed*.75,type+' '+p.speed)
    const top=run(type,90);assert.ok(top.speed*3.6>70&&top.speed*3.6<=91,type+' '+top.speed*3.6)
  }
  const dozer=run('Dozer',8);assert.ok(dozer.speed*3.6>9&&dozer.speed*3.6<12.5,String(dozer.speed*3.6))
  for(const type of [...lorries,'Dozer']){assert.ok(heavy(type)&&bulk(type)>0);const p=run(type,12,1);assert.ok(Math.abs(p.a)>1,type+' turns '+p.a)}
})
test('the blade pushes what it touches straight ahead and leaves the rest',()=>{
  const me={x:0,z:0,a:0},car=hulls.Car.size
  assert.equal(shoved(me,{x:0,z:-9,a:0},car),null);assert.equal(shoved(me,{x:0,z:5,a:0},car),null);assert.equal(shoved(me,{x:4,z:-4,a:0},car),null)
  const to=shoved(me,{x:0,z:-4.5,a:0},car);assert.ok(Math.abs(-to.z-(blade.ahead+car[1]/2))<1e-9&&to.x===0&&to.a===0)
  // Crosswise it is nearer to the blade, and off-centre it turns.
  const side=shoved(me,{x:1,z:-3.2,a:Math.PI/2},car);assert.ok(Math.abs(-side.z-(blade.ahead+car[0]/2))<1e-6&&side.a!==Math.PI/2)
})
test('every lorry has a body of its size, and the server keeps it parked',()=>{
  for(const type of [...lorries,'Dozer']){
    const size=new T.Box3().setFromObject(vehicle(new T.Group(),type,paints[type]?.[0])).getSize(new T.Vector3()),[w,l]=hulls[type].size
    assert.ok(Math.abs(size.z-l)<.45&&size.x<w+.45&&Math.abs(size.y-hulls[type].high)<.35,type+' '+size.toArray())
    assert.ok(Math.abs((vehicles[type].length+vehicles[type].r)*2-l)<.3,type)
    assert.ok(validState('city',{'ride:a':{id:'a',type,x:0,z:0,a:0}}))
  }
  for(const {body} of Object.values(tow))assert.ok(bodies[body])
  for(const [type,x,z,a,color] of yards)assert.ok(vehicles[type]&&[x,z,a,color].every(Number.isFinite))
})
