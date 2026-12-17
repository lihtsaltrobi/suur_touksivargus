import test from 'node:test'
import assert from 'node:assert/strict'
import {lanes,turnLanes,direct,bansAt,busRuns} from '../server/oneway.mjs'
import {network,edgeBetween,laneFor,lanePlan,turnOf,circuitPath,sane,walk,turnPoint,laneOffset} from '../public/traffic.js'
import {laneSide} from '../public/transit.js'
import {arrowShape,asphalt} from '../public/streets.js'

test('B1418: turn lanes, lanes per direction, links and bus lanes from the OSM tags',()=>{
  assert.equal(turnLanes('slight_left|slight_left|slight_left'),'l|l|l')
  assert.equal(turnLanes('left|left|through|through;right'),'L|L|T|TR')
  assert.equal(turnLanes('left|none||merge_to_right'),'L|||T')
  assert.deepEqual(lanes({highway:'tertiary',oneway:'yes',lanes:'2','turn:lanes':'right|right'}),[0,'R|R','',0,0,0])
  assert.deepEqual(lanes({highway:'secondary_link',oneway:'yes','turn:lanes':'left|left'}),[1,'L|L','',0,0,0])
  assert.deepEqual(lanes({highway:'primary',lanes:'5','lanes:forward':'3','lanes:backward':'2','turn:lanes:forward':'left|through|through','bus:lanes:backward':'yes|designated'}),[0,'L|T|T','',3,2,2])
  assert.deepEqual(lanes({highway:'primary',oneway:'yes',lanes:'4','lanes:bus':'1'}),[0,'','',0,0,1])
  assert.equal(lanes({highway:'residential'}),null)
})
test('B1418: a game street drawn against the OSM line gets the turn lanes of its own direction',()=>{
  const road={oneway:0,lanes:4,line:[[0,0],[100,0]],more:[0,'L|T','T|R',2,2,1]}
  const along={line:[[0,0],[100,0]],width:12},against={line:[[100,0],[0,0]],width:12}
  direct([along,against],()=>[road])
  assert.deepEqual(along.turns,['L|T','T|R']);assert.equal(along.bus,1)
  assert.deepEqual(against.turns,['T|R','L|T']);assert.equal(against.bus,2)
})
test('B1418: a car takes the lane its turn needs, from turn:lanes or else the outer lane',()=>{
  assert.equal(laneFor('L|T|T','L',3,0),2)
  assert.ok([0,1].includes(laneFor('L|T|T','T',3,2)))
  assert.equal(laneFor('l|l|l','l',3,1),1) // Endla: any of the three
  assert.equal(laneFor('T|TR','R',2,1),0)
  assert.equal(laneFor('','L',2,0),1)
  assert.equal(laneFor(undefined,'R',3,2),0)
  assert.equal(laneFor(undefined,'T',3,2),null)
  // A one-way street with a left turn lane into a junction: the left turn keeps left up to the stop line.
  const street={line:[[-200,0],[-100,0],[0,0]],width:10,oneway:true,lanes:3,turns:['L|T|TR','']}
  const cross={line:[[0,-200],[0,0],[0,200]],width:7}
  const nodes=network([street,cross]),leg=(a,b)=>{const e=edgeBetween(nodes,a,b);return {from:a,to:b,width:e.width,len:e.len,oneway:e.oneway,lanes:e.lanes}}
  const left=[leg([-200,0],[-100,0]),leg([-100,0],[0,0]),leg([0,0],[0,-200])]
  assert.equal(turnOf(left[1],left[2]),'L')
  const ks=lanePlan(nodes,left,0)
  assert.equal(ks.get(left[1]),2);assert.equal(ks.get(left[0]),2)
  const points=circuitPath([...left,...left.map(l=>({...l,from:l.to,to:l.from})).reverse()],0,ks)
  // Heading east the right is +z, so the leftmost lane lies at -z.
  assert.ok(points.some(([x,z])=>x===-100&&Math.abs(z-laneOffset(left[1],2))<.01))
  const right=[left[0],left[1],leg([0,0],[0,200])]
  assert.equal(lanePlan(nodes,right,2).get(right[1]),0)
})
test('B1418: cars obey turn restrictions at the via node',()=>{
  const east={line:[[-200,0],[0,0]],width:7,oneway:true,lanes:2},on={line:[[0,0],[200,0]],width:7},cross={line:[[0,-200],[0,0],[0,200]],width:7}
  // Headings in degrees as pack-oneway.mjs writes them: atan2(dx,dz), so east is 90 and north (-z) 180.
  const ban=network([east,on,cross],[[0,.5,0,90,180]]),only=network([east,on,cross],[[7,0,0,90,90]])
  const exits=nodes=>sane([-100,0],'0,0',nodes.get('0,0').filter(e=>e.a[0]!==-200),[],nodes).map(e=>e.b[0]===200?'on':e.a[1]===-200?'north':'south').sort()
  assert.deepEqual(exits(ban),['on','south'])
  assert.deepEqual(exits(only),['on'])
  for(let seed=0;seed<20;seed++){
    const legs=walk(ban,edgeBetween(ban,[-200,0],[0,0]),[-200,0],seed,()=>true,250)
    assert.ok(!legs.some(l=>l.from[0]===0&&l.to[1]<0),'turned left where it may not')
  }
  assert.deepEqual(bansAt(0,0,{'0,0':[[3,10,20,0,180]]}),[[3,1,2,0,180]])
})
test('B1418: on an ordinary road that ends in the data a car turns at the last junction, not mid-road',()=>{
  const main={line:[[0,0],[100,0],[200,0],[300,0]],width:7},side={line:[[100,0],[100,100]],width:7}
  const nodes=network([main,side]),fit=()=>true
  const legs=[{from:[0,0],to:[100,0]},{from:[100,0],to:[200,0]}]
  assert.deepEqual(turnPoint(nodes,legs,fit).at(-1).to,[100,0])
  // A narrow street that really ends there: the car drives to its end.
  const close={line:[[0,0],[100,0],[200,0],[300,0]],width:5.5},nodes2=network([close,side])
  assert.deepEqual(turnPoint(nodes2,legs,fit).at(-1).to,[300,0])
})
test('B1418: buses keep to the bus lane where their route runs along one',()=>{
  const road={oneway:1,lanes:3,more:[0,'','',0,0,1]},roads=new Map([['0,0',[[road,-100,0,100,0]]],['1,0',[[road,-100,0,100,0]]]])
  const runs=busRuns([[-100,0],[100,0]],roads)
  assert.equal(runs.length,1);assert.equal(runs[0][2],3.2)
  assert.deepEqual(busRuns([[100,0],[-100,0]],roads),[]) // against the one-way: no bus lane
  const r={lanes:[[50,150,3.2]]}
  assert.equal(laneSide(r,10,1.75),1.75);assert.equal(laneSide(r,100,1.75),3.2)
  assert.ok(laneSide(r,40,1.75)>1.75&&laneSide(r,40,1.75)<3.2)
})
test('B1418: turn arrows and the asphalt that hides kerb lines in a junction',()=>{
  assert.equal(arrowShape('T').length,2);assert.equal(arrowShape('TR').length,5);assert.equal(arrowShape('').length,0)
  for(const poly of arrowShape('Ll'))for(const [,s] of poly)assert.ok(s<=.5,'a left arrow reaches left')
  const a={line:[[0,0],[100,0]],width:7},b={line:[[50,-50],[50,50]],width:7},on=asphalt([a,b])
  assert.equal(on(50,3.26,a),b) // a's kerb line across b's mouth
  assert.equal(on(20,3.26,a),null)
  assert.equal(on(50,3.26,{...a,bridge:true}),null) // a bridge passes over
})
