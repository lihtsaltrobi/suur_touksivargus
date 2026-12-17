import test from 'node:test'
import assert from 'node:assert/strict'
import {solid,inside} from '../public/city.js'
import {checkLanding,restore} from '../public/resume.js'
import {freeLanding} from '../public/resume-spot.js'

const tile={built:true,solids:[]}
const town={tiles:new Map([['0,0',tile]]),current:()=>tile,water:()=>false,height:()=>0}
const door={x:0,z:0,y:.09,a:.42,room:'city'}
const empty=()=>[]
const house=solid(0,0,9,10,20,.46)

test('B1452: a second set of walls can close over a valid saved door after the ground arrives',()=>{
  const p={...door}
  restore(door,{p,stats:{},w:{},net:{},pitch:{set(){}},weapon:{set(){}},toast(){}})
  let n=0
  const find=()=>{n++;return freeLanding(p,town,tile.solids,[],empty)}
  assert.equal(checkLanding(town,p,find),undefined)
  assert.equal(checkLanding(town,p,find),undefined)
  assert.equal(n,1)
  tile.solids=[house]
  const spot=checkLanding(town,p,find)
  assert.ok(spot&&!inside(house,spot.x,spot.z,.8))
  Object.assign(p,spot)
  tile.solids=[house,solid(p.x,p.z,2,2,3)]
  assert.ok(checkLanding(town,p,find))
  p.x=50;tile.solids=[solid(50,p.z,6,6,7)]
  assert.equal(checkLanding(town,p,find),undefined)
  assert.equal(n,3)
})
test('B1452: preserve clear streets, rooftops, open floors and courtyards',()=>{
  const hole=[[-2,-2],[2,-2],[2,2],[-2,2],[-2,-2]]
  const courtyard={minX:-8,minZ:-8,maxX:8,maxZ:8,line:hole.map(([x,z])=>[4*x,4*z]),holes:[hole],h:8}
  for(const b of [solid(5,5,4,4,3),{...house,base:3},{...house,roofAt:()=>0},courtyard]){
    assert.equal(freeLanding(door,town,[b],[],empty),undefined)
  }
  assert.equal(freeLanding({...door,y:20},town,[house],[],empty),undefined)
})
test('B1452: land outside adjacent buildings, vehicles and water at local ground height',()=>{
  const world={...town,height:()=>3,water:(x,z)=>z<0}
  const wall=solid(5,0,7,23,19),car=solid(0,6,5,3,1.5)
  const spot=freeLanding(door,world,[house,wall],[],()=>[car])
  assert.ok(spot.z>=0&&spot.y===3.09)
  for(const b of [house,wall,car])assert.ok(!inside(b,spot.x,spot.z,.7))
})
