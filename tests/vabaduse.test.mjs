// B1481: Vabaduse väljak from the ALS point cloud: the terrace of the Victory Column, the square, the sunken ramp and
// the steps between them.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {prepare,patched,walks} from '../public/grades.js'
import {terrain,footing,datum} from '../public/streets.js'
import {treads} from '../public/patkuli-rules.js'
import {vabaduseGrades,vabadusePlaza,source} from '../server/vabaduse.mjs'
import {column} from '../public/victory.js'
import {statue} from '../public/dish.js'

const data=JSON.parse(readFileSync(new URL('../server/vabaduse.json',import.meta.url)))
const tile=()=>({x:600,z:600,grid:Array(289).fill(17),ways:[],grades:prepare(vabaduseGrades(2,2),datum)})
const asl=(t,x,z)=>terrain(t,x,z)+datum,between=(v,a,b)=>v>a&&v<b

test('only tile 2,2 gets the square, from ground points of the Land Board point cloud',()=>{
  assert.match(source,/Maa- ja Ruumiamet.*class 2.*\d{4}-\d\d-\d\d.*OpenStreetMap/)
  assert.deepEqual(vabaduseGrades(2,1),[]);assert.equal(vabadusePlaza(1,2),null)
  const [patch]=vabaduseGrades(2,2);assert.equal(patch.kind,'patch')
  // On the vertices of the tile's 3.125 m ground mesh, so no height is smoothed twice.
  for(const v of [patch.x-450,patch.z-450])assert.ok(Math.abs(v/(300/96)-Math.round(v/(300/96)))<1e-9)
  assert.equal(patch.h.length,patch.cols*patch.rows);assert.ok(patch.h.every(h=>h>12&&h<40))
})
test('the column stands on its terrace 3 m over the square, Harjumägi behind it and the ramp sunk 4 m into it',()=>{
  const t=tile()
  assert.ok(between(asl(t,column.x,column.z),21,21.8),'terrace '+asl(t,column.x,column.z))
  assert.ok(between(asl(t,494,482),23.8,24.6),'upper terrace behind the wall')
  for(const [x,z] of [[545,500],[580,480],[590,520]])assert.ok(between(asl(t,x,z),16.9,18.2),'square '+x+','+z)
  // The square falls about a metre from the column end to Jaani kirik's.
  assert.ok(asl(t,540,500)-asl(t,598,500)>.6)
  assert.ok(asl(t,560,568)<15,'bottom of the ramp '+asl(t,560,568))
  // Far from the patch the elevation model is left alone.
  assert.ok(Math.abs(terrain(t,740,740)-(17-datum))<.01)
  const [patch]=t.grades;assert.equal(patched(patch,patch.x-1,patch.z,5),5)
  // The plate stands on the flat beside the ramp, not on its rim.
  assert.ok(between(asl(t,statue.x,statue.z),18,19.3))
})
test('the steps up to the terrace: 21 of them across the stair, 15 cm each, and feet keep to them',()=>{
  const f=data.flights.find(f=>f.id===96205328);assert.equal(f.steps,21);assert.equal(f.width,16.4)
  const rise=(f.line.at(-1)[2]-f.line[0][2])/f.steps;assert.ok(between(rise,.13,.16),'rise '+rise)
  for(const g of data.flights){const r=Math.abs(g.line.at(-1)[2]-g.line[0][2])/g.steps;assert.ok(between(r,.08,.21),g.id+' '+r)}
  const t=tile(),[a,b]=f.line,mid=[(a[0]+b[0])/2,(a[1]+b[1])/2],h=(a[2]+b[2])/2-datum
  assert.ok(walks(t.grades,...mid).some(v=>Math.abs(v-h)<.05))
  assert.ok(Math.abs(footing(t,...mid,h)-h)<.05,'on the flight')
  // Every tread is within one step of the next, so a walker climbs them all.
  const list=treads(f.steps,6.9,a[2],b[2]);for(let k=1;k<list.length;k++)assert.ok(list[k].top-list[k-1].top<.2)
  assert.ok(data.flights.some(f=>f.id===136279281),'the 31 steps down the sunken ramp')
})
test('retaining walls come in short pieces with both grounds, the sunken ramp\'s over 3 m deep',()=>{
  const {walls,paving}=vabadusePlaza(2,2)
  for(const line of walls)for(let k=1;k<line.length;k++)assert.ok(Math.hypot(line[k][0]-line[k-1][0],line[k][1]-line[k-1][1])<=2.1)
  assert.ok(walls.some(line=>line.some(([,,low,high])=>high-low>3)))
  assert.ok(walls.every(line=>line.every(([,,low,high])=>high>=low)))
  assert.equal(paving.length,3)
})
