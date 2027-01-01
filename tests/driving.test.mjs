// B2388: everything that drives by itself moves only by its wheels (drive-rules.js, driven-line.js, vehicle-trip.js, chauffeur.js, traffic-drive.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {world,DT,X0,Z0} from './helpers/street-world.mjs'
import {specOf,busSpec,put,roll,push,sliding,steerFor,slip,spun,about,box,room,X,Z,A,S,V,SIZE} from '../public/drive-rules.js'
import {driven} from '../public/driven-line.js'
import {drivenTrip,leash,wayOf} from '../public/vehicle-trip.js'
import {shapes} from '../public/transit-kinds-rules.js'
import {hulls} from '../public/thing-rules.js'
import {sirenClaims} from '../public/signals-rules.js'
// After the page of street-world.mjs is there.
const {chauffeur}=await import('../public/chauffeur.js')
const {share,G}=await import('../public/game.js')

// Watches one body from picture to picture: how far any of it went as no wheel goes.
const watcher=k=>{let was=null;const w={slip:0,spun:0,see(x,z,a){if(was){w.slip=Math.max(w.slip,slip(k,...was,x,z,a));w.spun=Math.max(w.spun,spun(k,...was,x,z,a)*k.back)}was=[x,z,a]}};return w}
const corner=[[0,0],[0,-50],[30,-50],[30,-120]]

test('a car goes only where its wheels point, turns no tighter than its lock, and stands still when it is at a stop',()=>{
  let r=7;const rand=()=>(r=r*16807%2147483647)/2147483647
  for(const type of ['Car','Van','BinLorry','Rig']){
    const k=specOf(type),b=put(new Float64Array(SIZE),0,0,.4),w=watcher(k);let steer=0,v=0
    for(let n=0;n<4000;n++){if(n%40===0){steer=(rand()*2-1)*k.lock;v=rand()*16-3}roll(b,k,1/60,steer,v);w.see(b[X],b[Z],b[A])}
    assert.ok(w.slip<1e-3&&w.spun<2e-3,type+' '+w.slip+' '+w.spun)
    for(let n=0;n<300;n++)roll(b,k,1/60,0,0)
    const at=[...b];for(let n=0;n<60;n++)roll(b,k,1/60,k.lock,0)
    assert.deepEqual([b[X],b[Z],b[A]],[at[X],at[Z],at[A]],'the wheels turn, the car does not')
  }
})
test('it brakes as hard as the tyres hold: a longer way on a wet road; a blow slides it, and the grip stops that',()=>{
  const k=specOf('Car'),far=hold=>{const b=put(new Float64Array(SIZE),0,0,0,14);let n=0;while(b[V]>0&&n++<2000)roll(b,k,1/60,0,0,hold);return -b[Z]}
  assert.ok(far(1)>10&&far(1)<18,'50 km/h: '+far(1));assert.ok(far(.5)>far(1)*1.5)
  const b=put(new Float64Array(SIZE),0,0,0);push(b,3,0,1.5);assert.ok(sliding(b))
  for(let n=0;n<120;n++)roll(b,k,1/60,0,0)
  assert.ok(!sliding(b)&&b[X]>.3&&b[X]<1.5&&Math.abs(b[A])>.05,'pushed aside and turned, and it stands: '+b[X]+' '+b[A])
})
test('how far it gets before it touches something, and round it',()=>{
  const k=specOf('Car'),b=put(new Float64Array(SIZE),0,0,0),line=off=>(m,o)=>{o.x=off;o.z=-m;return o}
  about.n=0;box(0,-12,0,2.3,.95)
  const on=room(b,k,line(0),20);assert.ok(on>6.5&&on<8.2,'before it '+on);assert.equal(about.hit,0)
  assert.ok(room(b,k,line(2.6),20)>=20,'and past it');about.n=0
})
test('a bus and a long one are driven along a line with corners by their wheels, the same at any picture rate',()=>{
  const way=wayOf(corner),at=(m,o)=>way.on(m,o)
  for(const shape of [shapes[1],shapes.long]){
    const k=busSpec(shape),one=driven(k,at),two=driven(k,at),p={},q={},w=watcher(k)
    for(let m=0;m<140;m+=.2){one.pose(m,p);w.see(p.x,p.z,p.a)}
    assert.ok(w.slip<.03&&w.spun<.05,JSON.stringify([w.slip,w.spun]))
    one.pose(95,p);two.pose(40,q);two.pose(95,q)
    assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<.02&&Math.abs(p.a-q.a)<.01,'one that began elsewhere is at the same place '+Math.hypot(p.x-q.x,p.z-q.z))
  }
})
test('a whole drive worked out beforehand: off the other way round it turns in the street, stops at the end, and is the same for everybody',()=>{
  for(const type of ['Car','Van','Truck'])for(const a of [0,Math.PI,-Math.PI/2]){
    const k=specOf(type),from={x:0,z:0,a},t=drivenTrip(corner,13,{type,rest:true,from}),again=drivenTrip(corner,13,{type,rest:true,from}),w=watcher(k),p={};let wide=0
    for(let s=0;s<=t.seconds;s+=.05){t.at(s,p);w.see(p.x,p.z,p.a);if(p.z>-15)wide=Math.max(wide,Math.abs(p.x))}
    assert.ok(w.slip<.02&&w.spun<.02,type+a+' '+w.slip+' '+w.spun);assert.ok(wide<5.5,'it turns in the street: '+wide)
    const e=t.at(1e9,{});assert.ok(Math.hypot(e.x-30,e.z+120)<1&&e.v===0);assert.deepEqual(t.at(9.3,{}),again.at(9.3,{}))
  }
})
test('a vehicle on a leash: what other code moves from point to point is driven after, forward and backwards',()=>{
  const way=wayOf(corner),p={}
  for(const back of [false,true])for(const type of ['Car','Tractor','BinLorry']){
    const l=leash(type),w=watcher(l.k);let far=0
    for(let t=0;t<60;t+=1/60){way.on(Math.min(way.length,t*3),p);l.go(p.x,p.z,Math.atan2(-p.dx,-p.dz)+(back?Math.PI:0),back,1/60);w.see(l.b[X],l.b[Z],l.b[A]);far=Math.max(far,Math.hypot(l.b[X]-p.x,l.b[Z]-p.z))}
    assert.ok(w.slip<.01&&w.spun<.01,type+back+' '+w.slip+' '+w.spun);assert.ok(far<12,type+back+' '+far)
  }
})

