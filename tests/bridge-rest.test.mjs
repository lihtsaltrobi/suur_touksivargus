// B1927: the streets that go on from a deck, the banks under the bridges by the water, and a tile without its ground.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {T} from '../public/art.js'
import {roadDefaults} from '../server/road-defaults.mjs'
import {twisted} from '../server/road-smooth.mjs'
import {arch,bridgeLevels} from '../server/bridge-levels.mjs'
import {gradeTiles} from '../server/geo.mjs'
import {streetDown,streetRamps,streetLine} from '../server/street-ramps.mjs'
import {descend,rampLine} from '../server/foot-ramps.mjs'
import {prepare,carrier,abutment,followStreets,madeFor,level} from '../public/grades.js'
import {besides,edges,splitLevels} from '../public/road-joins.js'
import {datum,deck,road,terrain} from '../public/streets.js'
import {deckPlan,drawnDecks,ribbonOf} from '../public/deck-ribbon.js'
import {roadDecks} from '../public/road-deck.js'
import {waterBridges} from '../public/water-bridges.js'
import {finish} from '../public/build-steps.js'

const close=(a,b,e=.02,m='')=>assert.ok(Math.abs(a-b)<e,`${m} ${a} is not ${b}`)
const street=(line,more={})=>({line,width:7,...more})

test('a tile whose ground did not come is built without its decks, not failed',()=>{
  const ways=[street([[500,0],[700,0]],{bridge:true}),{line:[[600,-50],[600,50]],width:2,bridge:true}]
  const t={x:600,z:0,grid:null,ways,g:new T.Group(),solids:[],rails:[],grades:prepare([{kind:'deck',width:10,blend:[0,0],line:[[500,0,20],[700,0,20]]}],datum)}
  assert.equal(ribbonOf(t,t.grades[0]),undefined,'no ribbon without the ground')
  assert.deepEqual(drawnDecks(t),[])
  assert.deepEqual(finish(deckPlan(t,t.grades[0])).pieces,[])
  assert.doesNotThrow(()=>{finish(roadDecks(t));waterBridges(t)})
  // Its ground comes with the next build.
  t.grid=Array(289).fill(10)
  assert.equal(drawnDecks(t).length,1)
  assert.ok(finish(deckPlan(t,t.grades[0])).pieces.length>10)
})

