import test from 'node:test'
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
import {load,widen,source} from '../server/widths.mjs'
import {data} from '../server/geo.mjs'

// One 15 m ETAK axis along x and one 12 m ring, packed like tools/pack-widths.mjs.
const pack=lines=>{
  const roads=lines.map(([w,line])=>{let px=0,pz=0;return [w,...line.flatMap(([x,z])=>{const r=[x*10-px,z*10-pz];px=x*10;pz=z*10;return r})]})
  return load(gzipSync(JSON.stringify({source:'test',roads,tiles:{'0,0':roads.map((_,i)=>i)}})))
}
const circle=(cx,cz,r,from,to)=>Array.from({length:9},(_,i)=>{const a=from+(to-from)*i/8;return [cx+r*Math.cos(a),cz+r*Math.sin(a)]})
const {at}=pack([[15,[[-140,0],[140,0]]],[12,circle(60,60,10,0,2*Math.PI)]])

test('a street along a wider ETAK axis takes its width, others keep theirs',()=>{
  const ways=widen([
    {line:[[-100,1.5],[100,1.5]],width:7},
    {line:[[-100,-1],[100,-1]],width:2},
    {line:[[0,-50],[0,50]],width:7},
    {line:[[-100,40],[100,40]],width:5.5},
    {line:[[60,-70],[60,-200]],width:7},
    ...[0,1,2,3].map(q=>({line:circle(60,60,10,q*Math.PI/2,(q+1)*Math.PI/2),width:7}))
  ],at)
  assert.deepEqual(ways.map(w=>w.width),[15,2,7,5.5,7,7,7,7,7])
})

test('one carriageway of a divided road does not grow over the other',()=>{
  const ways=widen([{line:[[-100,1],[100,1]],width:7},{line:[[100,8],[-100,8]],width:7}],at)
  assert.deepEqual(ways.map(w=>w.width),[7,7])
  const lone=widen([{line:[[-100,1],[100,1]],width:7},{line:[[-100,20],[100,20]],width:7}],at)
  assert.deepEqual(lone.map(w=>w.width),[15,7])
})

test('bundled ETAK widths widen Paldiski mnt but not the split Toompuiestee',async()=>{
  assert.match(source,/Maa- ja Ruumiamet, ETAK.*\d{4}-\d\d-\d\d/)
  const ways=[]
  for(const [i,j] of [[0,0],[0,1],[-2,2]])ways.push(...(await data('tile',i,j)).ways)
  assert.ok(ways.filter(w=>w.name==='Toompuiestee').every(w=>w.width===7||w.width===8&&w.cycle)) // B1447: a metre more for a cycle lane
  assert.ok(ways.some(w=>w.name==='Paldiski mnt'&&w.width>7))
  assert.ok(ways.every(w=>w.width<=18&&(w.bike||Number.isInteger(w.width*2))))
})
