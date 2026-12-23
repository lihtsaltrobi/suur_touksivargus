import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bridgeLevels} from '../server/bridge-levels.mjs'
import {onShore,dry,evened} from '../server/foot-ramps.mjs'
import {gradeTiles} from '../server/geo.mjs'
import {prepare,shape,surface} from '../public/grades.js'
import {datum,deck,terrain} from '../public/streets.js'
import {bridgeLift,clearOf,flooded,rise} from '../public/water-rules.js'

const approx=(a,b,e=.02)=>assert.ok(Math.abs(a-b)<e,a+' is not '+b)
const fixes=JSON.parse(readFileSync(new URL('../server/grades.json',import.meta.url))).fixes

// B1906: a path on the shore of a lake whose level is over the elevation model's ground, x 600-640.
const grid=Array(289).fill(20)
const sheet=(x,z)=>x>598&&x<645?20.7:null
const way=(line,more={})=>({line,width:2,...more})
test('B1906: a footbridge ends over the water beside it, though no mapped pond lies under it, and its paths come down',async()=>{
  const span=way([[600,0],[640,0]],{bridge:true}),ways=[way([[500,0],[600,0]]),span,way([[640,0],[740,0]])]
  const level=bridgeLevels({ways:(i,j)=>i===2&&j===0?ways:[],grid:()=>grid,grades:()=>[],water:()=>[],surface:async()=>sheet})
  const l=await level(span)
  assert.ok(l.over);approx(l.at[1],20.7+dry);approx(l.at.at(-1),20.7+dry)
  const t={x:600,z:0,grid,ponds:[],ways:[ways[0],{...span,level:l},ways[2]],grades:prepare(await level.ramps(2,0),datum)}
  for(let x=600;x<=640;x+=.5)assert.ok(deck(t,x,0,t.ways[1])+datum>=20.7+dry-.01,'under the water at '+x)
  approx(deck(t,620,0,t.ways[1])+datum,20.7+clearOf(true),.03)
  let last=deck(t,640,0,t.ways[1])
  for(let x=640.25;x<660;x+=.25){const h=deck(t,x,0,ways[2])??terrain(t,x,0);assert.ok(Math.abs(h-last)<.1,'a step at '+x);last=h}
  approx(last+datum,20)
})
test('B1906: where a street goes on from its end the bridge keeps its height, and dry ground raises nothing',async()=>{
  const water=async()=>21
  assert.equal(await onShore([0,0],20,2,{ways:async()=>[way([[0,0],[9,0]])],water}),21+dry)
  assert.equal(await onShore([0,0],20,2,{ways:async()=>[{line:[[0,0],[9,0]],width:7}],water}),20)
  assert.equal(await onShore([0,0],20,2,{ways:async()=>[],water:async()=>null}),20)
  // Where no path goes on from it there is no way down: over its own water only.
  assert.equal(await onShore([0,0],20,2,{ways:async()=>[],water:async x=>x?20.5:null}),20)
  assert.equal(await onShore([0,0],20,2,{ways:async()=>[],water:async()=>20.05}),20.05+dry/2)
  assert.ok(!flooded(null,3)&&!flooded(3,3)&&flooded(3,2.9))
  const line=[[0,0],[30,0]],lift=(h,is)=>bridgeLift(line,()=>h,()=>20-rise,()=>is,true)
  assert.deepEqual([lift(21,2).over,lift(21,1).over,lift(20,2).over],[false,true,true])
})
test('B1906: the ground comes up to the end of a deck and stays under it elsewhere',()=>{
  const g=prepare([{kind:'deck',width:9,blend:[0,0],line:[[0,0,30],[60,0,30]]}],0),at=(x,z,h)=>shape(g,x,z,h)
  // Ground at or over the deck: at its end as high as its road, inside under it.
  approx(at(60,0,30),29.99,1e-6);approx(at(63,0,31),29.99,1e-6);approx(at(30,0,30),29.85,1e-6)
  // A little lower: up to it, eased out along the street; far lower the end is in the air.
  approx(at(61,0,29.7),29.99,.001);assert.equal(at(75,0,29.7),29.7);assert.equal(at(61,0,25),25);assert.equal(at(30,0,29.7),29.7)
  let last=at(60,0,29.6);for(let x=60;x<74;x+=.5){const h=at(x,0,29.6);assert.ok(last-h<.05&&last>=h);last=h}
})
test('B1906: a corridor is broad enough for the pavements of its street, but not where slip roads join',()=>{
  for(const [name,from,to] of [['Laagna tee (mustakivi)',250,450],['Laagna tee (raadiku)',170,350]]){
    const raw=fixes.find(f=>f.id==='laagna-cut').lines.find(l=>l.name===name),line=raw.line.map(([e,n,h])=>[e,-n,h]),[g]=prepare([{...raw,line}],0)
    for(let i=1;i<g.line.length;i++){
      const [a,b]=[g.line[i-1],g.line[i]],l=b[3]-a[3],s=(a[3]+b[3])/2,ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l
      for(const o of [-21.5,-20.5,20.5,21.5]){
        const x=(a[0]+b[0])/2-uz*o,z=(a[1]+b[1])/2+ux*o,h=(a[2]+b[2])/2
        // A wall 7 m high beside it.
        if(s>from&&s<to){assert.ok(shape([g],x,z,h+7)<h,'the wall stands on the path at '+s);if(Math.abs(o)<21)approx(surface([g],'road',x,z,h+7,shape([g],x,z,h+7)),h,.12)}
        else if(Math.abs(o)>21&&(s>40&&s<100||s>g.length-75&&s<g.length-35))assert.ok(shape([g],x,z,h+7)>h+1)
      }
    }
  }
})
test('B1906: the dam of Oja tee has no dip before its bridge',()=>{
  const t={x:53400,z:118500,grid:Array(289).fill(49.5),grades:prepare(gradeTiles(fixes.filter(f=>f.id==='oja-tee-dam')).get('178,395'),datum),ways:[]}
  let last=null
  for(const [x,z] of [[53363.7,118476.1],[53365.6,118472.7],[53367.4,118469.3],[53369.3,118465.9],[53370.6,118462.8],[53371.8,118459.7]]){
    const h=terrain(t,x,z)+datum;assert.ok(h>50.3,'a dip at '+x+': '+h);if(last)assert.ok(Math.abs(h-last)<.4);last=h
  }
})
test('B1906: a path that leaves a road deck at a slant has its ramp from where all of it is still on the deck',async()=>{
  // The deck lies on z<0 at 22, the ground beside it at 20.5; the path leaves it at 30 degrees and is 3 m wide.
  const way={width:3,line:[[0,-6],[10.39,0],[31.18,12]]},ways=async([x,z])=>[way].filter(w=>w.line.some(p=>Math.hypot(p[0]-x,p[1]-z)<.06))
  const out=await evened([0,-6],22,{ways,base:async(x,z)=>z<0?22:20.5,own:async(w,[x,z])=>z<0?22:null})
  assert.equal(out.length,1)
  const [x,z,h]=out[0].line[0]
  approx(h,22,.01);assert.ok(z+1.5*Math.cos(Math.PI/6)<.15&&z>-2,'it starts at '+[x,z])
})
