import test from 'node:test'
import assert from 'node:assert/strict'
import {roadSmooth,waves,packTiles,smoothTiles} from '../server/road-smooth.mjs'
import {prepare,shape} from '../public/grades.js'
import {road,terrain,datum} from '../public/streets.js'

// B1505: elevation grids from a height function, for tiles far from the office.
const gridOf=f=>(i,j)=>Array.from({length:289},(_,k)=>f(i*300-150+(k%17)*18.75,j*300-150+Math.floor(k/17)*18.75))
const smoothOf=(f,line)=>roadSmooth({ways:(i,j)=>i===2&&j===0?[{line,width:7}]:[],grid:async(i,j)=>gridOf(f)(i,j)})
const tile=(f,lines)=>({x:600,z:0,grid:gridOf(f)(2,0),grades:prepare(lines,datum)})
// A highway on a 4 m embankment running diagonally across the samples: the 18.75 m model gives it ditches in steps.
const bank=(x,z)=>Math.abs(z-.6*(x-600))<6?20:16,diagonal=[[420,-108],[780,108]]
const along=(t,n=60)=>Array.from({length:n},(_,k)=>{const x=480+k*4,z=.6*(x-600);return road(t,x,z)??terrain(t,x,z)})
const bumps=h=>Math.max(...h.slice(1,-1).map((v,k)=>Math.abs(h[k]-2*v+h[k+2])))

test('a road over stepped samples gets an even profile, and its verges follow it',async()=>{
  const before=along(tile(bank,[]))
  assert.ok(bumps(before)>.3,'the bare model waves along the road '+bumps(before))
  const lines=await smoothOf(bank,diagonal)(2,0)
  assert.deepEqual([...new Set(lines.map(g=>g.kind))].sort(),['ground','road'])
  assert.ok(lines.every(g=>g.smooth&&g.default))
  const t=tile(bank,lines),after=along(t)
  assert.ok(bumps(after)<.05,'no steps left '+bumps(after))
  assert.ok(Math.max(...after)-Math.min(...after)<.5,'an even grade along the embankment')
  assert.ok(Math.min(...after)>20-datum-.3,'kept up on the embankment '+(Math.min(...after)+datum))
  // The ground at the kerb, 3 m out, lies just under the carriageway, no ledge.
  for(const x of [500,520,540,600,680]){const z=.6*(x-600),side=terrain(t,x+1.54,z-2.57);assert.ok(Math.abs(side-road(t,x,z))<.3,'kerb at '+x+': '+(road(t,x,z)-side))}
})

test('a road the model already gives an even grade gets no lines, however steep',async()=>{
  assert.deepEqual(await smoothOf((x,z)=>10+x*.06,diagonal)(2,0),[])
  assert.deepEqual(await smoothOf(()=>12,[[450,0],[750,0]])(2,0),[])
})

test('waves() measures the steps, not the slope',()=>{
  const s=Array.from({length:40},(_,k)=>k*5)
  assert.ok(Math.max(...waves(s,s.map(v=>v*.08+.0004*v*v)))<.01)
  assert.ok(Math.max(...waves(s,s.map((v,k)=>v*.08+(k%4<2?0:.8))))>.3)
})

test('a smoothed line eases into the ground as the game has it, a ramp included, not the bare model',()=>{
  const ramp={kind:'ground',width:9,blend:[0,0],line:[[500,0,25],[640,0,25]]}
  const end={kind:'road',smooth:true,width:11,blend:[0,20],line:[[560,0,25],[600,0,25]]}
  const lines=[ramp,end,{...end,kind:'ground'}]
  const g=prepare(lines,0)
  assert.ok(Math.abs(shape(g,600,0,8)-25)<.2,'the line\'s free end stays on the ramp '+shape(g,600,0,8))
  assert.ok(Math.abs(shape(g,580,0,8)-(25-.15))<1e-9)
})

test('the lines pack into the bundled format and come back the same',async()=>{
  const lines=await smoothOf(bank,diagonal)(2,0),tiles=new Map([['2,0',lines]])
  // The road's id becomes a number, the same in every tile it reaches.
  assert.deepEqual(smoothTiles(JSON.parse(JSON.stringify(packTiles(tiles)))).get('2,0'),lines.map(g=>({...g,id:'road-smooth-0'})))
})

test('the server looks up the bundled profiles: Jüri out of town has them, the old town none',async()=>{
  const {gunzipSync}=await import('node:zlib'),{readFileSync}=await import('node:fs')
  const tiles=smoothTiles(JSON.parse(gunzipSync(readFileSync(new URL('../server/road-smooth.json.gz',import.meta.url)))))
  assert.ok(tiles.get('28,31')?.some(g=>g.kind==='road'),'the Tartu mnt past the Jüri viaduct')
  for(const key of ['0,0','0,1','1,1','1,2'])assert.equal(tiles.get(key),undefined,key)
})
