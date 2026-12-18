// B1455: bug reports about something picked in the game.
import test from 'node:test'
import assert from 'node:assert/strict'
import {clean,describe,preview,bearing,kept,gap,longest} from '../public/bugs-rules.js'
import {bugBook} from '../server/bugs.mjs'
import {bug} from '../server/msg/bug.mjs'

const good={text:'Auto sõidab läbi maja seina',what:'Sõiduk: SUV',room:'city',street:'Raekoja plats',x:623.456,y:14.06,z:121.04,view:[610.123,20.4,140,1.234],build:'dd8f4a5'}

test('the server keeps only the fields shown in the preview, cleaned', () => {
  const r=clean({...good,name:'Anu',id:7,uid:'x',picture:'data:image/png;base64,AAAA'})
  assert.deepEqual(Object.keys(r).sort(),['build','room','street','text','view','what','x','y','z'])
  assert.equal(r.x,623.5);assert.equal(r.z,121);assert.deepEqual(r.view,[610.1,20.4,140,1.23])
  assert.equal(clean({...good,text:'  lühi\n\n'}),null) // too short
  assert.equal(clean({...good,text:'x'.repeat(2000)}).text.length,longest)
  assert.equal(clean({...good,text:'rida\u0000üks\nrida kaks'}).text,'rida üks rida kaks')
  assert.equal(clean({...good,x:NaN}),null);assert.equal(clean({...good,z:'1'}),null);assert.equal(clean(null),null)
  assert.equal(clean({...good,build:'<script>'}).build,'?')
  assert.equal(clean({...good,view:[1,2,'3',4]}).view,undefined)
})

test('the picked thing is named without a player name', () => {
  assert.equal(describe([{name:''},{name:'',walker:true}]),'Jalakäija')
  assert.equal(describe([{name:''},{shell:'SUV'}],{labels:{SUV:'maastur'}}),'Sõiduk: maastur')
  assert.equal(describe([{name:'Anu',player:true}]),'Teine mängija')
  assert.equal(describe([{name:''},{me:true}]),'Sinu tegelane')
  assert.equal(describe([{name:'outline'},{name:''},{me:true}]),'Sinu tegelane') // the outline mesh of one's own figure
  assert.equal(describe([{name:'outline'}],{ground:true}),'Maapind')
  assert.equal(describe([{name:''},{name:'Jõuluturg'}]),'Jõuluturg')
  assert.equal(describe([],{ground:true,road:true}),'Tee')
  assert.equal(describe([],{ground:true}),'Maapind')
  assert.equal(describe([{name:''}],{house:true}),'Maja')
  assert.equal(describe([]),'Objekt')
})

test('the preview names every line that is sent', () => {
  const rows=preview(clean(good))
  assert.deepEqual(rows.map(r=>r[0]),['Kirjeldus','Valitud','Koht','Vaade','Versioon'])
  assert.match(rows[2][1],/Raekoja plats · x 623\.5, z 121, kõrgus 14\.1/)
  assert.match(rows[3][1],/suund 70°/)
  assert.equal(rows[4][1],'dd8f4a5')
  assert.equal(bearing(0,-1),0);assert.equal(bearing(1,0),1.57);assert.equal(bearing(0,1),3.14)
})

test('the server keeps the last reports, newest first, one in 15 s from a connection', () => {
  const book=bugBook(':memory:','abc1234'),sent=[],c={}
  const w={bugs:book,send:(s,m)=>sent.push(m)}
  bug.bug({bug:good},{s:1,now:1e12,c,w})
  assert.deepEqual(sent.pop(),{bugged:{ok:true,n:1}})
  bug.bug({bug:good},{s:1,now:1e12+5000,c,w})
  assert.deepEqual(sent.pop(),{bugged:{ok:false,wait:10}})
  bug.bug({bug:{...good,text:'??'}},{s:1,now:1e12+gap,c,w})
  assert.deepEqual(sent.pop(),{bugged:{ok:false}})
  bug.bug({bug:{...good,text:'Teine viga: puu kasvab tee peal'}},{s:1,now:1e12+gap+1,c,w})
  const list=book.list()
  assert.equal(list.length,2);assert.equal(list[0].text,'Teine viga: puu kasvab tee peal');assert.equal(list[1].n,1)
  assert.equal(list[0].server,'abc1234');assert.match(list[0].visit,/^[0-9a-f]{6}$/);assert.equal(list[0].visit,list[1].visit)
  assert.ok(!('name' in list[0])&&!('id' in list[0]))
  for(let i=0;i<kept+5;i++)book.add(clean(good),'v',1e12)
  assert.equal(book.list().length,kept)
  book.close()
})
