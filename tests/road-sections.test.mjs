// B2448: a road is as wide, of the same stuff and lined the same along all of it, whichever tile asks (server/road-sections.mjs,
// tools/pack-road-sections.mjs), and changes only where the real one does, over some tens of metres.
import test from 'node:test'
import assert from 'node:assert/strict'
process.env.OFFLINE='1'
const {pack,load,apply,sumOf,sections}=await import('../server/road-sections.mjs')
const {archiveWays,mapWays}=await import('../server/geo.mjs')
const {laneMarks,lanesOf}=await import('../public/traffic.js')
const {flares,flareAt,LONG}=await import('../public/street-edge-rules.js')
const {LINED}=await import('../public/road-section-rules.js')

const way=(line,width,more={})=>({line,width,...more})
test('B2448: what is packed comes out again, and not for other ways',()=>{
  const ways=[way([[0,0],[100,0]],7),way([[0,5],[0,90]],2),way([[100,0],[200,0]],7,{surface:'gravel'})],ask=load(pack([[-5,700,sumOf(ways),[[1,9.5,0,2,3],null,[4,5,5,0,0]]]]))
  const got=ask(-5,700,ways);assert.equal(got[1],null);assert.deepEqual(got[0],{sec:1,width:9.5,surface:'asphalt',left:2,right:3});assert.equal(got[2].surface,'gravel')
  assert.equal(ask(-5,701,ways),null);assert.equal(ask(-5,700,ways.slice(1)),null,'another archive')
  apply(ways,got);assert.deepEqual(ways.map(w=>w.width),[9.5,2,5]);assert.deepEqual(ways[0].sides,[2,3]);assert.equal(ways[2].sides,undefined);assert.equal(ways[1].sec,undefined)
  apply(ways,[{sec:4,width:5,surface:'asphalt',left:0,right:0}]);assert.equal('surface' in ways[0],false)
})
test('B2448: a wide highway has wide shoulders and a lane each way, a narrow road no middle line',()=>{
  const [w]=apply([way([[0,0],[1,0]],7)],[{sec:1,width:12.5,surface:'asphalt',left:0,right:0}]);assert.equal(lanesOf(w),1);assert.deepEqual(laneMarks(w),[0])
  assert.deepEqual(laneMarks(way([[0,0],[1,0]],LINED-.5,{sec:3})),[]);assert.deepEqual(laneMarks(way([[0,0],[1,0]],LINED-.5)),[0],'a street in town as it was')
})
test('B2448: outside the towns the asphalt widens over 30 to 60 m, gravel too',()=>{
  for(const surface of [undefined,'gravel']){
    const a=way([[0,0],[200,0]],7,{sec:2,surface}),b=way([[200,0],[400,0]],8,{sec:2,surface});flares([a,b])
    assert.equal(a.flare.length,1);assert.ok(a.flare[0].len>=LONG.min&&a.flare[0].len<=LONG.max);assert.equal(flareAt(a,200,1),.5);assert.equal(flareAt(a,100,1),0)
  }
})
// Roads through several tiles of two archives: main, secondary, side and gravel roads.
const roads=[[237,76],[-172,176],[86,130],[550,478],[-441,407],[183,393]]
test('B2448: two tiles say the same of the road they share',async()=>{
  const seen=new Map();let shared=0
  for(const [i,j] of roads)for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)for(const w of await mapWays(i+u,j+v)){
    if(w.width<5||w.line.length<2)continue
    const id=[w.line[0],w.line.at(-1)].map(String).sort().join(';')+w.line.length,say=[w.width,w.surface,w.sec,lanesOf(w)].join()
    if(seen.has(id)){shared++;assert.equal(say,seen.get(id),w.name+' '+w.line[0])}else seen.set(id,say)
  }
  assert.ok(shared>20,shared)
})
test('B2448: the numbers are for the archives as they are',async()=>{for(const [i,j] of roads){const raw=await archiveWays(i,j);assert.ok(sections(i,j,raw)?.some(Boolean),i+','+j)}})
// Where a highway drew in from 12 m to 7 and out again at every interchange, and where its width came and went by class.
test('B2448: a highway keeps its width past ramps, drives and settlements',async()=>{
  for(const [x,z,name,width] of [[40062,-1826,'Tallinn — Narva',12],[31500,-1200,'Tallinn — Narva',12],[-49302,52186,'Ääsmäe — Haapsalu — Rohuküla',11],[124140,73349,'Jõhvi — Tartu — Valga',9],[51415,146203,'Imavere — Viljandi — Karksi-Nuia',9]]){
    const wide=new Set(),[i,j]=[x,z].map(v=>Math.round(v/300))
    for(let u=-2;u<=2;u++)for(let v=-2;v<=2;v++)for(const w of await mapWays(i+u,j+v))if(w.name===name&&w.sec<4)wide.add(w.width)
    assert.deepEqual([...wide],[width],name+' at '+x+','+z)
  }
})
test('B2448: a town\'s street stays what it was',async()=>{
  const list=[];for(let i=-3;i<=5;i++)for(let j=-3;j<=3;j++)list.push(...await mapWays(i,j));assert.ok(list.length>500);assert.ok(list.filter(w=>w.sec).length<3)
})
