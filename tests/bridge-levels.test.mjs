import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {T} from '../public/art.js'
import {bridgeLevels,groundOf,relax} from '../server/bridge-levels.mjs'
import {gradeTiles,data} from '../server/geo.mjs'
import {prepare,carrier,shape,nearest} from '../public/grades.js'
import {datum,deck,footing,terrain} from '../public/streets.js'
import {roadDecks} from '../public/road-deck.js'
import {finish} from '../public/build-steps.js'
import {struts} from '../public/bridge-style.js'
import {roadsUnder,onLane} from '../public/piers.js'
import {walkerPath} from '../public/traffic.js'

// Two tiles whose ground falls 6 m from west (x 450) to east (x 1050): the seam between them at x = 750.
const slope=(i)=>Array.from({length:289},(_,k)=>40-((i-2)*300+(k%17)*18.75)/100)
const path=(line,more={})=>({line,width:2.9,...more})
const world=(list,o={})=>{
  const near=(i,j)=>list.filter(w=>w.line.some(([x,z])=>Math.abs(x-i*300)<=152&&Math.abs(z-j*300)<=152))
  const level=bridgeLevels({ways:near,grid:i=>slope(i),water:()=>[],...o})
  const tile=async(i,j=0)=>({x:i*300,z:j*300,grid:slope(i),ponds:[],ways:await Promise.all(near(i,j).map(async w=>{const l=await level(w);return l?{...w,level:l}:{...w}}))})
  return {level,tile}
}
const approx=(a,b,e=.01)=>assert.ok(Math.abs(a-b)<e,a+' is not '+b)

test('B1890: a bridge over a seam has one height in both tiles and meets the ground at both ends',async()=>{
  const span=path([[700,0],[720,0],[800,0]],{bridge:true}),{tile}=world([span,path([[600,0],[700,0]]),path([[800,0],[900,0]])])
  const west=await tile(2),east=await tile(3),[a,b]=[west,east].map(t=>t.ways.find(w=>w.bridge))
  for(let x=700;x<=800;x+=5)approx(deck(west,x,0,a),deck(east,x,0,b),1e-6)
  approx(deck(west,700,0,a),terrain(west,700,0));approx(deck(east,800,0,b),terrain(east,800,0))
  // Without it each tile took its own edge for the end past it: the bug.
  const {level,...bare}=a
  assert.ok(level&&Math.abs(deck(west,750,0,bare)-deck(east,750,0,bare))>.2)
  // One walks over without a step, up the slope and down.
  let y=terrain(west,700,0)
  for(let x=700;x<=800;x+=.25){const h=footing(x<750?west:east,x,0,y);assert.ok(Math.abs(h-y)<.05,'step at '+x);y=h}
})
test('B1890: a bridge in pieces is even from bank to bank; inside a tile a single one is left to the page',async()=>{
  const one=path([[500,0],[530,0]],{bridge:true}),two=path([[530,0],[560,0]],{bridge:true}),stairs=path([[530,0],[530,30]],{bridge:true})
  const {level}=world([one,two,path([[460,0],[500,0]]),path([[560,0],[600,0]])])
  const [a,b]=[await level(one),await level(two)]
  approx(a.at.at(-1),b.at[1]);approx(a.at.at(-1),(a.at[1]+b.at.at(-1))/2)
  assert.equal(await world([one,path([[530,0],[600,0]])]).level(one),null)
  // A third one that ends at the joint takes its height there, and nothing leaves a joint in the air.
  const fork=world([one,two,stairs,path([[460,0],[500,0]]),path([[560,0],[600,0]])])
  approx((await fork.level(stairs)).at[1],(await fork.level(two)).at[1])
  assert.equal(relax([['a','b',1]],new Map()),null)
})
test('B1890: over water on the far side of a seam the hump is the same in both tiles; unknown ground gives nothing',async()=>{
  const span=path([[700,0],[800,0]],{bridge:true}),lake=[[[755,-50,790,-50,790,50,755,50]]]
  const {tile}=world([span],{grid:()=>Array(289).fill(20),water:i=>i===3?lake:[]})
  const [west,east]=[await tile(2),await tile(3)];west.grid=east.grid=Array(289).fill(20);east.ponds=lake
  const [a]=west.ways,[b]=east.ways
  assert.ok(a.level.over&&a.level.lift>.5)
  for(let x=700;x<=800;x+=5)approx(deck(west,x,0,a),deck(east,x,0,b),1e-6)
  let known=false
  const later=world([span],{grid:i=>known?slope(i):null})
  assert.equal(await later.level(span),null);known=true
  assert.ok(await later.level(span),'asked again')
  // Water that does not come in time costs the hump only.
  // An answer long after the wait. Its timer keeps Node 22 going, where the wait's own timer does not (B1890).
  const slow=world([span],{water:()=>new Promise(r=>setTimeout(r,500)),wait:20})
  const l=await slow.level(span);assert.ok(l.at&&l.over===undefined)
})
test('B1890: the server finds the ground as the page draws it',()=>{
  const lines=[{kind:'road',width:8,blend:0,line:[[560,0,30],[640,10,30]]}],t={x:600,z:0,grid:slope(2),grades:prepare(lines,datum),ways:[]},g=groundOf(slope(2),lines,2,0)
  for(const [x,z] of [[560,0],[603,7],[618,-11],[500,80]])approx(g(x,z)-datum,terrain(t,x,z),1e-3)
})
test('B1890: past a bend a deck goes on from the height at the bend',()=>{
  const t={x:600,z:0,ways:[path([[560,0],[600,0],[640,20]],{bridge:true})],grid:slope(2),grades:[]},[w]=t.ways
  let last=deck(t,560,0,w)
  for(let s=0;s<=1;s+=.005){const y=deck(t,600+40*s,20*s,w);if(s)assert.ok(Math.abs(y-last)<.02);last=y}
})
test('B1890: walkers keep between the railings of a footbridge',()=>{
  const leg=way=>[{from:[0,0],to:[50,0],width:2.9,len:50,way}],off=p=>Math.max(...p.map(q=>Math.abs(q[1])))
  assert.ok(off(walkerPath(leg({bridge:true})))<1.45);assert.ok(off(walkerPath(leg({})))>1.45)
})

