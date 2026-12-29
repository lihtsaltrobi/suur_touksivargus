// B2224: the vehicle's name when one gets in (public/ride-name.js, ride-name-rules.js) and what the key's sign says before it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {rideName,takeLabel,names,AGAIN} from '../public/ride-name-rules.js'
import {vehicles} from '../public/motion.js'
import {cars} from '../public/parody-names.js'
import {rare,rareId} from '../public/jasper-rules.js'

test('every vehicle has a name and a kind, and its sign is short Estonian without the name',()=>{
  for(const type of Object.keys(vehicles)){
    const n=rideName({type}),label=takeLabel({type})
    assert.ok(n?.title&&n.line,type)
    assert.match(label,/^(Istu|Võta) /,type);assert.ok(label.length<=24,label)
    if(cars[type])assert.ok(!label.includes(cars[type]),label)
  }
  assert.deepEqual(rideName({type:'Bolt'}),{title:'Bolt',line:'Tõukeratas'})
  assert.equal(rideName({type:''}),null)
  const key=Object.keys(rare)[0]
  assert.equal(rideName({type:rare[key].type,id:rareId(key)}).title,rare[key].name)
})
test('what is worth knowing before one gets in stays on the sign, and whose it is in the name',()=>{
  assert.equal(takeLabel({type:'Car',taxi:true}),'Istu taksosse · L taksotöö')
  assert.equal(takeLabel({type:'Van',police:true}),'Istu politseiautosse')
  assert.equal(takeLabel({type:'Car',mupo:1}),'Istu MUPO autosse')
  assert.equal(takeLabel({type:'SUV'},{boss:true}),'Võta ülemuse auto')
  assert.equal(rideName({type:'Car',patrol:true}).line,'Politseiauto')
  assert.equal(rideName({type:'Car',cab:true,color:0}).line,'Takso')
})
test('the name comes once: not again out of and back into the same one, but for another',()=>{
  const f=names()
  assert.equal(f('a',0),true);assert.equal(f('a',1),false)
  assert.equal(f('',2),false);assert.equal(f('a',4),false)
  assert.equal(f('b',6),true);assert.equal(f('',7),false)
  assert.equal(f('a',6+AGAIN+1),true)
})
test('no English is left on the street\'s vehicle signs',()=>{
  assert.doesNotMatch(readFileSync(new URL('../public/rides.js',import.meta.url),'utf8'),/ask\([^\n]*'(?:Drive|Steal|Repair|Ride|Place|Pick)/)
})
