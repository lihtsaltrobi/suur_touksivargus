import test from 'node:test'
import assert from 'node:assert/strict'
import {tileReady,cityReady,progress,start,step,advance,spent,longest,stuck,shown,caption,jumped,limit,hold,relaxed,soft,core,again} from '../public/loading-rules.js'

const LAYERS=['tile','terrain','cover','photo','streets','houses']
const tile=(arrived=LAYERS,built=1,dirty=false)=>({layers:LAYERS,arrived:new Set(arrived),built,dirty})
const nine=(...first)=>[...first,...Array(9-first.length).fill(0).map(()=>tile())]

test('a tile is ready once every layer is in and it is built from them with no rebuild waiting',()=>{
  assert.equal(tileReady(tile()),true)
  assert.equal(tileReady(tile(LAYERS.slice(0,5))),false,'houses still on the way')
  assert.equal(tileReady(tile(LAYERS,0)),false,'not built yet')
  assert.equal(tileReady(tile(LAYERS,1,true)),false,'late data waits for a rebuild')
  assert.equal(tileReady({built:1,dirty:false}),true,'no layer list: built is enough')
  assert.equal(tileReady(undefined),false)
})
test('the city is ready only with all nine tiles round the view ready',()=>{
  assert.equal(cityReady(nine()),true)
  assert.equal(cityReady(nine().slice(1)),false,'a tile still missing')
  assert.equal(cityReady(nine(tile(LAYERS,0))),false)
  assert.equal(cityReady(new Map(nine().map((t,i)=>[i,t])).values()),true,'takes the tiles map values')
})
test('progress counts layers and the build per tile and names what is still awaited',()=>{
  assert.deepEqual(progress(nine()),{share:1,done:9,total:9,waiting:[]})
  const p=progress(nine(tile(['tile','terrain'],0),tile(LAYERS,0,true)))
  assert.equal(p.done,7)
  assert.ok(Math.abs(p.share-(7+2/7+6/7)/9)<1e-9)
  assert.deepEqual(p.waiting,['cover','photo','streets','houses','build'])
  assert.deepEqual(progress([]),{share:0,done:0,total:9,waiting:[]},'no tiles yet: nothing done')
  assert.equal(caption(p),'7/9 ruutu valmis · ootan: maakate, aerofotod, teed, majad, mudelid')
  assert.equal(caption(progress(nine())),'9/9 ruutu valmis')
})
test('the screen lifts after a short spell of readiness, or at the time limit',()=>{
  const s=start(1000)
  assert.equal(step(s,false,1100),true)
  assert.equal(step(s,true,1200),true,'just ready: wait a moment')
  assert.equal(step(s,false,1300),true,'a rebuild started over')
  assert.equal(step(s,true,1400),true)
  assert.equal(step(s,true,1400+hold),false)
  const slow=start(0)
  assert.equal(step(slow,false,limit-1),true)
  assert.equal(step(slow,false,limit),false,'a slow network never keeps the player out')
  assert.equal(limit,20000)
})
test('the bar never runs backwards and a jump is a long move in one frame',()=>{
  const s=start(0)
  assert.equal(shown(s,.5),.5);assert.equal(shown(s,.4),.5);assert.equal(shown(s,1.2),1)
  assert.equal(jumped({x:0,z:0},{x:3,z:4}),false)
  assert.equal(jumped({x:0,z:0},{x:-2400,z:1500}),true)
  assert.equal(jumped(null,{x:900,z:0}),false,'nothing to compare with on the first frame')
})
test('B1523: after a short wait only the map tile and the ground hold the screen, not slow outside services',()=>{
  const hung=tile(['tile','terrain','cover','photo','houses'])
  assert.equal(tileReady(hung),false,'Overpass streets still awaited at first')
  assert.equal(tileReady(hung,true),true,'past soft the hanging streets no longer hold it')
  assert.equal(cityReady(nine(hung),true),true)
  assert.equal(tileReady(tile(['terrain','cover','photo','streets','houses']),true),false,'the map tile is always awaited')
  assert.equal(tileReady(tile(['tile','cover','photo','streets','houses']),true),false,'and the ground')
  assert.equal(tileReady(tile(['tile','terrain'],0),true),false,'and the build')
  assert.deepEqual(core,['tile','terrain','oldtown'])
  const s=start(1000)
  assert.equal(relaxed(s,1000+soft-1),false);assert.equal(relaxed(s,1000+soft),true)
  assert.ok(soft<limit)
})

test('past the limit the screen stays only while more keeps coming, and never for ever',()=>{
  const s=start(0)
  for(let t=0;t<limit+3000;t+=1000){advance(s,t,t);assert.equal(step(s,false,t),true)}
  const last=limit+2000
  assert.equal(step(s,false,last+stuck-1),true)
  advance(s,last,last+stuck);assert.equal(step(s,false,last+stuck),false,'nothing new for a while')
  for(let t=0;t<longest;t+=1000){advance(s,-t,t);assert.equal(spent(s,t),false)}
  advance(s,1,longest);assert.equal(step(s,false,longest),false)
})
test('B2423: the screen stays while the player would stand on bare ground, but never past the longest',()=>{
  const s=start(0);s.bare=true
  assert.equal(step(s,false,limit+stuck+1),true)
  s.bare=false;assert.equal(step(s,false,limit+stuck+1),false)
  s.bare=true;assert.equal(step(s,false,longest),false)
})
test('B2423: taken elsewhere while the screen is up, the new place has the whole time again',()=>{
  const s=start(0);shown(s,.8);step(s,true,100);again(s,limit-1)
  assert.equal(step(s,false,limit+stuck+1),true);assert.equal(shown(s,.1),.1)
  assert.equal(step(s,false,2*limit),false)
})
