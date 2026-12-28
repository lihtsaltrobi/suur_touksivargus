import test from 'node:test'
import assert from 'node:assert/strict'
import {cemeteries,memorials,stones,stoneSteps,fence,gates,within,inRing,remember,light,burning,keep,maxCandles,candleLife,nearMemorial} from '../public/cemetery-rules.js'
import {memorialBook} from '../server/state.mjs'

test('Rahumäe and Filtri tee are mapped, each with a memorial stone inside it',()=>{
  assert.deepEqual(cemeteries.map(c=>c.name),['Rahumäe','Filtri tee'])
  cemeteries.forEach((c,i)=>assert.ok(within(c,memorials[i].x,memorials[i].z)))
  assert.deepEqual([memorials[1].x,memorials[1].z],[1788,1852]) // the mapped monument spot
})

test('headstones stand in rows inside the fence, off the gates and the memorial',()=>{
  for(const c of cemeteries){
    const list=stones(c)
    assert.ok(list.length>500)
    for(const s of list.filter((_,i)=>i%7===0)){
      assert.ok(within(c,s.x,s.z))
      for(const g of gates(c))assert.ok(Math.hypot(g.x-s.x,g.z-s.z)>=9)
      for(const m of memorials)assert.ok(Math.hypot(m.x-s.x,m.z-s.z)>=10)
    }
    const g=gates(c)[0]
    assert.ok(fence(c).every(f=>Math.hypot(f.x-g.x,f.z-g.z)>2.5))
    assert.ok(fence(c).every(f=>f.l<=3))
  }
  assert.ok(inRing([[0,0],[10,0],[10,10],[0,10]],5,5)&&!inRing([[0,0],[10,0],[10,10],[0,10]],15,5))
})

test('the book keeps the last 20 fallen names and ignores blanks',()=>{
  let book=[]
  for(let i=0;i<25;i++)book=remember(book,'Mängija '+i,1000+i)
  assert.equal(book.length,keep)
  assert.equal(book[0].name,'Mängija 5');assert.equal(book.at(-1).id,25)
  assert.equal(remember(book,'',5),book)
})

test('one candle per person and name, at most 40, out after ten minutes',()=>{
  const book=remember(remember([],'Õun',0),'Pirn',0)
  let {candles,error}=light([],book,{id:1,by:7,spot:0,at:100})
  assert.equal(error,undefined);assert.equal(candles[0].name,'Õun')
  assert.ok(light(candles,book,{id:1,by:7,spot:0,at:200}).error)
  assert.equal(light(candles,book,{id:1,by:8,spot:1,at:200}).candles.length,2)
  assert.ok(light(candles,book,{id:9,by:7,spot:0,at:200}).error)
  assert.ok(light(candles,book,{id:2,by:7,spot:5,at:200}).error)
  assert.equal(burning(candles,100+candleLife).length,0)
  for(let i=0;i<50;i++)candles=light(candles,book,{id:2,by:100+i,spot:0,at:300}).candles
  assert.equal(candles.length,maxCandles)
})

test('the server book needs the player at the memorial',()=>{
  const b=memorialBook(),m=memorials[0]
  b.fall('Õun',1000)
  assert.ok(b.candle({id:3,x:m.x+50,z:m.z},{id:1,spot:0},2000))
  assert.equal(nearMemorial({x:m.x+1,z:m.z}),0)
  assert.equal(b.candle({id:3,x:m.x+1,z:m.z},{id:1,spot:0},2000),undefined)
  assert.deepEqual(b.view(2000).candles,[{id:1,name:'Õun',spot:0,at:2000}])
  assert.equal(b.view(2000+candleLife).candles.length,0)
})

// B1982: worked out over many pictures, not in the one in which one comes near.
test('the stones come in small steps and are the same ones',()=>{
  const steps=stoneSteps(cemeteries[0]);let n=0,r
  while(!(r=steps.next()).done)n++
  assert.ok(n>300)
  assert.deepEqual(r.value,stones(cemeteries[0]))
})
