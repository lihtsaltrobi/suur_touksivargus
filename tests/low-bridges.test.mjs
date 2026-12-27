// B1901: the footbridges that stood under 4.5 m over a carriageway, and the ground beside water as the server has it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {T} from '../public/art.js'
import {gradeTiles,data} from '../server/geo.mjs'
import {bridgeLevels,groundOf} from '../server/bridge-levels.mjs'
import {prepare,carrier,nearest} from '../public/grades.js'
import {datum,deck,laidAt,road,terrain} from '../public/streets.js'
import {flights} from '../public/patkuli-rules.js'
import {patkuli} from '../public/patkuli.js'
import {finish} from '../public/build-steps.js'

const fixes=JSON.parse(readFileSync(new URL('../server/grades.json',import.meta.url))).fixes,tiles=gradeTiles(fixes)
// The tile with its measured lines on a flat model, as the elevation model rounds the cuttings off there.
async function tile(i,j,h){
  const raw=await data('tile',i,j)
  return {...raw,x:i*300,z:j*300,grid:Array(289).fill(h),grades:prepare(tiles.get(i+','+j),datum),g:new T.Group(),solids:[],ponds:[]}
}
const at=(way,f)=>{const l=way.line,cum=[0];for(let k=1;k<l.length;k++)cum.push(cum[k-1]+Math.hypot(l[k][0]-l[k-1][0],l[k][1]-l[k-1][1]));const s=f*cum.at(-1),k=Math.max(1,cum.findIndex(c=>c>=s)),e=(s-cum[k-1])/(cum[k]-cum[k-1]);return [0,1].map(q=>l[k-1][q]+(l[k][q]-l[k-1][q])*e)}
const bridge=(t,x,z)=>t.ways.find(w=>w.bridge&&w.width<4&&w.line.some(p=>Math.hypot(p[0]-x,p[1]-z)<1.5))

for(const [name,x,z,i,j,h] of [['Pae sild',4772,-48,16,0,39],['Raadiku',8373,-628,28,-2,39.9],['Raadiku',8357,-623,28,-2,39.9],['Mustakivi',7489,-531,25,-2,39.9],['Mustakivi',7517,-539,25,-2,39.9],['Ilvesesild',2933,718,10,2,20],['the viaduct over Koidu',456,1974,2,7,19.8]])
  test('B1901: '+name+' at '+x+','+z+' has 4.5 m over every carriageway',async()=>{
    const t=await tile(i,j,h),way=bridge(t,x,z);let low=Infinity
    assert.ok(carrier(t.grades,way))
    for(let f=0;f<=1;f+=.005){
      const [u,v]=at(way,f);if(Math.max(Math.abs(u-t.x),Math.abs(v-t.z))>150)continue
      if(t.ways.some(w=>!w.bridge&&!w.passage&&w.width>=4&&nearest(w.line.map(p=>[...p,0,0]),u,v)?.d<w.width/2))low=Math.min(low,deck(t,u,v,way)-(road(t,u,v)??terrain(t,u,v)))
    }
    assert.ok(low>=4.5&&low<Infinity,'only '+low.toFixed(2))
  })
test('B1982: laidAt() is the road, or else the ground, to the last bit',async()=>{
  for(const [i,j,h] of [[16,0,39],[28,-2,39.9],[25,-2,39.9],[0,0,20]]){
    const t=await tile(i,j,h);let on=0;t.grid=t.grid.map((q,k)=>q+k%7*.4)
    for(let u=-150;u<=150;u+=6)for(let v=-150;v<=150;v+=6){
      const x=t.x+u+.3,z=t.z+v-.2,r=road(t,x,z);on+=r!==null
      assert.equal(laidAt(t,x,z),r??terrain(t,x,z))
    }
    if(i)assert.ok(on>20,'a road was met '+on)
  }
  const bare={x:0,z:0,grid:Array(289).fill(20)};assert.equal(laidAt(bare,40,50),terrain(bare,40,50))
})
test('B1901: the two stairs of Pae sild meet its deck and the ground, and are drawn as steps',async()=>{
  const t=await tile(16,0,39),span=bridge(t,4772,-48),stairs=t.grades.filter(g=>g.steps)
  assert.equal(stairs.length,2)
  for(const [top,foot] of [[[4769.9,-50.7],[4749.6,-40.5]],[[4745.9,-108.4],[4724.5,-95.9]]]){
    const way=t.ways.find(w=>!w.bridge&&w.line.some(p=>Math.hypot(p[0]-top[0],p[1]-top[1])<.2)&&w.line.some(p=>Math.hypot(p[0]-foot[0],p[1]-foot[1])<.2))
    assert.ok(carrier(t.grades,way)?.steps)
    assert.ok(Math.abs(deck(t,...top,way)-deck(t,...top,span))<.12)
    assert.ok(Math.abs(deck(t,...foot,way)-terrain(t,...foot))<.35,'at its foot '+(deck(t,...foot,way)-terrain(t,...foot)))
  }
  // The path under the south stair stays on the ground.
  const under=t.ways.find(w=>!w.bridge&&w.line.some(p=>Math.hypot(p[0]-4739.7,p[1]+106.1)<.2))
  assert.equal(deck(t,4739.7,-106.1,under),null)
  finish(patkuli(t));assert.ok(t.g.children.length>80)
  const other={...t,x:t.x+300,g:new T.Group()};finish(patkuli(other));assert.equal(other.g.children.length,0)
})
test('B1901: the steps of a stair are shared out over its slopes, a landing is one slab',()=>{
  const list=flights([[0,0,10,0],[4,0,10,4],[14,0,6,14],[16,0,6,16],[21,0,4,21]],30)
  assert.equal(list.filter(q=>q.flat).length,2);assert.equal(list.filter(q=>!q.flat).length,30)
  assert.ok(list.every((q,k)=>!k||q.top<=list[k-1].top+1e-9))
})

test('B1901: the server takes the ground round water as the page has it, and asks again when it came too late',async()=>{
  const grid=Array(289).fill(20),bed=new Float64Array(97*97).fill(NaN)
  for(let v=0;v<97;v++)for(let u=0;u<30;u++)bed[v*97+u]=18
  const g=groundOf(grid,null,2,0,bed);assert.equal(g(460,0),18);assert.equal(g(700,0),20)
  const way={line:[[460,0],[640,0]],width:8,bridge:true},on={line:[[640,0],[640.1,0],[690,0]],width:8,bridge:true},bank=[{line:[[455,0],[460,0]],width:8},{line:[[690,0],[720,0]],width:8}]
  let lie
  const level=bridgeLevels({ways:(i,j)=>i===2&&j===0?[way,on,...bank]:[],grid:()=>grid,grades:()=>[],water:()=>[],surface:()=>lie})
  assert.equal((await level(way)).at[1],20)
  lie=Object.assign(()=>null,{bed})
  const real=Date.now;Date.now=()=>real()+11000
  try{assert.equal((await level(way)).at[1],18)}finally{Date.now=real}
})
