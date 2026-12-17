import test from 'node:test'
import assert from 'node:assert/strict'
import {level,storey,pitch,under,outline,crown,upstairs,ceiling,look,stops,haircut,salon} from '../public/office-rules.js'

test('Toompuiestee 35 takes its height from the block and keeps the 3rd floor among its storeys',()=>{
  const real=look([-3.24,-.74,'Toompuiestee','35','office',''],29)
  assert.equal(real.top,29)
  assert.ok(real.floors.includes(level))
  assert.equal(real.floors.length,6);assert.ok(real.floors.at(-1)+pitch<=real.top)
  assert.equal(look(undefined,undefined).top,20);assert.ok(look(undefined,undefined).floors.includes(level))
  assert.equal(look(null,80).top,32)
  assert.notEqual(look([0,0,'X','1','office','brick'],20).stone,real.stone)
})
test('ceilings: street level under the slab at 4 m, the office floor under its own',()=>{
  assert.deepEqual(ceiling(0),{body:2,eye:3.8})
  assert.ok(upstairs(level)&&!upstairs(0)&&!upstairs(level+storey+1))
  assert.ok(ceiling(level).body<level+storey&&ceiling(level).eye<level+storey)
  assert.equal(ceiling(20),null)
})
test('the stairwell lists the salon, the office, the flat and the street',()=>{
  const list=stops()
  assert.deepEqual(list.map(s=>s[0]),['Juuksur Lokilind (0. korrus)','Industry62 (3. korrus)','Korter 62 (0. korrus)','Tänavale · Toompuiestee'])
  assert.equal(list[1][1].y,level)
  assert.ok(list[3][1].u>7) // outside the front wall
})
test('a new hairstyle costs the fee once, the same one is free, too little money keeps it',()=>{
  const stats={money:20}
  assert.deepEqual(haircut(stats,true),{ok:true,paid:salon.fee})
  assert.equal(stats.money,20-salon.fee)
  assert.deepEqual(haircut(stats,false),{ok:true,paid:0})
  stats.money=salon.fee-1
  assert.equal(haircut(stats,true).ok,false)
  assert.equal(stats.money,salon.fee-1)
})
test('the glass body is a closed smooth outline around the lobby that clears everything at street level',()=>{
  const line=outline(),d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
  for(const [i,a] of line.entries()){const b=line[(i+1)%line.length];assert.ok(d(a,b)>.4&&d(a,b)<2.1,'bay '+i+' is '+d(a,b).toFixed(2))}
  const inside=(u,v)=>line.reduce((odd,[b,c],i)=>{const [p,q]=line.at(i-1);return (q>v)!==(c>v)&&u<(b-p)*(v-q)/(c-q)+p?!odd:odd},false)
  for(const u of [-6.9,0,7])for(const v of [-18,-9,0,9,18])assert.ok(inside(u,v),u+','+v)
  // The plaza and the car workshop stay under the open sky; the gun shop may tuck in below it.
  for(const [u,v] of [[10.6,6],[12,-10],[17,-24],[12.1,36],[12.1,-36],[-14,-30]])assert.ok(!inside(u,v),u+','+v)
  assert.ok(under>3.9&&under<4.4&&crown().every(([u,v],i)=>u<=line[i][0]&&v===line[i][1]))
})
