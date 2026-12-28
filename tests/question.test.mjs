// B1967: questions and choices that happen in the world instead of on a card.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {formOf,words,named,costs,begin,press,step,leash,place,quick,longest} from '../public/question-rules.js'
import {meant,press as pressOn,roomy,rowsOf,spread,settings} from '../public/laid-out-rules.js'
const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const rows=(...l)=>l.map(q=>typeof q==='string'?{label:q,off:false}:q)

test('who asks is the nearest figure whose name stands in the title',()=>{
  const list=[{name:'Enn',x:4,z:0},{name:'Enn',x:2,z:0},{name:'Kaarel',x:1,z:0},{name:'Al',x:0,z:0}],me={x:0,z:0}
  assert.equal(named('Enn · taara',list,me),list[1]);assert.equal(named('Kaarel ja Andrus · Kaarsild',list,me),list[2])
  assert.equal(named('Ennustaja',list,me),null,'a word, not a piece of one')
  assert.equal(named('Turg · Kaarel',list,me),null,'only before the first dot')
  assert.equal(named('Enn',[{name:'Enn',x:9,z:0}],me),null,'too far off');assert.equal(named('Alma äri',list,me),null)
})
test('the words said lose their quotes and the name',()=>{
  assert.equal(words('„Tere!“','Enn'),'Tere!');assert.equal(words('Enn: „Tere!"','Enn'),'Tere!');assert.equal(words('Ta ütleb „tere“ ja läheb.'),'Ta ütleb „tere“ ja läheb.')
  assert.equal(formOf('a'.repeat(longest)),'bubble');assert.equal(formOf('a'.repeat(longest+1)),'long');assert.equal(formOf('a',{tale:true}),'long')
})
test('numbers, E and the arrows answer; a careless E neither pays nor answers what came by itself',()=>{
  const s=begin(rows('Jah','Ei'),0);assert.equal(s.on,0)
  assert.deepEqual(press(s,'KeyE',100),{},'the E that opened it');assert.deepEqual(press(s,'KeyE',quick.asked),{take:0});assert.deepEqual(press(s,'Digit2',500),{take:1});assert.deepEqual(press(s,'Digit3',500),{})
  assert.deepEqual(press(s,'ArrowDown',500),{on:1});assert.deepEqual(press(s,'KeyW',500),{walk:true});assert.deepEqual(press(s,'KeyX',0),{shut:true})
  const paid=begin(rows('Osta · €5','Ei'),0);assert.equal(paid.on,-1);assert.deepEqual(press(paid,'KeyE',500),{on:0},'the first E only marks');paid.on=0;assert.deepEqual(press(paid,'KeyE',600),{take:0})
  const sudden=begin(rows('Olgu','Ei'),0,{sudden:true});assert.equal(sudden.on,-1);assert.deepEqual(press(sudden,'Digit1',quick.sudden-1),{});assert.deepEqual(press(sudden,'Digit1',quick.sudden),{take:0})
  const off=begin([{label:'Osta',off:true},{label:'Ei',off:false}],0);assert.equal(off.on,1);assert.deepEqual(press(off,'Digit1',500),{},'what cannot be had is not taken');assert.equal(step(off,1),1)
})
test('a price is known from a pay',()=>{for(const t of ['Osta · €5','Maksan · €11'])assert.ok(costs(t),t);for(const t of ['Aitäh · +€20','Teen ära, saad €20','Tasu €10','Head aega'])assert.ok(!costs(t),t)})
test('walking off ends it, the bubble stays on the screen',()=>{
  assert.equal(leash(1),6.5);assert.equal(leash(4),8)
  const v={w:390,top:56,bottom:500},b={w:300,h:90};for(const q of [{x:-50,y:10,front:true},{x:900,y:900,front:true},{x:10,y:10,front:false}]){const r=place(q,b,v);assert.ok(r.x-150>=0&&r.x+150<=390&&r.y-90>=56&&r.y<=500,JSON.stringify(r))}
})
test('of things laid out the one in front is meant, by a step as by a turn',()=>{
  const at=spread(9,-2,.95,.42),list=at.map((x,id)=>({id,x,z:-3.28}))
  assert.ok(at[0]>=-2.001&&at.at(-1)<=.951);assert.deepEqual(spread(1,0,2),[1])
  for(const o of list)assert.equal(meant(list,{x:o.x,z:-2,fx:0,fz:-1}),o.id)
  const seen=new Set();for(let a=-1;a<=1;a+=.02)seen.add(meant(list,{x:-.5,z:-1.9,fx:Math.sin(a),fz:-Math.cos(a)}));assert.ok(seen.size>=6,'by turning: '+seen.size)
  const mid=(at[3]+at[4])/2;assert.equal(meant(list,{x:mid-.02,z:-2,fx:0,fz:-1},4),4,'it does not flicker');assert.equal(meant([],{x:0,z:0,fx:0,fz:1}),null)
})
test('what costs is paid by the second E on the same thing, in time',()=>{
  const o={id:'a',costs:true},s={id:'a',at:0,armed:0}
  assert.equal(pressOn(o,s,100),'arm');s.armed=100;assert.equal(pressOn(o,s,150),'arm','a double press');assert.equal(pressOn(o,s,100+settings.fresh),'take');assert.equal(pressOn(o,s,100+settings.arm),'arm','too late')
  assert.equal(pressOn({id:'b',costs:true},s,600),'arm','another thing');assert.equal(pressOn({id:'a'},s,0),'take');assert.equal(pressOn({id:'a',off:true},s,600),'none');assert.equal(pressOn(null,s,0),'none')
})
test('B1972: a bubble keeps out of the corners where the name of the game and the money stand',()=>{
  const v={w:1100,top:4,bottom:500,corners:[{left:20,right:270,bottom:125},{left:900,right:1080,bottom:160}]},b={w:300,h:90}
  assert.ok(place({x:200,y:40,front:true},b,v).y-90>=125);assert.ok(place({x:1000,y:40,front:true},b,v).y-90>=160)
  const r=place({x:350,y:150,front:true},b,v);assert.ok(r.x-150>=270&&r.y===150&&!r.off,'aside when that is enough')
  assert.ok(place({x:585,y:100,front:true},b,v).y<=110,'free in the middle')
})
test('B1972: the names of a full counter stand in rows, and only what has no room is a dot',()=>{
  const l=Array.from({length:8},(_,i)=>({id:i,x:i*70,w:120})),r=rowsOf(l,3)
  assert.equal(r.size,8);for(const a of l)for(const b of l)if(a.id<b.id&&r.get(a.id)===r.get(b.id))assert.ok(b.x-a.x>=126)
  assert.deepEqual([...rowsOf(l.map(q=>({...q,x:q.x*2})),3).values()].filter(Boolean),[],'one row when it is enough')
  assert.ok(rowsOf(l.map(q=>({...q,x:q.x/4})),3).size<8)
})
test('names that have no room become dots',()=>{const k=roomy([{id:1,x:0,w:50},{id:2,x:40,w:50},{id:3,x:100,w:50}],1);assert.deepEqual([...k],[1,3])})
test('every question goes through ui.choose, and the legs only stop for a dialog',()=>{
  const h=src('hud.js');assert.ok(h.includes('get modal')&&h.includes('get still'));for(const f of ['input.js','movement.js','gamepad.js','boats.js','buswalk.js','heli.js','jetpack.js','plane.js'])assert.ok(src(f).includes('ui.still'),f)
  assert.ok(src('crew-hideout.js').includes('offer(')&&!src('crew-hideout.js').includes('ui.choose'))
})
test('docs/choices.md lists every module that asks',async()=>{
  const {readdirSync}=await import('node:fs'),doc=readFileSync(new URL('../docs/choices.md',import.meta.url),'utf8'),dir=new URL('../public/',import.meta.url)
  const files=[...readdirSync(dir).filter(f=>f.endsWith('.js')),...readdirSync(new URL('plugins/',dir)).map(d=>'plugins/'+d+'/index.js')]
  const missing=files.filter(f=>{let s;try{s=src(f)}catch{return false}return /\bui\.choose\(|(?<!^)\boffer_?\('/m.test(s)&&!doc.includes('`'+f.replace(/(\/index)?\.js$/,'')+'`')})
  assert.deepEqual(missing.filter(f=>f!=='hud.js'),[],'add the new question to the table')
})
test('B1972: the wares of a shop of the map stand on its counter, clear of the register',async()=>{
  const {types,layout,wareRow,sizes}=await import('../public/shop-room-rules.js'),{wares}=await import('../public/shop-rules.js')
  for(const key in types){
    const id=types[key].wares||key;if(!wares[id])continue
    for(const size of types[key].sizes||sizes){
      const l=layout(key,size),r=wareRow(l),n=wares[id].menu.length,at=spread(n,r.row.from,r.row.to,r.row.most),c=l.pieces.find(q=>q.x===r.x&&q.z===r.z),wide=Math.max(c.w,c.d)
      assert.ok(at[0]>=-wide/2+.7&&at.at(-1)<=wide/2-.1,key+' on the counter');assert.ok(n<2||at[1]-at[0]>=.18,key+' '+(at[1]-at[0]))
      assert.ok(r.row.z<Math.min(c.w,c.d)/2,key+' not over the edge')
    }
  }
})
test('B1972: Tabeli-Tiiu asks at the standup, and the talk in a club comes before the dance',()=>{
  assert.match(src('standup.js'),/ui\.choose\(people\.T\.name.*who:actorOf\('T'\)/);assert.match(src('activities.js'),/if\(G\.action\)return ''/)
})
test('B1983: a finger on a thing means the nearest one, the goods before the seller above them, and its neighbours get their names',async()=>{
  const {under,rowsOf}=await import('../public/laid-out-rules.js'),l=[{id:'a',x:100,y:300},{id:'b',x:140,y:300},{id:'c',x:180,y:300}]
  assert.equal(under(l,145,310,40),'b');assert.equal(under(l,300,300,40),null);assert.equal(under(l,185,900),'c');assert.equal(under([],1,1),null);assert.equal(under([...l,{id:'seller',x:140,y:240}],140,305),'b')
  const many=Array.from({length:9},(_,i)=>({id:i,x:i*30,w:110}));for(const at of [1,4,7]){const r=rowsOf(many.filter(b=>b.id!==at),at*30,2);assert.ok(r.has(at-1)&&r.has(at+1),'beside '+at)}
})
