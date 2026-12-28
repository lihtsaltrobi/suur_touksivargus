// B2126: the cars drive like the real ones they stand for, their corners are those of B2000, and the list of the next fifty stays
// ready to become rows.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {vehicles} from '../public/motion.js'
import {rows,complete,carTypes} from '../public/car-types.js'
import {cars as names} from '../public/parody-names.js'
import {checkRows} from '../tools/check-cars.mjs'
import {faults,lend,realOf,waiting} from '../tools/car-stats.mjs'
import {bend,corner} from '../dev/handling-bench.mjs'
import {list,tickets,rowOf,markdown} from '../docs/car-list.mjs'

test('every car needs the time to 100, reaches the speed and stops in the way of the real one, within a tenth',()=>{
  for(const type of carTypes){assert.ok(realOf(type),type+' has no real car in tools/car-real.mjs or docs/car-list.mjs');assert.deepEqual(faults(type,realOf(type)),[],type)}
})
test('the corners are as they were before the engines and the brakes were put right (B2000)',()=>{
  // dev/handling-bench.mjs before the change: g of a steady bend at 80 km/h, full lock; km/h of a street corner of 12 m.
  const was={Car:[1.12,42],Sport:[1.32,48],Coupe:[1.15,45],Crossover:[1.11,41],SUV:[1.03,40],Estate:[1,40],Wagon:[1.01,40],Saloon:[1.09,42],Pemm:[1.04,41],Laada:[.9,37],Aukude:[1.18,43],Toidujota:[1.04,40],Tosla:[1.07,42],Hiiluks:[.99,39],Fantoom:[1.03,39]}
  for(const [type,[g,kmh]] of Object.entries(was)){const now=bend(type,80).g;assert.ok(Math.abs(now-g)<.02,type+' '+now+' instead of '+g);assert.equal(corner(type,12),kmh,type)}
})
test('the next fifty: ten a ticket, each a whole row under a made-up name',()=>{
  assert.equal(list.length,50);for(const t of Object.keys(tickets))assert.equal(list.filter(c=>c.ticket===t).length,10,t)
  const made=list.map(rowOf),next=waiting().map(rowOf),makes=[...next.map(r=>r.make),...Object.values(names)]
  assert.deepEqual(checkRows([...rows,...next]),[]);assert.deepEqual(checkRows(made),[]);assert.equal(new Set(makes).size,makes.length,'two cars of one name')
  const brands=/volkswagen|\bvw\b|bmw|toyota|audi|\bford\b|mercedes|benz|opel|honda|renault|nissan|škoda|skoda|\bkia\b|volvo|subaru|lada|vaz|moskv|gaz\b|mitsubishi|tesla|porsche|mazda|lexus|citro|uaz|smart|\bmini\b|dacia/i
  for(const [i,r] of made.entries()){
    assert.ok(!brands.test(r.make+' '+r.line),r.make);assert.ok(list[i].from.length&&list[i].from.every(u=>u.startsWith('https://')),r.type+' has no source')
    assert.ok(r.paints.length<=5&&r.lives.length&&r.many>=1&&r.many<=5,r.type);assert.ok(!r.lives.some(p=>!['centre','suburb','flats','rich','small','country'].includes(p)),r.type)
    JSON.stringify(complete(r),(k,v)=>{assert.ok(typeof v!=='number'||Number.isFinite(v),r.type+' '+k);return v})
  }
})
test('the next fifty drive like the real ones too',()=>{
  lend(waiting().map(rowOf),types=>{for(const t of types)assert.deepEqual(faults(t,realOf(t)),[],t)});for(const c of waiting())assert.ok(!vehicles[c.type])
})
test('docs/car-list.md is what docs/car-list.mjs writes',()=>assert.equal(readFileSync(new URL('../docs/car-list.md',import.meta.url),'utf8').replace(/\r/g,''),markdown()))
