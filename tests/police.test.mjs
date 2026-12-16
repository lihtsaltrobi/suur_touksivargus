import test from 'node:test'
import assert from 'node:assert/strict'
import {solid,inside} from '../public/city.js'
import {arrivalSpot,lineOfSight,approach} from '../public/police.js'

const player={x:0,y:0,z:0}
const street={line:[[-100,30],[100,30]],width:7}
const footpath={line:[[-100,15],[100,15]],width:2}

test('a policeman arrives from a street about twenty metres away, not from a footpath',()=>{
  const [x,z]=arrivalSpot([footpath,street],player,[])
  assert.equal(z,30)
  const away=Math.hypot(x,z)
  assert.ok(away>=14&&away<=40,'arrived '+away+' m away')
})

test('a street point inside a building is skipped',()=>{
  const house=solid(0,30,30,8,10)
  const [x]=arrivalSpot([street],player,[house])
  assert.ok(Math.abs(x)>15,'spawned inside the house at x '+x)
})

test('without a usable street the policeman appears beside the player',()=>{
  assert.deepEqual(arrivalSpot([],player,[]),[12,8])
})

test('a wall between two people blocks the line of sight',()=>{
  const wall=solid(0,1,6,.3,4)
  assert.equal(lineOfSight({x:0,y:0,z:0},{x:0,y:0,z:2},[wall]),false)
  assert.equal(lineOfSight({x:0,y:0,z:0},{x:0,y:0,z:2},[]),true)
  assert.equal(lineOfSight({x:0,y:0,z:0},{x:0,y:0,z:2},[solid(0,1,6,.3,.5)]),true)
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
