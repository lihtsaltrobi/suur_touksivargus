import test from 'node:test'
import assert from 'node:assert/strict'
import {solid,inside} from '../public/city.js'
import {arrivalSpot,lineOfSight,crossing,approach,nearestPatrol,nearestStation,exitSpot,witnessed,witnessRange} from '../public/police.js'

test('the nearest station wins, and the fallback serves while the list is empty',()=>{
  const office={x:0,z:0,name:'Office'}
  const stations=[{x:-1600,z:-20,name:'Kesklinn'},{x:5900,z:120,name:'Ida-Harju'}]
  assert.equal(nearestStation([],10,10,office),office)
  assert.equal(nearestStation(stations,-1000,0,office).name,'Kesklinn')
  assert.equal(nearestStation(stations,4000,0,office).name,'Ida-Harju')
})

const car=(x,z,police,parent={})=>({police,actor:{parent,position:{x,z}}})

test('the nearest patrol car is chosen, ignoring ordinary cars and disposed ones',()=>{
  const far=car(80,0,true),near=car(20,0,true),civilian=car(5,0,false),gone=car(1,0,true,null)
  assert.equal(nearestPatrol([far,civilian,gone,near],{x:0,z:0}),near)
  assert.equal(nearestPatrol([civilian],{x:0,z:0}),null)
})

const player={x:0,y:0,z:0,a:0}
const street={line:[[-100,30],[100,30]],width:7}
const footpath={line:[[-100,15],[100,15]],width:2}

test('a policeman arrives from a street about forty metres away, not from a footpath',()=>{
  const [x,z]=arrivalSpot([footpath,street],player,[])
  assert.equal(z,30)
  const away=Math.hypot(x,z)
  assert.ok(away>=25&&away<=80,'arrived '+away+' m away')
})

test('a street point inside a building is skipped',()=>{
  const house=solid(0,30,80,8,10)
  const [x]=arrivalSpot([street],player,[house])
  assert.ok(Math.abs(x)>40,'spawned inside the house at x '+x)
})

test('a policeman arrives out of sight: behind a building or behind the player, not in view ahead (B851)',()=>{
  // The player looks towards -z; the street ahead at z -40 is in plain view.
  const ahead={line:[[-100,-40],[100,-40]],width:7},behind={line:[[-100,40],[100,40]],width:7}
  const [,z]=arrivalSpot([ahead,behind],player,[])
  assert.equal(z,40)
  // A wall across the street ahead hides it, which beats being merely behind.
  const [,hidden]=arrivalSpot([ahead,behind],player,[solid(0,-10,300,.5,6)])
  assert.equal(hidden,-40)
})

test('without a usable street the policeman comes from behind the player, well away',()=>{
  const [x,z]=arrivalSpot([],player,[])
  assert.ok(Math.abs(x)<1e-9&&z===45,'appeared at '+x+','+z)
})

test('a released prisoner stands on the pavement in front of the station, not inside it (B850)',()=>{
  // The station point is the middle of a 20 x 12 m building that fronts the street at z 30.
  const home={x:0,z:18},building=solid(0,18,20,12,12)
  const [x,z]=exitSpot(home,[street],[building])
  assert.ok(!inside(building,x,z,.6),'still inside at '+x+','+z)
  assert.ok(z>25&&z<30&&Math.abs(x)<1,'not on the near pavement: '+x+','+z)
})

test('without a street nearby the prisoner steps out to the nearest free ground (B850)',()=>{
  const home={x:0,z:0},building=solid(0,0,10,30,12)
  const [x,z]=exitSpot(home,[],[building,solid(200,0,5,5,5)])
  assert.ok(!inside(building,x,z,.6))
  assert.ok(Math.hypot(x,z)<8,'walked '+Math.hypot(x,z)+' m')
  assert.deepEqual(exitSpot({x:5,z:5},[],[]),[5,5])
})

test('a crime counts only when police within range see it (B851)',()=>{
  const at={x:0,y:0,z:0}
  assert.equal(witnessed(at,[],[]),false)
  assert.equal(witnessed(at,[{x:30,y:0,z:0}],[]),true)
  assert.equal(witnessed(at,[{x:witnessRange+5,y:0,z:0}],[]),false,'too far away')
  assert.equal(witnessed(at,[{x:0,y:0,z:20}],[solid(0,10,20,1,8)]),false,'a building in between')
  assert.equal(witnessed(at,[{x:0,y:0,z:20},{x:-20,y:0,z:0}],[solid(0,10,20,1,8)]),true,'one of two sees it')
  assert.equal(witnessed(at,[{x:0,z:20}],[]),true,'a patrol car without a height')
})

test('a wall between two people blocks the line of sight',()=>{
  const wall=solid(0,1,6,.3,4)
  assert.equal(lineOfSight({x:0,y:0,z:0},{x:0,y:0,z:2},[wall]),false)
  assert.equal(lineOfSight({x:0,y:0,z:0},{x:0,y:0,z:2},[]),true)
  assert.equal(lineOfSight({x:0,y:0,z:0},{x:0,y:0,z:2},[solid(0,1,6,.3,.5)]),true)
})

test('only walls near the segment are checked, rotated and outlined ones included (B849)',()=>{
  const tilted=solid(2,5,8,.3,4,Math.PI/4),outline={line:[[-2,9],[2,9],[2,11],[-2,11],[-2,9]],h:6,minX:-2,maxX:2,minZ:9,maxZ:11}
  const far=Array.from({length:5000},(_,i)=>solid(400+i,400,2,2,9))
  const walls=[...far,tilted,outline,solid(0,1,6,.3,.5)]
  assert.deepEqual(crossing(walls,{x:0,z:0},{x:0,z:20},1),[tilted,outline])
  assert.deepEqual(crossing(walls,{x:-50,z:-50},{x:-40,z:-40}),[])
  // The tilted wall crosses x=0 well away from its centre.
  assert.equal(lineOfSight({x:0,y:0,z:0},{x:0,y:0,z:20},walls),false)
  assert.equal(lineOfSight({x:0,y:0,z:0},{x:9,y:0,z:0},walls),true)
  const start=performance.now()
  for(let i=0;i<200;i++)lineOfSight({x:0,y:0,z:0},{x:-30,y:0,z:-30},walls)
  assert.ok(performance.now()-start<500,'far walls are skipped')
})

test('the approach goes around a wall instead of through it',()=>{
  const wall=solid(0,3,4,.3,4)
  const officer={x:0,y:0,z:6}
  for(let i=0;i<120;i++){
    const angle=Math.atan2(officer.x-player.x,officer.z-player.z)
    approach(officer,angle,.1,[wall])
    assert.ok(!inside(wall,officer.x,officer.z,.3),'inside the wall at step '+i)
  }
  assert.ok(Math.hypot(officer.x,officer.z)<5.5,'did not get closer')
})
