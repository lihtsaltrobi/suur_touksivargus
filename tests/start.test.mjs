import test from 'node:test'
import assert from 'node:assert/strict'
import {places,area,reach,world,readChoice,readLast,startSpot,tilesAround,ground,snap,crowds} from '../public/start-rules.js'
import {freeLanding} from '../public/resume-spot.js'
import {arrive,checkLanding} from '../public/resume.js'
import {data,bundled} from '../server/geo.mjs'
import {onLand,pick} from '../public/start-live-rules.js'
import {shapes} from '../public/flight-rules.js'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'

const square=(x,z,r)=>[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r],[x-r,z-r]]

test('B1482: no choice, a broken one or a missing last spot starts at the office',()=>{
  for(const c of [null,'',undefined,'{',JSON.stringify({id:'nowhere'}),JSON.stringify({id:'map',x:300000,z:0}),JSON.stringify({id:'map',x:'1',z:2})])
    assert.equal(startSpot(c,null),null,String(c))
  assert.deepEqual(readChoice('{'),{id:''})
  assert.equal(startSpot(JSON.stringify({id:'last'}),null),null)
  assert.equal(startSpot({id:'last'},'{"x":NaN}'),null)
})
test('B1482: a named place, the last spot and a map point give their own spot',()=>{
  assert.deepEqual(places.slice(0,3).map(q=>q.name),['Vanalinn','Balti jaam','Ülemiste'])
  // B1509: and towns all over Estonia, Varbola and Põlva among them, each with a line about it.
  for(const id of ['tartu','parnu','narva','rapla','varbola','polva','voru','haapsalu','kuressaare','jogeva','paldiski','valga'])assert.ok(places.some(q=>q.id===id),id)
  assert.equal(new Set(places.map(q=>q.id)).size,places.length)
  for(const q of places)assert.ok(q.text&&q.text.length<60&&q.town,q.id)
  for(const q of places)assert.deepEqual(startSpot(JSON.stringify({id:q.id}),null),{x:q.x,z:q.z,a:q.a})
  // The last spot may be in another rail city (Tartu); its heading is folded into -π…π.
  assert.deepEqual(startSpot({id:'last'},JSON.stringify({x:116282,z:116090.24,a:7})),{x:116282,z:116090.2,a:Math.atan2(Math.sin(7),Math.cos(7))})
  assert.equal(readLast({x:9e5,z:0}),null)
  // B1509: a map point anywhere the server has tiles for (start-live-rules.js pick keeps it on Estonia's land).
  assert.deepEqual(startSpot(JSON.stringify({id:'map',x:120.04,z:-50,a:0}),null),{x:120,z:-50,a:0})
  assert.deepEqual(startSpot({id:'map',x:138640.94,z:150476.8},null),{x:138640.9,z:150476.8,a:0})
  assert.equal(startSpot({id:'map',x:world.x1+1,z:0},null),null)
  // A live entry keeps its key, name and spot; a bad key or a point off the world is the office.
  assert.deepEqual(readChoice({id:'live',key:'ferry:vk0',name:'Virtsu sadam · praam 14:30<b>',x:-70258.94,z:96313.8,a:.68}),
    {id:'live',key:'ferry:vk0',name:'Virtsu sadam · praam 14:30b',x:-70258.9,z:96313.8,a:.68})
  assert.deepEqual(startSpot({id:'live',key:'gang',x:1,z:2,a:0},null),{x:1,z:2,a:0})
  for(const c of [{id:'live',key:'Bad Key',x:1,z:2},{id:'live',key:'gang',x:1e6,z:2},{id:'live',x:1,z:2}])assert.equal(startSpot(c,null),null,JSON.stringify(c))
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
test('B1482, B1509: the named places stand on free ground in the bundled tiles, on Estonia\'s land',async()=>{
  const border=shapes(JSON.parse(gunzipSync(readFileSync(new URL('../server/country.json.gz',import.meta.url)))).land)
  for(const q of places){
    const tiles=[]
    for(const [i,j] of tilesAround(q.x,q.z,30)){const t=await data('tile',i,j);if(t)tiles.push({...t,i,j})}
    const g=ground(tiles)
    assert.ok(bundled(Math.round(q.x/300),Math.round(q.z/300)),q.name+': a bundled tile')
    assert.ok(tiles.some(t=>t.blocks?.length)&&g.free(q.x,q.z),q.name)
    assert.ok(onLand(border,q.x,q.z)&&pick(border,q.x,q.z).ok&&Number.isFinite(q.a),q.name)
    assert.equal(Math.hypot(q.x-area.x,q.z-area.z)<area.r,q.town==='Tallinn',q.name)
  }
})
test('B1509: the server counts players round the nearest place only, in the city and moved off 0,0',()=>{
  const at=id=>places.find(q=>q.id===id)
  const players=[{room:'city',...at('polva')},{room:'city',x:at('polva').x+900,z:at('polva').z},{room:'city',x:at('tartu').x,z:at('tartu').z+20},
    {room:'place-1',...at('tartu')},{room:'city',x:0,z:0},{room:'city',x:at('tartu').x+5000,z:at('tartu').z},{room:'city',x:NaN,z:1}]
  assert.deepEqual(crowds(players),{polva:2,tartu:1})
  assert.deepEqual(crowds([]),{})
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
test('B1817: the start search finds a place by the start of each word, its name before its line',async()=>{
  const {findPlaces}=await import('../public/start-rules.js')
  assert.deepEqual(findPlaces('tartu raekoda').map(q=>q.id),['tartu'])
  assert.equal(findPlaces('KADRIORU')[0].id,'kadriorg')
  assert.equal(findPlaces('Pärnu rand')[0].id,'parnu-rand')
  assert.equal(findPlaces('lossi plats')[0]?.id,'toompea') // only its line says so
  assert.deepEqual(findPlaces(''),[]);assert.deepEqual(findPlaces('qqqq'),[])
  assert.ok(findPlaces('a',undefined,3).length<=3)
})
