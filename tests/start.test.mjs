import test from 'node:test'
import assert from 'node:assert/strict'
import {places,area,reach,readChoice,readLast,startSpot,tilesAround,ground,snap} from '../public/start-rules.js'
import {freeLanding} from '../public/resume-spot.js'
import {arrive,checkLanding} from '../public/resume.js'
import {data} from '../server/geo.mjs'

const square=(x,z,r)=>[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r],[x-r,z-r]]

test('B1482: no choice, a broken one or a missing last spot starts at the office',()=>{
  for(const c of [null,'',undefined,'{',JSON.stringify({id:'nowhere'}),JSON.stringify({id:'map',x:20000,z:0}),JSON.stringify({id:'map',x:'1',z:2})])
    assert.equal(startSpot(c,null),null,String(c))
  assert.deepEqual(readChoice('{'),{id:''})
  assert.equal(startSpot(JSON.stringify({id:'last'}),null),null)
  assert.equal(startSpot({id:'last'},'{"x":NaN}'),null)
})
test('B1482: a named place, the last spot and a map point give their own spot',()=>{
  assert.deepEqual(places.map(q=>q.name),['Vanalinn','Balti jaam','Ülemiste'])
  for(const q of places)assert.deepEqual(startSpot(JSON.stringify({id:q.id}),null),{x:q.x,z:q.z,a:q.a})
  // The last spot may be in another rail city (Tartu); its heading is folded into -π…π.
  assert.deepEqual(startSpot({id:'last'},JSON.stringify({x:116282,z:116090.24,a:7})),{x:116282,z:116090.2,a:Math.atan2(Math.sin(7),Math.cos(7))})
  assert.equal(readLast({x:9e5,z:0}),null)
  // A map point only inside Tallinn.
  assert.deepEqual(startSpot(JSON.stringify({id:'map',x:120.04,z:-50,a:0}),null),{x:120,z:-50,a:0})
  assert.equal(startSpot({id:'map',x:area.r,z:0},null),null)
})
test('B1482: the tiles a search reads, at most four 300 m tiles',()=>{
  assert.deepEqual(tilesAround(100,100),[[0,0],[0,1],[1,0],[1,1]])
  assert.ok(tilesAround(-1000,700).length<=4&&reach<150.1)
  assert.equal(tilesAround(100,100,10).length,1)
})
test('B1482: a picked point moves off houses, the carriageway, the sea and ponds to the nearest free ground',()=>{
  const house={line:square(0,0,10),h:12}
  const yard={line:square(100,0,20),holes:[square(100,0,8)],h:9}
  const road={line:[[-60,40],[60,40]],width:8}
  const path={line:[[-60,60],[60,60]],width:2}
  const tile={i:0,j:0,blocks:[house,yard],ways:[road,path],sea:[[-150,150,-150,-60]],ponds:[[[200,-20,240,-20,240,20,200,20]]]}
  const g=ground([tile])
  assert.ok(g.walled(0,0)&&g.walled(10.5,0)&&!g.walled(12,0))
  assert.ok(!g.walled(100,0),'a courtyard is open ground')
  assert.ok(g.onRoad(0,40)&&g.onRoad(0,44.2)&&!g.onRoad(0,45)&&!g.onRoad(0,60),'a footpath is fine')
  assert.ok(g.wet(0,-100)&&g.wet(220,0)&&!g.wet(0,0))
  assert.deepEqual(snap(30,0,[tile]),{x:30,z:0,moved:0})
  const out=snap(0,0,[tile])
  assert.ok(g.free(out.x,out.z)&&Math.hypot(out.x,out.z)>=11&&out.moved<13,JSON.stringify(out))
  const kerb=snap(0,41,[tile])
  assert.ok(g.free(kerb.x,kerb.z)&&Math.abs(kerb.z-40)>=4.6&&kerb.moved<5,JSON.stringify(kerb))
  const shore=snap(30,-70,[tile])
  assert.ok(g.free(shore.x,shore.z)&&shore.z>=-60&&shore.moved<11,JSON.stringify(shore))
  const bank=snap(220,0,[tile])
  assert.ok(g.free(bank.x,bank.z)&&bank.moved<=21,JSON.stringify(bank))
  // Open sea further than the reach: no spot, the choice stays as it was.
  const bay=tilesAround(0,-300).map(([i,j])=>({i,j,sea:[[-150,150,j*300-150,j*300+150]]}))
  assert.equal(snap(0,-300,bay),null)
  assert.ok(snap(0,-300,bay.filter(t=>t.j<0||t.i<0)))
})
test('B1482: the named places stand on free ground in the bundled tiles, inside Tallinn',async()=>{
  for(const q of places){
    const tiles=[]
    for(const [i,j] of tilesAround(q.x,q.z,30)){const t=await data('tile',i,j);if(t)tiles.push({...t,i,j})}
    const g=ground(tiles)
    assert.ok(tiles.some(t=>t.blocks?.length)&&g.free(q.x,q.z),q.name)
    assert.ok(Math.hypot(q.x-area.x,q.z-area.z)<area.r&&Number.isFinite(q.a),q.name)
  }
})
test('B1482: a chosen start lands like a resume and also leaves the water',()=>{
  const lake={built:true,solids:[]}
  const town={tiles:new Map([['0,0',lake]]),current:()=>lake,water:(x,z)=>z<5,height:()=>2}
  const p={room:'city',x:0,z:0,y:9,a:0}
  arrive({x:0,z:0,a:1},p)
  assert.deepEqual([p.x,p.z,p.a,p.y],[0,0,1,.1])
  // Without dry a swimmer who reloads stays in the water as before.
  assert.equal(freeLanding(p,town,[],[],()=>[]),undefined)
  const spot=checkLanding(town,p,dry=>freeLanding(p,town,[],[],()=>[],dry))
  assert.ok(spot&&spot.z>=5&&spot.y===2.09&&Math.hypot(spot.x,spot.z)<6,JSON.stringify(spot))
})
