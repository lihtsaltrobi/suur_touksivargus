import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync,inflateRawSync} from 'node:zlib'
import {shopOf,buy,offer} from '../public/shop-rules.js'
import {address,wall,door,museum,revive,add,list} from '../public/raeapteek-rules.js'
import {unpack} from '../public/oldtown-rules.js'

const server=new URL('../server/',import.meta.url),inside=(l,x,z)=>{let h=false;for(let i=0,j=l.length-1;i<l.length;j=i++){const [a,b]=l[i],[c,d]=l[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)h=!h}return h}
test('B1473: Raeapteek has its door on the plaza wall of the house at Raekoja plats 11',()=>{
  // The address point is the game's own (server/addresses.bin).
  const index=JSON.parse(readFileSync(new URL('addresses.json',server))),bin=readFileSync(new URL('addresses.bin',server)),[at,size]=index['2,0']
  const rows=JSON.parse(inflateRawSync(bin.subarray(at,at+size))),row=rows.find(r=>r[2]==='Raekoja plats'&&r[3]==='11')
  assert.deepEqual([row[0],row[1]],[address.x,address.z])
  const s=shopOf('raeapteek');assert.deepEqual([s.x,s.z,s.address,s.name,s.room],[address.x,address.z,'Raekoja plats 11','Raeapteek',true])
  // The same old-town house holds the address point and both ends of the door's wall; the door stands 1.1 m out on the plaza (+z) side.
  const houses=Object.values(JSON.parse(gunzipSync(readFileSync(new URL('oldtown.json.gz',server)))).tiles).flat().map(unpack)
  const house=houses.find(h=>h.blocks.some(b=>inside(b.line,address.x,address.z)))
  const line=house.blocks.find(b=>inside(b.line,address.x,address.z)).line
  for(const [x,z] of wall)assert.ok(line.some(q=>Math.hypot(q[0]-x,q[1]-z)<.11),'wall corner '+x+','+z)
  assert.ok(!houses.some(h=>h.blocks.some(b=>inside(b.line,door.x,door.z))),'the door is outside every house')
  assert.ok(Math.hypot(door.x-address.x,door.z-address.z)<13&&door.z>address.z&&door.z<82,'towards the plaza')
  assert.ok(Math.abs(door.a)<.3,'faces south onto the square')
  assert.equal(museum,95081)
})
test('B1473: a dried crocodile for €120 goes onto the curio shelf, and not without the money',()=>{
  const s=shopOf('raeapteek'),i=s.menu.find(i=>i.id==='krokodill'),stats={money:200,health:90},shelf={}
  assert.equal(i.name,'Kuivatatud krokodill');assert.equal(i.price,120)
  let r=buy(stats,s,'krokodill',shelf)
  assert.equal(r.ok,true);assert.equal(r.curio,'krokodill');assert.deepEqual(stats,{money:80,health:90});assert.deepEqual(shelf,{krokodill:1})
  assert.match(r.text,/Kuivatatud krokodill · €120/)
  r=buy(stats,s,'krokodill',shelf)
  assert.equal(r.ok,false);assert.match(r.text,/maksab €120, sul on €80/);assert.equal(stats.money,80);assert.deepEqual(shelf,{krokodill:1})
  assert.equal(buy({money:NaN},s,'krokodill',shelf).ok,false);assert.deepEqual(shelf,{krokodill:1})
  assert.match(offer({money:500},i,shelf).effect,/kogus on 1/)
  // A full shelf takes no more and keeps the money.
  const full={krokodill:99},rich={money:500};assert.match(buy(rich,s,'krokodill',full).text,/ei mahu/);assert.equal(rich.money,500)
  assert.equal(add({},'nope'),false);assert.deepEqual(revive({krokodill:3,x:5,y:-1}),{krokodill:3});assert.deepEqual(revive('junk'),{})
  assert.equal(list({krokodill:2}),'Kuivatatud krokodill × 2')
  // tafka's extra: the historic cures, each a curio with a price, bought the same way.
  const cures=['mesilased','kabjad','siilid','ussiõli','fekaalid'],purse={money:100},mine={}
  for(const k of cures){const c=s.menu.find(i=>i.id===k);assert.ok(c.curio===k&&c.price>0);assert.equal(buy(purse,s,k,mine).ok,true)}
  assert.equal(purse.money,100-cures.reduce((n,k)=>n+s.menu.find(i=>i.id===k).price,0));assert.equal(Object.keys(mine).length,5)
})
