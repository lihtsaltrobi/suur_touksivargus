import test from 'node:test'
import assert from 'node:assert/strict'
import {doing,townAt,placeAt,roster} from '../public/players-rules.js'

test('B1040: what a player does, from the broadcast fields only',()=>{
  const city={room:'city'}
  assert.equal(doing({...city,moving:true}),'Jalgsi')
  assert.equal(doing(city),'Seisab')
  assert.equal(doing({...city,ride:'Bolt'}),'Tõukerattal')
  assert.equal(doing({...city,ride:'SUV'}),'Autoga')
  assert.equal(doing({...city,ride:'Car',cab:true}),'Taksojuht')
  assert.equal(doing({...city,bus:'3:120'}),'Ühistranspordis')
  assert.equal(doing({...city,seat:{with:7,at:1}},null,id=>'Mari'+id),'Sõidab kaasa · Mari7')
  assert.equal(doing({room:'poker'},{manifest:{name:'Pokker',icon:'♠'}}),'♠ Pokker')
  assert.equal(doing({room:'place-5',venue:{x:1,z:2}}),'Siseruumis')
  assert.equal(doing({...city,dead:5,ride:'Car'}),'Pikali, ootab kiirabi')
})
test('B1040: town and place names, nearest first',()=>{
  const towns=[['Tallinn',0,0,462120],['Rapla',4000,48000,4860]]
  assert.equal(townAt(towns,500,500),'Tallinn')
  assert.equal(townAt(towns,4000,52000),'Rapla (2,6 km)')
  assert.equal(townAt([],0,0),'')
  assert.equal(placeAt([['Kohvik',10,0],['Baar',100,0]],30,0),'Kohvik')
  assert.equal(placeAt([['Kohvik',10,0]],900,0),'')
  const rows=roster([{id:1,x:0,z:0},{id:2,x:300,z:0},{id:3,x:50,z:0}],1,{x:0,z:0},q=>q)
  assert.deepEqual(rows.map(r=>[r.q.id,r.d]),[[3,50],[2,300]])
})
