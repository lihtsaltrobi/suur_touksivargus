// B2442: the phone's home screen has at most twelve tiles, and every app's page is in one of them.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {MOST,groups,groupOf,appsOf,strips,landing,beside,wayTo} from '../public/phone-groups-rules.js'
import {icons} from '../public/phone-ui.js'
import {books} from '../public/nature-rules.js'
import {brands} from '../public/delivery-brands.js'

const dir=new URL('../public/',import.meta.url),all=()=>true
const made=()=>{
  const out=new Set(['messages'])
  for(const f of readdirSync(dir).filter(f=>f.endsWith('.js')&&f!=='phone.js'))for(const m of readFileSync(new URL(f,dir),'utf8').matchAll(/phoneApp\.addApp\('([^']+)'(\+)?/g))if(!m[2])out.add(m[1])
  for(const k in books)out.add(k)
  for(const k in brands)out.add('food-'+k)
  return [...out]
}
test('at most twelve tiles, an app in one group only, each tile with an icon',()=>{
  assert.ok(groups.length<=MOST)
  const l=groups.flatMap(appsOf);assert.equal(new Set(l).size,l.length);assert.equal(new Set(groups.map(g=>g.id)).size,groups.length)
  for(const g of groups)assert.ok(icons[g.icon||appsOf(g)[0]],g.id)
})
test('every app the game puts on the phone has its place, and no place is for an app that is not there',()=>{
  const l=made();assert.ok(l.length>25)
  for(const a of l)assert.ok(groupOf(a),a+' has no place in phone-groups-rules.js')
  for(const a of groups.flatMap(appsOf))assert.ok(l.includes(a),a+' is not an app')
})
test('every page is at most three presses from the home screen: the tile, the strip, the book',()=>{
  for(const a of groups.flatMap(appsOf)){
    const g=groupOf(a);let at=landing(g,all,()=>0),n=1
    while(at!==a&&n<4){const row=strips(at,all).find(r=>r.some(q=>q.name===a))||strips(at,all)[0];at=row.find(q=>q.name===a||q.all.includes(a)).name;n++}
    assert.equal(at,a);assert.ok(n<=3,a+' takes '+n)
  }
})
test('a page that is not there leaves the strip; one page alone has none',()=>{
  const on=n=>!['otsitav','maine'].includes(n)
  assert.ok(!strips('mina',on)[0].some(q=>['otsitav','maine'].includes(q.name)))
  assert.deepEqual(strips('taxi',all),[]);assert.deepEqual(strips('unknown',all),[])
  assert.equal(strips('beast',all).length,2);assert.deepEqual(strips('beast',all)[1].map(q=>q.on),[false,true,false,false,false])
  assert.equal(strips('bird',n=>n!=='beast'&&n!=='fish'&&n!=='wreck'&&n!=='sight').length,1)
})
test('a tile opens what is new, LB and RB go round its pages',()=>{
  const g=groupOf('news');assert.equal(landing(g,all,()=>0),'news');assert.equal(landing(g,all,n=>n==='alerts'?2:0),'alerts')
  assert.equal(landing(g,()=>false,()=>0),null)
  assert.equal(beside('news',1,all),'events');assert.equal(beside('news',-1,all),'election');assert.equal(beside('taxi',1,all),'taxi')
  assert.equal(wayTo('kulud'),'Pank › Kulud');assert.equal(wayTo('taxi'),'Takso')
})
