// B1384: the light things of the street give way to a car. B1546: a lamp post stops one at town speed and dents it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {things,thing,stand,keep,clear,restore,same,weight,energy,lean,hurt,whole,crashBlow,flight,pose,hulls,takes,force,felt,worn,firm,wearAfter,health,crossing,nearest} from '../public/thing-rules.js'
import {impact,masses} from '../public/mass-rules.js'
import {post} from '../public/props-rules.js'
import {vehicles,drive} from '../public/physics.js'
import {crashWear} from '../public/crash.js'
import {weapons,blastDamage} from '../public/weapons.js'
import {moves} from '../public/fists.js'

const road=(q,speed,throttle=0,type='Car')=>{
  const p={ride:type,x:0,y:0,z:0,a:0,speed},walls=[...q.solids]
  // As things.js knock() does it.
  const knock=(thing,v,angle)=>{
    const o=impact(weight(type),v,thing.kind,undefined,whole(thing))
    hurt(thing,o.gives==='breaks'?Infinity:crashBlow(thing.kind,o.spent)+lean(vehicles[type].power)/60)
    if(thing.left>0)return o
    if(o.gives==='stops'){o.gives='breaks';o.after=0}
    thing.angle=angle;clear(thing);return o
  }
  let worst=0,frames=0
  while(frames++<240&&p.z>-12)worst=Math.max(worst,drive(p,throttle,1/60,walls.filter(b=>q.list.includes(b)),[],{knock}))
  return {p,worst,frames}
}
const lamp=()=>{const t={props:[],things:[]},q=stand(t,thing('lamp',0,0,-6),[],post(0,-6,.12,5.5));q.list=t.props;return q}

test('B1546: a lamp post stops a car at town speed and dents it; a fast car breaks it and is dented all the same',()=>{
  let q=lamp(),{p,worst}=road(q,14)
  assert.equal(q.list.length,1);assert.ok(worst>13,'the whole speed: '+worst);assert.ok(crashWear(0,worst)>.5)
  assert.ok(Math.abs(p.speed)<.1||p.speed<0,'B956: it stopped, or springs back a little: '+p.speed);assert.ok(p.z>-6)
  q=lamp();({p,worst}=road(q,25))
  assert.equal(q.list.length,0);assert.ok(crashWear(0,worst)>crashWear(0,14),'more than at town speed: '+worst)
  assert.ok(p.z<-12);assert.ok(p.speed>5&&p.speed<25,'slower: '+p.speed)
})
test('a car that has stopped against a post pushes it over in about a second',()=>{
  const q=lamp(),{p}=road(q,0,1)
  assert.equal(q.list.length,0);assert.ok(p.z<-6)
})
test('a scooter does not break a lamp post, a wall without a thing stops the car',()=>{
  const q=lamp();road(q,9,0,'Bolt');assert.equal(q.list.length,1)
  const wall={solids:[post(0,-6,.3,9)],list:null};wall.list=wall.solids
  const {p,worst}=road(wall,14);assert.ok(worst>6);assert.ok(p.z>-6)
})
test('B1546: every thing has a weight and a strength; at 30 km/h a car breaks a bin, a bench, a sign, a bollard (B1648) and a pavement board, not a lamp post or a big board',()=>{
  for(const [kind,q] of Object.entries(things)){
    // B1200: the loose ones stand on no foot; breakables.test.mjs has them.
    if(q.loose){assert.ok(q.kg>0&&q.holds>0&&q.kg===masses[kind].kg&&!masses[kind].fixed,kind);continue}
    assert.ok(q.kg>0&&q.holds>0&&q.name&&q.kg===masses[kind].kg&&masses[kind].strength>0&&masses[kind].fixed,kind)
    assert.equal(impact(vehicles.Car.mass,30/3.6,kind).gives,['bin','bench','sign','bollard','adSmall'].includes(kind)?'breaks':'stops',kind)
  }
  for(const kind of ['bin','bench'])assert.ok(impact(1300,14,kind).after>12&&impact(1300,14,kind).blow<6,kind)
  assert.equal(energy(1300,14),127.4)
})
test('what hangs on a thing goes and comes back with it',()=>{
  const t={props:[],things:[]},lamps=[[9,9,9]],q=stand(t,thing('lamp',5,0,5),[],post(5,5,.1,5))
  keep(q,lamps,[5,5,6]);hurt(q,4)
  clear(q);assert.deepEqual([t.props.length,lamps.length,t.props.version],[0,1,1])
  restore(q);restore(q);assert.deepEqual([t.props.length,lamps.length,q.left],[1,2,undefined])
  assert.ok(same(q,'lamp',5.4,5.2)&&!same(q,'bin',5,5)&&!same(q,'lamp',8,5))
})
test('a piece flies forward, stays above the ground and comes to rest lying down',()=>{
  for(const speed of [1,4,9,14,33])for(const [kg,high,lie,tall] of [[90,2.8,.2,true],[30,.5,.3,true],[8,.6,.05,false]]){
    const f=flight({kg,speed,high,lie,tall,luck:.4})
    let last=0
    assert.ok(Math.abs(pose(f,0).up-high)<1e-9&&pose(f,0).go===0&&pose(f,0).turn===0)
    for(let t=0;t<=f.time+.1;t+=.02){const {go,up}=pose(f,t);assert.ok(go>=last-1e-9&&up>0&&Number.isFinite(go));last=go}
    const end=pose(f,f.time),halves=end.turn/Math.PI
    assert.ok(Math.abs(end.up-lie)<1e-6)
    assert.ok(Math.abs(halves*2%2)===(tall?1:0),'lies flat: '+halves)
    if(speed===14)assert.ok(last>8,'out of the way')
  }
})

