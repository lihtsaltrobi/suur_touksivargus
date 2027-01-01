// B1200 (M135): interactive and breakable things of the street: what breaks at what speed, debris, the reset, the
// police, lifting and throwing, and the shared room state.
import test from 'node:test'
import assert from 'node:assert/strict'
import {loose,breakSpeed,slowdown,resetAfter,watch,due,most,sets,bodies,bitsOf,debris,property,policeReach,vandalism,bumpGap,
  reach,kick,kickable,liftable,throwSpeed,hands,MOST,keyOf,validBroke,validToss,validPushed,strewn} from '../public/breakables-rules.js'
import {things,thing,stand,hurt,whole,crashBlow,lean,clear,weight,felt} from '../public/thing-rules.js'
import {impact,masses} from '../public/mass-rules.js'
import {encode} from '../public/topple-rules.js'
import {post,slab} from '../public/props-rules.js'
import {vehicles,drive} from '../public/physics.js'
import {escalate,crimes,maxWanted} from '../public/chase.js'
import {weapons} from '../public/weapons.js'
import {moves} from '../public/fists.js'
import {validState} from '../server/state.mjs'

test('the loose things: a cone, a box, a crate and a café chair, light and free, in the one table',()=>{
  assert.deepEqual(loose.sort(),['barrier','box','chair','cone','crate'])
  for(const k of loose.filter(k=>k!=='barrier')){ // B2388: that one is too heavy for the hands
    assert.ok(things[k].name&&things[k].kg>0&&things[k].kg<=12&&!masses[k].fixed,k)
    assert.ok(liftable(k)&&kickable(k),k)
  }
  assert.ok(kickable('bin')&&!liftable('bin')&&!kickable('lamp')&&!liftable('shelter'))
})
test('what breaks at what speed for a car: a bin almost at once, a lamp post only from about 60 km/h, a tree never',()=>{
  for(const k of loose)assert.equal(breakSpeed(k),0,k)
  assert.ok(breakSpeed('bin')<4&&breakSpeed('bench')<5)
  assert.ok(breakSpeed('sign')>5&&breakSpeed('sign')<10)
  assert.ok(breakSpeed('lamp')>15&&breakSpeed('lamp')<20,'lamp '+breakSpeed('lamp'))
  assert.ok(breakSpeed('shelter')>12)
  assert.equal(breakSpeed('tree'),Infinity);assert.equal(breakSpeed('wall'),Infinity)
  // A scooter with its rider still knocks a cone away; it does not break a lamp post.
  assert.equal(breakSpeed('cone',weight('Bolt')),0);assert.ok(breakSpeed('lamp',weight('Bolt'))>40)
})
test('at 15 m/s the light ones cost a car next to nothing, a bin a little, a lamp post all of its speed',()=>{
  for(const k of loose.filter(k=>k!=='barrier')){const s=slowdown(k,1300,15);assert.ok(s>0&&s<.02,k+' '+s)}
  assert.ok(slowdown('bin',1300,15)<.1&&slowdown('bin',1300,15)>slowdown('cone',1300,15))
  assert.equal(slowdown('lamp',1300,15),1)
  assert.ok(slowdown('lamp',1300,25)<1,'a fast car breaks it and drives on')
  assert.equal(impact(1300,15,'cone').gives,'knocked');assert.ok(impact(1300,15,'cone').away>15)
})
// As things.js knock() does it: what does not stop the car goes.
const road=(list,speed,type='Car')=>{
  const t={props:[],things:[]},p={ride:type,x:0,y:0,z:0,a:0,speed}
  for(const [kind,z,solid] of list)stand(t,thing(kind,0,0,z),[],solid)
  const knock=(q,v)=>{
    const o=impact(weight(type),v,q.kind,undefined,whole(q))
    hurt(q,o.gives!=='stops'?Infinity:crashBlow(q.kind,o.spent)+lean(vehicles[type].power)/60)
    if(q.left>0)return o
    if(o.gives==='stops'){o.gives='breaks';o.after=0}
    clear(q);return o
  }
  let frames=0
  while(frames++<300&&p.z>-30)drive(p,0,1/60,t.props.slice(),[],{knock})
  return {p,t}
}
test('a car at 15 m/s through a row of cones, boxes and bins: all of them go, the car hardly slows; a lamp post stops it',()=>{
  const row=[['cone',-4,post(0,-4,.18,.65)],['cone',-6,post(0,-6,.18,.65)],['box',-8,slab(0,-8,.5,.42,.55)],['bin',-11,post(0,-11,.3,1)],
    ['crate',-14,slab(0,-14,.6,.4,.55)],['chair',-17,slab(0,-17,.46,.46,.9)],['bin',-20,post(0,-20,.3,1)]]
  const {p,t}=road(row,15),free=road([],15).p.speed
  assert.equal(t.props.length,0,'all knocked away');assert.ok(p.z<-25)
  assert.ok(p.speed<free&&free-p.speed<1.6,'slower, a little: '+p.speed+' against '+free)
  const lamp=road([['lamp',-6,post(0,-6,.12,5.5)]],15)
  assert.equal(lamp.t.props.length,1);assert.ok(lamp.p.z>-6)
})
test('shots and kicks: a shelter shatters after a clip, a bin tips after a few kicks, a box after one',()=>{
  const shots=k=>Math.ceil(things[k].holds/felt(k,'bullet',weapons[0].damage))
  assert.ok(shots('shelter')<=10&&shots('bin')<=8&&shots('cone')<=3,shots('shelter')+' '+shots('bin'))
  const kicks=k=>Math.ceil(things[k].holds/felt(k,'fist',moves.kick.damage))
  assert.equal(kicks('box'),1);assert.ok(kicks('cone')<=2&&kicks('crate')<=4)
})
test('debris: a few pieces, never more than the cap; glass most, a cone or a chair none',()=>{
  for(const k of Object.keys(things))for(const v of [0,3,15,40,1e6]){const n=debris(k,v);assert.ok(Number.isInteger(n)&&n>=0&&n<=most,k+' '+v)}
  assert.equal(debris('cone',20),0);assert.equal(debris('chair',20),0)
  assert.equal(bitsOf('shelter'),'glass');assert.equal(bitsOf('box'),'litter');assert.equal(bitsOf('crate'),'splinters')
  assert.ok(debris('lamp',5)>debris('crate',5)&&debris('crate',5)>0)
  assert.ok(debris('bin',20)>=debris('bin',2))
  assert.ok(sets*most<=100&&bodies<=80,'a cap on what lies about')
})
test('a broken thing comes back after 3 to 5 minutes, unseen: not while someone stands close, at the latest a spell later',()=>{
  assert.ok(resetAfter>=180&&resetAfter<=300)
  const until=1000
  assert.equal(due(until,999,500),false)
  assert.equal(due(until,1000,watch+1),true)
  assert.equal(due(until,1100,10),false,'someone looks at it')
  assert.equal(due(until,until+resetAfter,10),true,'not for ever')
})
test('breaking public property in front of the police: a little wanted, less than a shot; a cardboard box is nobody\'s',()=>{
  assert.ok(property('lamp')&&property('bin')&&property('shelter')&&property('cone'))
  assert.ok(!property('box')&&!property('crate')&&!property('chair')&&!property('house'))
  assert.ok(vandalism(0)>0&&vandalism(0)<escalate(0,crimes.shooting,''))
  assert.ok(vandalism(20)>20&&vandalism(20)<escalate(20,crimes.shooting,crimes.theft))
  assert.equal(vandalism(maxWanted),maxWanted)
  assert.ok(policeReach>=20&&policeReach<=50&&bumpGap>=1)
  assert.equal(crimes.vandalism,'Lõhkumine')
})
test('lifting and throwing: from the chest ahead, the lighter the faster',()=>{
  for(const k of loose)assert.ok(throwSpeed(k)>=3.5&&throwSpeed(k)<=6,k)
  assert.ok(throwSpeed('box')>=throwSpeed('crate'))
  const h=hands({x:10,y:2,z:10},0);assert.ok(Math.abs(h.x-10)<1e-9&&h.z<10&&h.y>2.8&&h.y<3.3)
  assert.ok(reach>1&&reach<2.5&&kick>2)
})
test('the room state entry: checked on the server, at most MOST of them',()=>{
  const o={k:'bin',x:120.5,z:-33.2,a:1.2,v:15,until:1.7e9}
  const key=keyOf(o.k,o.x,o.z);assert.equal(key,'broke:bin:121:-33')
  assert.ok(validBroke(key,o));assert.ok(validBroke(keyOf('cone',1,2),{k:'cone',x:1,z:2,a:0,v:0,until:5,h:true}))
  assert.ok(!validBroke('broke:bin:0:0',o),'key of another place')
  assert.ok(!validBroke(keyOf('car',1,1),{...o,k:'car',x:1,z:1}),'not a thing')
  assert.ok(!validBroke(key,{...o,v:99}));assert.ok(!validBroke(key,{...o,h:1}));assert.ok(!validBroke(key,{...o,more:'x'}))
  assert.ok(!validBroke(key,{...o,until:NaN}))
  // B1997: how its pieces came to lie, a pose of 18 characters each.
  const end=encode([[0,120.5,.2,-33,0,0,0,1,0,0]],{x:120.5,y:0,z:-33.2})
  assert.ok(validBroke(key,{...o,end})&&validBroke(key,{...o,end:end.repeat(12)})&&!validBroke(key,{...o,end:end.repeat(13)})&&!validBroke(key,{...o,end:end.slice(1)}))
  assert.ok(validPushed([['bin',1,2,0,end]])&&!validPushed([['bin',1,2,0,'x']])&&!validPushed([['house',1,2,0,end]])&&!validPushed([]))
  const many=n=>Object.fromEntries(Array.from({length:n},(_,i)=>{const e={k:'cone',x:i*3,z:5,a:0,v:3,until:9}; return [keyOf('cone',e.x,e.z),e]}))
  assert.ok(validState('city',many(MOST)));assert.ok(!validState('city',many(MOST+1)))
  assert.ok(!validState('city',{[key]:{...o,k:'lamp'}}))
})
test('a throw in an event: only of a loose thing (or a dragged bin, B1159), at a throwing speed, near where it was taken',()=>{
  const e={k:'cone',x:5,z:5,X:6,Y:1,Z:4,a:.5,v:9}
  assert.ok(validToss(e));assert.ok(validToss({...e,k:'bin',v:0}));assert.ok(!validToss({...e,k:'lamp'}));assert.ok(!validToss({...e,u:40}));assert.ok(!validToss({...e,v:40}));assert.ok(!validToss({...e,X:NaN}))
  assert.ok(!validToss(null))
})
test('the loose things along a street: the same everywhere, by the right piece, a share of them',()=>{
  let cones=0,chairs=0,boxes=0,n=0
  for(let x=0;x<600;x+=7)for(let z=0;z<600;z+=11){
    n++
    for(const kind of [0,1,2]){
      const a=strewn(kind,x,z);assert.deepEqual(strewn(kind,x,z),a)
      for(const [k,u,v] of a){
        assert.ok(loose.includes(k)&&Math.hypot(u,v)<5,k)
        assert.equal(k==='cone',kind===0);assert.equal(k==='chair',kind===1)
      }
      if(kind===0&&a.length)cones++;if(kind===1&&a.length)chairs++;if(kind===2&&a.length)boxes++
    }
  }
  for(const share of [cones/n,chairs/n,boxes/n])assert.ok(share>.05&&share<.4,String(share))
})
