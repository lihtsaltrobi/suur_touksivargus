import test from 'node:test'
import assert from 'node:assert/strict'
import {vehicles,controls} from '../public/motion.js'
import {leapGuard,topSpeed} from '../server/leap.mjs'
import {witnessed} from '../public/police.js'
import {crimes} from '../public/chase.js'
import {limits,margin,cooldown,builtUp,carriageways,onCarriageway,limitAt,speeding,ticket} from '../public/speeding-rules.js'

const kmh=type=>{const p={ride:type,speed:0};for(let i=0;i<1800;i++)controls(p,1,0,false,1/60);return p.speed*3.6}

test('B1450: top speeds per class break every limit, the sports car most, lorries stay governed',()=>{
  for(const type of ['Car','Estate','SUV'])assert.ok(kmh(type)>150&&kmh(type)<170,type+' '+kmh(type))
  assert.ok(kmh('Van')>limits.motorway+margin&&kmh('Van')<kmh('Car'),'van '+kmh('Van'))
  assert.ok(kmh('Sport')>=250,'sports car '+kmh('Sport'))
  assert.ok(kmh('Moto')>170)
  for(const type of ['Truck','Rig','Timber'])assert.ok(Math.abs(vehicles[type].speed*3.6-90)<1)
})

test('B1450: the leap check reads the same specs and lets the sports car run flat out',()=>{
  assert.equal(topSpeed({ride:'Sport'}),vehicles.Sport.speed*1.6)
  const guard=leapGuard(),g={},p={room:'city',x:0,y:0,z:0,ride:'Sport'}
  let t=0
  for(let i=1;i<=100;i++){
    const next={...p,x:i*vehicles.Sport.speed*.06}
    assert.equal(guard.step(g,p,next,t+=60),'ok');Object.assign(p,next)
  }
})

test('B1450: 50 in town, 90 outside, 110 on a dual carriageway, none off the road',()=>{
  assert.equal(limitAt({road:false,town:true}),null)
  assert.equal(limitAt({road:true,town:true,motorway:true}),50)
  assert.equal(limitAt({road:true,town:false}),90)
  assert.equal(limitAt({road:true,town:false,motorway:true}),110)
  const houses=n=>Array.from({length:n},(_,i)=>({line:[[i*5,30]]}))
  assert.equal(builtUp(houses(14),0,0),false)
  assert.equal(builtUp(houses(15),0,0),true)
  assert.equal(builtUp(houses(15),0,400),false)
  // Class 0 one-way roads only, found across a grid cell's edge.
  const grid=carriageways([[0,1,0,1,480,0,100,0],[0,0,2,3,0,900,800,0],[1,1,4,5,0,1800,800,0]])
  assert.equal(onCarriageway(grid,520,10),true)
  assert.equal(onCarriageway(grid,400,900),false)
  assert.equal(onCarriageway(grid,400,1800),false)
  assert.equal(onCarriageway(null,520,10),false)
})

test('B1450: police who see the player 20 km/h over give one star, then not again for a while',()=>{
  assert.equal(speeding(70,50,0),false)
  assert.equal(speeding(71,50,0),true)
  assert.equal(speeding(200,null,0),false)
  const calm={wanted:0,crime:'',last:-Infinity}
  // Unseen: nothing happens.
  assert.equal(ticket(calm,90,50,100,false),null)
  const one=ticket(calm,90,50,100,true)
  assert.deepEqual(one,{wanted:10,crime:crimes.speeding,last:100})
  // Seen again within the cooldown: no second star.
  assert.equal(ticket(one,90,50,100+cooldown-1,true),null)
  assert.equal(ticket(one,90,50,100+cooldown,true).wanted,10)
  // A worse chase keeps its name and is not raised.
  assert.deepEqual(ticket({wanted:25,crime:crimes.shooting,last:-Infinity},150,90,5,true),{wanted:25,crime:crimes.shooting,last:5})
  // The witness is B851's: in range with a clear line, not through a wall.
  const car={x:0,y:0,z:0},officer={x:30,z:0},wall={line:[[10,-5],[12,-5],[12,5],[10,5]],minX:10,maxX:12,minZ:-5,maxZ:5,h:10}
  assert.equal(witnessed(car,[officer],[]),true)
  assert.equal(witnessed(car,[officer],[wall]),false)
  assert.equal(witnessed(car,[{x:80,z:0}],[]),false)
})