test('B1398: every thing and vehicle is in the one table, with a material the table knows',()=>{
  assert.deepEqual(Object.keys(hulls).sort(),Object.keys(vehicles).sort())
  for(const q of [...Object.values(things),...Object.values(hulls)]){
    assert.ok(q.holds>0&&q.name&&takes[q.made],q.name)
    for(const by of Object.keys(force))assert.ok(takes[q.made][by]>=0,q.made+' '+by)
  }
})
test('B1398: fists do nothing to a post or a car, break a bench and tip a bin over',()=>{
  const kicks=kind=>Math.ceil(things[kind].holds/felt(kind,'fist',moves.kick.damage))
  assert.equal(felt('lamp','fist',100),0);assert.equal(worn('Car','fist',100),0)
  assert.ok(kicks('bin')>=2&&kicks('bin')<=5);assert.ok(kicks('bench')>kicks('bin')&&kicks('bench')<=12)
})
test('B1398: a car stands about a pack of bullets, a scooter a few, a van more',()=>{
  const shots=type=>Math.ceil(3/worn(type,'bullet',weapons[0].damage))
  assert.ok(shots('Car')>=20&&shots('Car')<=40);assert.ok(shots('Bolt')<=8);assert.ok(shots('Van')>shots('Car')&&shots('Sport')<shots('Car'))
})
test('B1398: a grenade breaks a sign further off than a lamp post and dents a car by distance',()=>{
  const far=kind=>{let d=0;while(d<9&&felt(kind,'blast',blastDamage(d))>=things[kind].holds)d+=.1;return d}
  assert.ok(far('sign')>far('lamp')&&far('lamp')>2&&far('sign')<7)
  const at=d=>worn('Car','blast',blastDamage(d));assert.ok(at(0)<3&&at(0)>at(2)&&at(2)>at(5)&&at(5)>0&&at(7)===0)
})
test('B1398: a crash hurts a sturdy vehicle less and the ordinary car as before',()=>{
  assert.equal(firm('Car'),1);assert.ok(firm('SUV')>1&&firm('Van')>1&&firm('Sport')<1)
  assert.equal(crashWear(.5,15,firm('Car')),crashWear(.5,15));assert.ok(crashWear(0,15,firm('SUV'))<crashWear(0,15))
})
test('B1398: health is what is left, wear never passes 3',()=>{
  const q={kind:'bench'};assert.equal(health(q),100);hurt(q,things.bench.holds/2);assert.equal(health(q),50)
  assert.equal(health({wear:1.5},'Car'),50);assert.equal(wearAfter(2.9,1),3);assert.equal(wearAfter(undefined,.126),.13)
})
test('B1398: a shot meets a turned box and passes beside and above it',()=>{
  const a=Math.PI/2,b={x:0,z:-10,w:2,d:4,h:1.5,c:Math.cos(a),s:Math.sin(a)}
  const t=crossing(b,0,[0,1,0,0,1,-20],0);assert.ok(Math.abs(t-.45)<1e-9)
  assert.equal(crossing(b,0,[0,2,0,0,2,-20]),Infinity);assert.equal(crossing(b,0,[3,1,0,3,1,-20]),Infinity)
  const n=nearest(b,1.5,0);assert.ok(Math.abs(n.x-1.5)<1e-9&&Math.abs(n.z+9)<1e-9)
})
