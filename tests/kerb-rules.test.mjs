// B1618: raised kerbs, pavement widths and what fills the strip to the houses (public/kerb-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {field,KERB,WALK,walkWidth,profile,frontage,wallAhead} from '../public/kerb-rules.js'
import {readFileSync} from 'node:fs'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
// A street along +x at z=0 (8 m, pavements 1.8 m), a side street joining from +z at x=50, a crossing at x=20.
const main={name:'Main',width:8,line:[[0,0],[100,0]]},side={name:'Side',width:7,line:[[50,0],[50,60]]}
const lift=field({ways:[main,side],crossings:[{x:20,z:0,dx:1,dz:0,half:2,reach:4+1.8+.5}]})
const near=(a,b,e=1e-9)=>Math.abs(a-b)<=e

test('the kerb stands KERB.rise over the carriageway and the pavement falls back to the ground at its edge', () => {
  assert.ok(KERB.rise>=.12&&KERB.rise<=.15,'12-15 cm')
  assert.equal(lift(80,0),0,'on the carriageway');assert.equal(lift(80,-3.9),0)
  assert.ok(near(lift(80,-4.01),KERB.rise),'at the kerb');assert.ok(near(lift(80,-4.4),KERB.rise),'over the granite')
  assert.ok(lift(80,-5)<KERB.rise&&lift(80,-5)>0,'falling across the pavement');assert.equal(lift(80,-6.2),0,'past it the ground')
  assert.equal(profile(-1),0);assert.equal(profile(.2),1);assert.equal(profile(2,2),0);assert.ok(profile(2,4)>0)
})
test('the kerb drops flush at a crossing, at a side street mouth and where the pavement ends', () => {
  assert.equal(lift(20,-4.2),0,'the crossing');assert.equal(lift(20,4.2),0)
  assert.ok(lift(17,-4.2)>0&&lift(17,-4.2)<KERB.rise,'easing back');assert.ok(near(lift(26,-4.2),KERB.rise))
  assert.equal(lift(50,4.2),0,'the side street is carriageway');assert.equal(lift(47,4.2),0,'its mouth');assert.ok(lift(45,4.2)>0&&lift(45,4.2)<KERB.rise)
  assert.ok(near(lift(50,-4.2),KERB.rise),'across the street from it the kerb stands')
  // Pavement on the right (bit 4) only in the first half of the street: the kerb comes down before its end.
  const half=field({ways:[main],edges:(w,s)=>s<50?31:31&~4})
  assert.ok(near(half(30,4.2),KERB.rise));assert.ok(half(49.9,4.2)<.002&&half(49,4.2)<KERB.rise);assert.equal(half(70,4.2),0);assert.ok(near(half(70,-4.2),KERB.rise))
})
test('round a bend the mitre corner is carriageway, its pavement is lifted; a bridge has none', () => {
  const bend={name:'B',width:8,line:[[0,0],[50,0],[80,30]]},b=field({ways:[bend]})
  const o=[.3827,-.9239] // outward along the bisector of the outer corner
  assert.equal(b(50+o[0]*4.2,o[1]*4.2),0,'inside the mitre');assert.ok(near(b(50+o[0]*4.5,o[1]*4.5),KERB.rise))
  const bridge=field({ways:[{...main,bridge:true}]});assert.equal(bridge(50,-4.2),0)
  // A street running onto a bridge: its kerb comes down before the deck.
  const on=field({ways:[{...main,line:[[0,0],[50,0]]},{...main,name:'Bridge',bridge:true,line:[[50,0],[100,0]]}]})
  assert.ok(near(on(30,-4.2),KERB.rise));assert.ok(on(49.5,-4.2)<.02)
})
test('pavements are as wide as the street class and district, a sidewalk tag first', () => {
  assert.equal(walkWidth({name:'Pärnu mnt',width:14},['','Tallinn','Kesklinna linnaosa','Südalinna asum']),WALK.centre)
  assert.equal(walkWidth({name:'Pärnu mnt',width:14}),WALK.main)
  assert.equal(walkWidth({name:'X',width:12,noise:72}),WALK.arterial)
  assert.equal(walkWidth({name:'Linda',width:7},['','Tallinn','Põhja-Tallinna linnaosa','Kalamaja asum']),WALK.narrow)
  assert.equal(walkWidth({name:'Pikk',width:6},['','Tallinn','Kesklinna linnaosa','Vanalinna asum']),WALK.old)
  assert.equal(walkWidth({name:'X',width:9}),WALK.street);assert.equal(walkWidth({name:'X',width:9,sidewalk:'3.5'}),3.5)
  assert.ok(Object.values(WALK).every(w=>w>=1.2&&w<=6))
})
test('the strip to a house: paving in town, gardens for detached houses, lawns between blocks stay', () => {
  assert.deepEqual(frontage('functionalist',3),{fill:'paving',edge:null})
  assert.deepEqual(frontage('',4,{town:true}),{fill:'paving',edge:null})
  assert.equal(frontage('',9,{town:true}).fill,null,'too far: a yard')
  assert.deepEqual(frontage('tallinnamaja',2),{fill:'paving',edge:null});assert.deepEqual(frontage('tallinnamaja',5),{fill:'garden',edge:'fence'})
  assert.deepEqual(frontage('woodhouse',4),{fill:'garden',edge:'hedge'});assert.equal(frontage('woodhouse',1).edge,'fence')
  assert.equal(frontage('panel9',8).fill,null,'a lawn between Soviet blocks');assert.equal(frontage('panel9',2).fill,'paving')
  assert.equal(frontage('newbuild',.1).fill,null,'nothing to fill')
})
test('a ray finds the first house wall', () => {
  const house={line:[[0,5],[10,5],[10,15],[0,15]]},hit=wallAhead(()=>[house],5,0,0,1,20)
  assert.ok(near(hit.d,5)&&hit.house===house);assert.equal(wallAhead(()=>[house],5,0,0,1,4),null);assert.equal(wallAhead(()=>[house],5,0,0,-1,20),null)
})
test('streets.js lays pavements, kerbs and their face on the lift and stands everyone on it', () => {
  const s=read('streets.js')
  assert.ok(s.includes("(road(tile,x,z)??terrain(tile,x,z))+kerbs(tile).raise(x,z) // B1618"))
  assert.ok(s.includes('+h+(lifted?raiseAt(u,v):0)'),'surface pieces on the lift')
  assert.ok(s.includes("walk(edge,s0+step/m*(k+e)/2,step/m*(e-k),width,side,way,ground)")) // B1645: with its wear
  // B1982: moved from city.js: made with the house's numbers (tile worker or page), and hung on its solid from them.
  for(const line of ["own.kind=house?.type||''",'building.kind=q.kind'])assert.ok(read('house-job-rules.js').includes(line),line)
})
