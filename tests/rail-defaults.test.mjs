import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {candidates,deckLines,defaultTiles,gridHeight,lift} from '../server/rail-defaults.mjs'
import {underRails} from '../server/road-defaults.mjs'
import {railDefaults} from '../server/geo.mjs'
import {prepare,bridges} from '../public/grades.js'
import {terrain,railHeight,datum} from '../public/streets.js'

const shipped=JSON.parse(gunzipSync(readFileSync(new URL('../server/rails.json.gz',import.meta.url))))

test('the shipped rails keep OSM bridge, layer and tunnel tags and the roads under a bridge',()=>{
  const tagged=shipped.filter(w=>!Array.isArray(w))
  assert.ok(shipped.length>2500&&tagged.length<200,'plain lines stay plain')
  const endla=tagged.filter(w=>w.bridge==='yes'&&w.under?.some(u=>u[2]==='Endla'))
  assert.ok(endla.length>=3,'the Endla bridge ways')
  for(const w of endla)assert.equal(w.layer,1)
  assert.ok(tagged.some(w=>w.tunnel==='yes'))
  assert.ok(tagged.every(w=>!w.under||w.bridge),'only a bridge lists roads under it')
})

// Game metres stand in for lon/lat here: a railway along x = 0 from z −300 to 300, a bridge over z −10…10
// and a road crossing it at z = 0.
const id=p=>p
const rails=[
  [[0,-300],[0,-100],[0,-10]],
  {line:[[0,-10],[0,10]],bridge:'yes',layer:1,under:[[0,0,'Testi']]},
  [[0,10],[0,100],[0,300]],
  [[0,10],[80,60]] // a siding branching off sharply
]

test('a default follows the rails 90 m on past each end of the bridge, measured crossings win',()=>{
  const [c]=candidates(rails,[],id)
  assert.deepEqual(c.bridge,[[0,-10],[0,10]])
  assert.deepEqual(c.line,[[0,-100],[0,-10],[0,10],[0,100]])
  assert.equal(c.before,90);assert.equal(c.after,90)
  assert.deepEqual(c.under,[[0,0,'Testi']])
  const measured=[{kind:'rail',width:20,line:[[0,-50,12],[0,50,12]]}]
  assert.equal(candidates(rails,measured,id).length,0)
})

test('the deck stands 6.5 m over the road, or at the ground of a higher abutment',async()=>{
  const [c]=candidates(rails,[],id)
  const [flat]=await deckLines([c],()=>8)
  assert.equal(flat.line[0][2],8+lift)
  assert.ok(flat.open&&flat.default)
  assert.deepEqual(flat.blend,[80,80])
  const [valley]=await deckLines([c],(x,z)=>Math.abs(z)>=10?20:8)
  assert.equal(valley.line[0][2],20)
})

test('the ground under a default deck stays put, the approach rises to the deck and the deck is drawn',async()=>{
  const [c]=candidates(rails.map(w=>Array.isArray(w)?w.map(([x,z])=>[x+600,z]):{...w,line:w.line.map(([x,z])=>[x+600,z]),under:[[600,0,'Testi']]}),[],id)
  const [g]=await deckLines([c],()=>8)
  const t={x:600,z:0,grid:Array(289).fill(8),grades:prepare([g],datum)},y=h=>h-datum,near=(a,b)=>Math.abs(a-b)<1e-6
  assert.ok(near(terrain(t,600,0),y(8)),'the road under the deck keeps its ground '+terrain(t,600,0))
  assert.ok(near(terrain(t,606.25,0),y(8)),'beside the deck too')
  assert.ok(near(railHeight(t,600,0),y(14.5)),'the track on the deck')
  assert.ok(near(terrain(t,600,-15.625),y(14.5)),'the embankment at the abutment')
  assert.ok(near(railHeight(t,600,-60),y(8+6.5*40/80)),'half way up the approach')
  assert.ok(near(railHeight(t,600,-100),y(8)),'the ground at the end')
  const [b]=bridges(t.grades)
  assert.ok(near(b.y,y(14.5)));assert.equal(b.width,8)
})

test('a tile gets the defaults within reach once their ground is known, none while it is not',async()=>{
  const list=candidates(rails,[],id)
  let known=false
  const at=defaultTiles(list,async()=>known?Array(289).fill(8):null)
  assert.deepEqual(await at(0,0),[])
  known=true
  assert.equal((await at(0,0))[0].line[0][2],14.5)
  assert.deepEqual(await at(0,1),[],'the approach ends 50 m short of the next tile')
  assert.deepEqual(await at(3,0),[])
  assert.equal(gridHeight(Array(289).fill(3),0,0,40,-20),3)
})

test('the shipped defaults skip every measured rail bridge and lift the rest',()=>{
  const near=(x,z)=>railDefaults.some(c=>c.under.some(([u,v])=>Math.hypot(u-x,v-z)<80))
  for(const [x,z] of [[-505,1145],[-612,482],[-405,3998],[-7153,10831],[7,2977],[2995,1653]])assert.ok(!near(x,z),'measured '+x+','+z)
  assert.ok(near(10815,-1042),'Peterburi tee at Maardu')
  assert.ok(railDefaults.length>=30)
})

// The railway of `rails` on a bank at 14 m, the road at 8 m, and between the bridge's ends the bank the elevation model fills the gap with.
test('B2060: where the model has the bank the deck lies on it, the filled gap is cut to the road and nothing is raised',async()=>{
  const [c]=candidates(rails,[],id),bank=x=>8+6*Math.max(0,Math.min(1,(16-Math.abs(x))/10)),ground=async x=>bank(x)
  const ways=[{line:[[-120,0],[120,0]],width:7}],roads=c=>underRails(c.bridge,ways,ground)
  const [before]=await deckLines([c],ground);assert.equal(before.line[0][2],20.5,'over the filled gap: 6.5 m over the bank')
  const lines=await deckLines([c],ground,roads),[rail]=lines,cut=lines.find(g=>g.kind==='road')
  assert.equal(rail.line[0][2],14);assert.ok(cut&&cut.line.every(p=>p[2]===8),'the road at its own height right through')
  assert.equal(lines.length,2)
  // A bank too low to drive under it is still raised, by as little as that takes; without a bank the deck stands as before.
  const low=async x=>8+(bank(x)-8)*.6,flat=async()=>8
  assert.equal((await deckLines([c],low,c=>underRails(c.bridge,ways,low)))[0].line[0][2],13)
  const plain=await deckLines([c],flat,c=>underRails(c.bridge,ways,flat));assert.equal(plain.length,1);assert.equal(plain[0].line[0][2],14.5)
})