// The streets of street-world.mjs with the patrol car of a chase, a fence of roadworks and a car left across the lane.
const inOne=(p,q,air=0)=>{ // whether two boxes {x,z,a,long,wide} touch
  for(const [a,b] of [[p,q],[q,p]]){
    const s=Math.sin(a.a),c=Math.cos(a.a),dx=b.x-a.x,dz=b.z-a.z,cos=Math.abs(Math.cos(a.a-b.a)),sin=Math.abs(Math.sin(a.a-b.a))
    if(Math.abs(dx*s+dz*c)>a.long+b.long*cos+b.wide*sin-air||Math.abs(dx*c-dz*s)>a.wide+b.wide*cos+b.long*sin-air)return false
  }
  return true
}
const half=type=>{const [w,l]=hulls[type]?.size||[1.95,4.5];return {long:l/2,wide:w/2}}
test('the patrol car of a chase steers, goes round a car across its lane and through the traffic, and nothing but its wheels moves it',()=>{
  const left={x:X0-30,z:Z0+1.7,a:.3,...half('Car')},q={x:X0-400,y:.08,z:Z0+1.7},w=watcher(specOf('Car'));let c=null,worst=Infinity,touched=0,top=0
  const W=world({mover:(W,obstacles)=>{
    obstacles.push({x:left.x,y:.08,z:left.z,a:left.a,ride:true,speed:0})
    if(c)obstacles.push({x:q.x,y:.08,z:q.z,a:c.a,ride:true,hard:true,type:'Car',speed:c.v,seat:-2},...sirenClaims(q.x,.08,q.z,c.a))
  }})
  share({town:{tiles:new Map([[0,W.t]]),height:()=>0,street:()=>'',seen:()=>true,current:()=>W.t,about:{walkers:[],cars:W.t.cars,obstacles:W.obstacles}}})
  W.step(200)
  c=chauffeur(q,-Math.PI/2);c.follow([[X0-400,Z0],[X0+400,Z0]])
  for(let n=0;n<60/DT&&c.left>6;n++){
    W.step();G.elapsed=W.time;c.go(19,DT,1.7,4);w.see(q.x,q.z,c.a);top=Math.max(top,c.v)
    const me={x:q.x,z:q.z,a:c.a,...half('Car')};if(inOne(me,left,.05))touched++
    for(const o of W.t.cars){const p=o.actor.position;if(p.y>-50&&inOne(me,{x:p.x,z:p.z,a:o.actor.rotation.y,...half(o.type)},.25))worst=Math.min(worst,n)}
  }
  assert.ok(w.slip<.01&&w.spun<.01,'by its wheels '+w.slip+' '+w.spun)
  assert.equal(touched,0,'not through the car across its lane')
  assert.ok(q.x>X0+100,'it came through: '+q.x);assert.ok(top>15,'and fast where the road is free '+top);assert.equal(worst,Infinity,'into nobody, first at picture '+worst)
})
test('ten minutes of the traffic round a car left in the lane: everybody by the wheels, nobody through it, and it flows',()=>{
  const left={x:X0-30,z:Z0+1.7,a:-Math.PI/2+.1,...half('Car')},seen=new Map(),out=[]
  const W=world({mover:(W,obstacles)=>obstacles.push({x:left.x,y:.08,z:left.z,a:left.a,ride:true,speed:0})})
  W.step(200);let moved=0,n=0,through=0;const met=new Map(),inside=[]
  for(let k=0;k<600/DT;k++){
    W.step()
    // No two of them in one another for more than some pictures, whoever they are.
    const on=W.t.cars.filter(c=>c.actor.position.y>-50).map(c=>({id:c.type+' '+c.id,x:c.actor.position.x,z:c.actor.position.z,a:c.actor.rotation.y,...half(c.type)}))
    for(let i=0;i<on.length;i++)for(let j=0;j<i;j++)if(Math.abs(on[i].x-on[j].x)<12&&inOne(on[i],on[j],.15)){
      const key=on[i].id+' in '+on[j].id,m=met.get(key),run=m&&m.k===k-1?m.run+1:1;met.set(key,{k,run});if(run===6)inside.push(key+' at '+W.time.toFixed(1))
    }
    for(const c of W.t.cars){
      const p=c.actor.position,a=c.actor.rotation.y,s=specOf(c.type),was=seen.get(c)
      if(p.y<-50){seen.delete(c);continue}
      if(was&&Math.hypot(p.x-was[0],p.z-was[1])<8){const m=Math.max(slip(s,...was,p.x,p.z,a),spun(s,...was,p.x,p.z,a)*s.back);if(m>.05)out.push(c.type+' '+c.id+' '+m.toFixed(2)+' at '+W.time.toFixed(1))}
      seen.set(c,[p.x,p.z,a]);moved+=c.speed;n++
      if(inOne({x:p.x,z:p.z,a,...half(c.type)},left,.1))through++
    }
  }
  assert.deepEqual(out.slice(0,5),[]);assert.deepEqual(inside.slice(0,5),[]);assert.ok(moved/n>3,'it flows: '+moved/n);assert.ok(through<60,'it brushes past for less than 3 s in all: '+through)
})
test('an ambulance sees the bus that turns across its way, and not who drives on before it',async()=>{
  const {wheel,place,look,bodyOf,ACROSS}=await import('../public/traffic-drive.js'),{about}=await import('../public/drive-rules.js')
  const w=place(wheel('Van'),0,0,0,8),bus={x:1,y:0,z:-9,a:Math.PI/2,ride:true,half:6,v:3},on={x:0,y:0,z:-12,a:.1,ride:true,v:5},stands={x:3,y:0,z:-6,a:0,ride:true,v:0},man={x:-3,y:0,z:-6}
  const seen=moving=>{look([bus,on,stands,man],w,-2,0,moving);return Array.from({length:about.n},(_,i)=>bodyOf(i))}
  assert.deepEqual(seen(ACROSS),[bus,stands,man]);assert.deepEqual(seen(false),[stands,man]);assert.deepEqual(seen(true),[bus,on,stands,man])
})
test('who stands with its nose in the way of a siren drives on out of it, who stands before it waits',async()=>{
  const {clearance}=await import('../public/spacing.js'),claims=sirenClaims(-14,0,0,-Math.PI/2) // from the west, across the car's way
  assert.ok(clearance({x:0,y:0,z:4.5},0,false,claims)<1.5,'before it');assert.equal(clearance({x:0,y:0,z:1.8},0,false,claims),Infinity,'in it')
})
test('the patrol car gains speed on a slow piece of its line too, told each moment only a little more than it goes',()=>{
  share({town:{tiles:new Map(),height:()=>0,street:()=>'',seen:()=>true,current:()=>null,about:{walkers:[],cars:[],obstacles:[]}}})
  const q={x:X0,y:0,z:Z0},c=chauffeur(q,-Math.PI/2);c.follow([[X0,Z0,.45],[X0+200,Z0,.45]])
  for(let i=0;i<90;i++,G.elapsed+=1/30)c.go(Math.min(14,Math.abs(c.v)+6/30),1/30)
  assert.ok(c.v>7&&c.v<9.5,'it goes '+c.v.toFixed(1)+' m/s after 3 s')
})
test('who drives slowly before a siren is looked for where it will be',async()=>{
  const {wheel,place,look}=await import('../public/traffic-drive.js'),{touches}=await import('../public/drive-rules.js')
  const w=place(wheel('Van'),0,0,0,14),lorry={x:0,y:0,z:-16,a:0,ride:true,half:4,v:2},at=t=>{look([lorry],w,-2,0,true,false,28,t);return touches(0,-14*t,0,2.5,1)}
  assert.equal(at(.2),0);assert.equal(at(1.2),1,'into its tail');lorry.v=14;assert.equal(at(1.2),0,'as fast as itself: never')
  delete lorry.v;lorry.pace=14;assert.equal(at(1.2),0,'a bus says its speed as pace')
})
test('a siren that stands says so: whoever crosses its way would reckon it gone by the speed of its line',async()=>{
  const {placeOf}=await import('../public/callout-rules.js'),{drivenTrip}=await import('../public/vehicle-trip.js')
  const c={t0:0,stay:3,stops:[{at:4,go:0,over:2}],come:drivenTrip([[0,0],[0,-200]],14,{type:'Van'}),back:null}
  assert.ok(placeOf(c,3.9).v>12);const mid=placeOf(c,5);assert.ok(mid.v>5&&mid.v<9,mid.v);const q=placeOf(c,7);assert.equal(q.v,0);assert.ok(q.full>12)
  const far=Math.hypot(placeOf(c,5.02).z-placeOf(c,4.98).z)/.04;assert.ok(Math.abs(far-mid.v)<.5,'the speed it tells is the speed it goes')
})
