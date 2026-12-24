// B1979: one broken part of a tile is left out and told, the rest is built (tile-guard.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {T} from '../public/art.js'
import {part,steps,saved,faults,onFault} from '../public/tile-guard.js'
import {tileReady,cityReady,progress} from '../public/loading-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const tile=()=>({x:600,z:-300,g:new T.Group(),dynamic:new T.Group(),solids:[1],walkers:[]})
const quiet=t=>{t.mock.method(console,'error',()=>{});t.after(()=>{faults.length=0})}
const thing=()=>new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial())

test('what a broken part put on the tile is taken off, what stood before stays',t=>{
  quiet(t);const a=tile(),kept=thing();a.g.add(kept)
  assert.equal(part(a,'silt',()=>{a.g.add(thing());a.dynamic.add(thing());a.solids.push(2,3);a.walkers.push({});throw Error('katki')}),undefined)
  assert.deepEqual(a.g.children,[kept]);assert.equal(a.dynamic.children.length,0);assert.deepEqual(a.solids,[1]);assert.deepEqual(a.walkers,[])
  assert.equal(part(a,'post',()=>{a.solids.push(2);return 7}),7);assert.deepEqual(a.solids,[1,2])
})
test('a job in steps goes on after the part that threw, and gives its result when none did',t=>{
  quiet(t);const a=tile()
  function* bad(){a.solids.push(2);yield 'wait';a.solids.push(3);throw Error('katki')}
  function* good(){yield;a.solids.push(4);return 5}
  function* build(){yield* steps(a,'halb',bad());return yield* steps(a,'hea',good())}
  assert.equal([...(function*(){const r=yield* build();assert.equal(r,5)})()].length,2)
  assert.deepEqual(a.solids,[1,4])
  for(const _ of steps(a,'pooleli',bad(),{keep:true}));
  assert.deepEqual(a.solids,[1,4,2,3])
  // Waited for in vain: city.js throws into it.
  const job=steps(a,'mudel',function*(){for(;;)yield 'wait'}());job.next();assert.equal(job.throw(Error('ootas')).done,true)
  assert.equal(faults.at(-1).message,'ootas')
})
test('a fault is loud: on the console, in the list with its place, and to whoever listens; the same one is one row',t=>{
  quiet(t);const a=tile(),told=[];onFault(f=>told.push(f.part));onFault(()=>{throw Error('kuulaja')})
  for(let i=0;i<3;i++)part(a,'müüja',()=>null.x,{x:613,z:-290})
  assert.equal(faults.length,1);assert.equal(faults[0].count,3);assert.deepEqual(faults[0].tile,[600,-300]);assert.deepEqual([faults[0].x,faults[0].z],[613,-290])
  assert.match(faults[0].stack,/tile-guard\.test/);assert.deepEqual(told,['müüja'])
  assert.match(console.error.mock.calls[0].arguments[0],/^tile part "müüja" left out at 613,-290:/)
  const back=saved(a);a.solids.push(9);back();assert.deepEqual(a.solids,[1])
})
test('nobody waits at the loading screen for a tile whose whole build failed',()=>{
  const ok={built:1},broken={failed:{},dirty:false},again={failed:{},dirty:true}
  assert.equal(tileReady(broken),true);assert.equal(tileReady(again),false);assert.equal(tileReady({}),false)
  assert.equal(cityReady([...Array(8).fill(ok),broken]),true)
  assert.deepEqual(progress([...Array(8).fill(ok),broken]).waiting,[])
})
test('city.js builds its optional parts under the guard and says so when a whole tile fails',()=>{
  const city=read('city.js'),roads=read('road-art.js')
  for(const f of ['market','landmarks','balta','carParks','storefronts','houseSigns','hills','roadDecks'])assert.match(city,new RegExp("steps\\(t,'[^']+',"+f+'\\('),f)
  assert.match(city,/t\.failed=fault\(t,/)
  // Each house, walker and car is a part of its own.
  assert.match(city,/steps\(t,'maja',footprint\(/);assert.match(roads,/catch\(e\)\{back\(\);if\(index===first\)index\+\+;fault\(/)
  for(const [f,list] of [[city,['market','landmarks','hermann','monument']],[roads,['roadLamps','litter','posters','roadSignArt']]])for(const name of list)assert.doesNotMatch(f,new RegExp('^ +(yield\\* )?'+name+'\\(t','m'),name)
})