// A measured deck x 540-600 at 13 m over ground at 10 m; the street forks at its end, and a side street leaves it at 570.
const grid=Array(289).fill(10)
const on=street([[540,0],[570,0],[600,0]]),a=street([[600,0],[660,-20],[740,-20]]),b=street([[600,0],[660,20],[740,20]]),side=street([[570,0],[570,90]]),beside=street([[600,9],[740,29]])
const ways=[on,a,b,side,beside],lines=[{kind:'deck',name:'deck',width:9,blend:[0,0],line:[[540,0,13],[600,0,13]]}]
test('the streets that go on from a measured deck come down from its height, without a step',async()=>{
  const levels=bridgeLevels({ways:(i,j)=>i===2&&j===0?ways:[],grid:()=>grid,grades:()=>lines,water:()=>[],surface:async()=>()=>null})
  const ramps=await levels.ramps(2,0)
  assert.equal(ramps.filter(g=>g.ramp).length,3)
  const t={x:600,z:0,grid,ways,ponds:[],grades:prepare([...lines,...ramps],datum)},h=(w,x,z)=>(deck(t,x,z,w)??road(t,x,z)??terrain(t,x,z))+datum
  for(const w of [a,b,side]){
    close(h(w,...w.line[0]),13,.03,'at the deck')
    let last=null
    for(let k=1;k<w.line.length;k++)for(let f=0;f<=1;f+=.01){
      const [p,q]=[w.line[k-1],w.line[k]],y=h(w,p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f)
      if(last!=null)assert.ok(Math.abs(y-last)<.2,'a step of '+(y-last))
      last=y
    }
    close(last,10,.03,'on the ground')
  }
  // The street beside a branch keeps to the ground.
  for(let f=0;f<=1;f+=.05)close(h(beside,600+140*f,9+20*f),10,.01,'beside')
})
test('a street ramp takes the gentlest slope that lands, and none where a bridge goes on',async()=>{
  const way=street([[0,0],[40,0]]),map={ways:async p=>[way].filter(w=>w.line.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<.1)),base:async()=>10,own:async()=>null,over:async()=>null}
  assert.equal(await streetDown([0,0],14,1/16,map),null,'its end in the air')
  const [r]=await streetRamps([0,0],14,map)
  assert.ok(r&&r.landed);close(r.line.at(-1)[2],10)
  assert.deepEqual(await streetRamps([0,0],14,{...map,ways:async()=>[{...way,bridge:true}]}),[])
  const g=prepare([streetLine(r,'r')],0)[0]
  assert.ok(madeFor(g,way)&&!madeFor(g,street([[0,6],[40,6]])))
  // Pushed apart from its neighbour, the ramp goes with it.
  const moved={...way,mapped:way.line,line:[[0,0],[12,3],[40,3]]}
  followStreets([g],[moved]);assert.ok(g.line.some(p=>Math.abs(p[1]-3)<.01));assert.ok(madeFor(g,moved))
  assert.equal(abutment([g],moved,20,3),g)
})
test('a default deck lifts the street that goes on from it, not the carriageway beside it',()=>{
  const g=prepare([{kind:'deck',default:true,width:9,blend:[0,0],abut:[8,8],line:[[0,0,15],[8,0,15],[40,0,15],[48,0,15]]}],0),own=street([[40,0],[140,0]]),other=street([[-60,7],[140,7]])
  assert.equal(abutment(g,own,44,0),g[0]);assert.equal(abutment(g,own,44,4.5),g[0],'its kerb too')
  assert.equal(abutment(g,other,44,7),null);assert.equal(abutment(g,other,44,3.5),null,'nor its near kerb')
})
test('a path’s ramp goes on along ground that leans, and eases into it',async()=>{
  const path={line:[[0,0],[60,0]],width:3},map={ways:async()=>[path]},lean=k=>async(x,z)=>10+z*k
  const [flat]=await descend([0,0],11,1/8,{...map,base:lean(0)}),[leans]=await descend([0,0],11,1/8,{...map,base:lean(.3)})
  assert.equal(flat.flat,undefined);assert.equal(leans.flat,2.5)
  close(leans.line.at(-1)[0]-flat.line.at(-1)[0],2.5)
  assert.deepEqual(rampLine(flat,'f').blend,[0,0])
  const g=prepare([rampLine(leans,'l')],0)[0];close(level(g,g.line.at(-1)[0],1.4,10.42,2).h,10.42)
})
test('a street in a cutting and the one along its rim each keep their pavement',()=>{
  const low=street([[0,0],[100,0]]),rim=street([[0,16],[100,16]]),level=street([[0,-16],[100,-16]]),all=[low,rim,level],m=besides(all)
  assert.equal(edges(low,50)&(4|8),0,'a median on both sides')
  splitLevels(all,m,(p,q)=>Math.max(p[1],q[1])>8)
  const bits=[edges(low,50)&4,edges(low,50)&8].filter(Boolean)
  assert.equal(bits.length,1,'one side has its pavement back');assert.ok(edges(rim,50)&(4|8))
})
test('the banks from the laser ground carry the bridges over their water',()=>{
  const {fixes}=JSON.parse(readFileSync(new URL('../server/bridge-banks.json',import.meta.url)))
  assert.ok(fixes.length>=12)
  for(const f of fixes)for(const g of f.lines){assert.equal(g.kind,'ground');assert.ok(g.line.length>1&&g.width>=4&&g.line.every(p=>p.length===3&&p.every(Number.isFinite)))}
  // The street on the dam at Tolli, at its height in dtm-1 (56.9 m; the water stands at about 54.7 m).
  const near=gradeTiles(fixes).get('212,436')||[],t={x:63600,z:130800,grid:Array(289).fill(52),ways:[],grades:prepare(near,datum)}
  assert.ok(near.length);const f=fixes.find(f=>f.id==='bank-605229-6458387');assert.ok(f)
  assert.ok(terrain(t,63563,130800)+datum>56)
})