// Karl's bridge over Ehitajate tee, x -2856 z 5474, on a flat model at 55 m with the measured patch.
const fix=JSON.parse(readFileSync(new URL('../server/grades.json',import.meta.url))).fixes.find(f=>f.id==='ehitajate-mente-et-manu-footbridge')
async function tile(i){
  const raw=await data('tile',i,18)
  return {...raw,x:i*300,z:5400,grid:Array(289).fill(55),grades:prepare(gradeTiles([fix]).get(i+',18'),datum),g:new T.Group(),solids:[]}
}
test('B1890: the Mente et Manu bridge is one deck over both its tiles, flush with its banks and 4.5 m over the road',async()=>{
  assert.equal(fix.patch.h.length,fix.patch.cols*fix.patch.rows)
  const tiles=[await tile(-10),await tile(-9)],ways=tiles.map(t=>t.ways.find(w=>w.bridge&&w.line[0][0]===-2823.5)),[a,b]=[ways[0].line[0],ways[0].line.at(-1)]
  let last=null,low=Infinity
  for(let f=0;f<=1;f+=.005){
    const x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f,[p,q]=tiles.map((t,k)=>deck(t,x,z,ways[k])),t=tiles[x<-2850?0:1]
    approx(p,q,1e-6);if(last!==null)assert.ok(Math.abs(p-last)<.03);last=p
    if(t.ways.some(w=>w.name==='Ehitajate tee'&&nearest(w.line.map(v=>[...v,0,0]),x,z).d<w.width/2))low=Math.min(low,p-.1-fix.lines[0].style.deep-terrain(t,x,z))
  }
  assert.ok(low>=4.5,'under the girder '+low.toFixed(2))
  approx(deck(tiles[1],...a,ways[1]),terrain(tiles[1],...a),.25);approx(deck(tiles[0],...b,ways[0]),terrain(tiles[0],...b),.25)
})
test('B1890: its style: legs beside the road, a yellow girder and no concrete piers',async()=>{
  let feet=0
  for(const i of [-10,-9]){
    const t=await tile(i),g=t.grades.find(g=>g.style),roads=roadsUnder(t,g)
    assert.ok(carrier(t.grades,t.ways.find(w=>w.bridge&&w.line[0][0]===-2823.5))===g)
    for(const {at,legs} of struts(g,(x,z)=>terrain(t,x,z))){
      assert.ok(!onLane(roads,at.x,at.z,1),'a foot on a road or path at '+at.x.toFixed(0));assert.equal(legs.length,2)
      for(const [foot,top] of legs)assert.ok(top[1]>foot[1]);feet++
    }
    finish(roadDecks(t))
    const c=t.g.children[0].geometry.attributes.color,seen=new Set();for(let k=0;k<c.count;k++)seen.add([c.getX(k),c.getY(k),c.getZ(k)].map(v=>v.toFixed(2)).join())
    assert.ok(seen.size<=4,'the girder, its shaded underside and the dark steel: '+[...seen])
  }
  assert.equal(feet,4)
})
test('a fix with a patch of ground goes to every tile it touches',()=>{
  const tiles=gradeTiles([fix])
  assert.deepEqual([...tiles].filter(([,l])=>l.some(g=>g.kind==='patch')).map(q=>q[0]).sort(),['-10,18','-9,18'])
  const [p]=prepare(tiles.get('-10,18').filter(g=>g.kind==='patch'),0)
  approx(shape([p],-2860,5476,55),52.3,.3)
})
test('B2060: a pier that ends out over the sea stays as high as where it leaves the land',async()=>{
  // Land at 3 m up to x = 630, from 640 on the sea.
  const shore=()=>Array.from({length:289},(_,k)=>k%17<=10?3:0)
  const pier=path([[620,0],[680,0]],{bridge:true}),{level}=world([pier,path([[560,0],[620,0]])],{grid:shore})
  const l=await level(pier);approx(l.at[1],3,.05);approx(l.at.at(-1),l.at[1],.05)
  // One that ends on land goes down to it.
  const low=()=>Array.from({length:289},(_,k)=>k%17<=10?5:2)
  const other=await world([pier,path([[560,0],[620,0]])],{grid:low}).level(pier)
  if(other)approx(other.at.at(-1),2,.05)
})
test('B2060: a branch of a raised bridge that nothing goes on from comes down to the ground, clear of the road',async()=>{
  const ways=[path([[600,-40],[600,0]],{bridge:true}),path([[600,0],[600,40]],{bridge:true}),path([[600,0],[625,0]],{bridge:true}),
    path([[600,-140],[600,-40]]),path([[600,40],[600,140]]),{line:[[500,-20],[700,-20]],width:7},{line:[[500,20],[700,20]],width:7}]
  // The road in a cutting 4 m deep, the bank the same on both sides.
  const {level}=world(ways,{grid:(i,j)=>Array.from({length:289},(_,k)=>{const z=j*300-150+(k/17|0)*18.75;return Math.abs(z)<30?20:24})})
  const main=await level(ways[0]),spur=await level(ways[2])
  assert.ok(main.raised);approx(main.at.at(-1),spur.at[1]);assert.ok(main.at.at(-1)>=24.5,'over the road '+main.at.at(-1));approx(spur.at.at(-1),20,.05)
})