test('a road bridge ends at the street as it is laid, over a smoothed profile and not on the ground under it',()=>{
  const bridge=street([[600,0],[630,0]],{bridge:true}),on=street([[630,0],[700,0]])
  const t={x:600,z:0,grid:Array(289).fill(10),ways:[bridge,on],grades:prepare([{kind:'road',width:11,blend:[0,20],smooth:true,line:[[630,0,10.2],[700,0,10.2]]}],datum)}
  close(deck(t,629.99,0,bridge),road(t,630.01,0),.02,'the joint')
})

// B1939: nothing of the ground stands over a bridge.
test('a road bridge goes over the ground between its ends in one arch, and never lies under it',async()=>{
  assert.deepEqual(arch([[0,1],[5,3],[10,1.5],[15,2.8],[20,0]]),[[0,1],[5,3],[15,2.8],[20,0]])
  const bridge=street([[560,0],[620,0]],{bridge:true}),ways=[bridge,street([[480,0],[560,0]]),street([[620,0],[720,0]])]
  // A hill of 3 m in the middle, higher to one side.
  const grid=Array.from({length:289},(_,k)=>{const x=450+k%17*18.75,z=-150+(k/17|0)*18.75;return 20+Math.max(0,3-Math.abs(x-590)/8)+Math.max(0,z)*.01})
  const level=await bridgeLevels({ways:(i,j)=>i===2&&!j?ways:[],grid:()=>grid})(bridge)
  assert.ok(level.at.length>4,'heights of its own')
  bridge.level=level
  const t={x:600,z:0,grid,ways,grades:[]}
  for(let x=560;x<=620;x+=1)for(const z of [-3.4,0,3.4])assert.ok(deck(t,x,z,bridge)>=terrain(t,x,z)-1e-6,`ground over it at ${x},${z}`)
  close(deck(t,560,0,bridge),terrain(t,560,0));close(deck(t,620,0,bridge),terrain(t,620,0))
  // Even ground gives none.
  assert.equal(await bridgeLevels({ways:(i,j)=>i===2&&!j?ways:[],grid:()=>Array(289).fill(20)})({...bridge,level:undefined}),null)
})

test('a street that ends on a bridge joins it: no underpass there, and a ramp where the bridge stands high',async()=>{
  const high=street([[560,0],[600,0],[640,0]],{bridge:true}),join=street([[600,0],[600,120]]),under=street([[580,-120],[580,120]])
  const at=ways=>roadDefaults({ways:(i,j)=>i===2&&!j?ways:[],grid:()=>Array(289).fill(20)})(2,0)
  const ends=[street([[460,0],[560,0]]),street([[640,0],[740,0]])]
  assert.deepEqual(await at([high,join,...ends]),[])
  const lines=await at([high,join,under,...ends]),top=lines.find(g=>g.kind==='deck').line[0][2]
  assert.ok(lines.some(g=>g.kind==='ground'&&g.line[0][0]===600&&g.line[0][1]===0&&g.line[0][2]===top&&g.line.at(-1)[1]>50),'a ramp down the street that joins')
})

test('a smoothed profile that comes back to itself at another height is left out',()=>{
  const ring=h=>[[0,0,10],[20,0,11],[20,20,12],[0,20,13],[0,1,h]]
  assert.ok(twisted(ring(14)));assert.ok(!twisted(ring(10.3)))
})
