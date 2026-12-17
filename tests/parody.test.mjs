import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {parody} from '../server/parody.mjs'
import {business,chains} from '../public/parody-names.js'
import {data,venues,country} from '../server/geo.mjs'
import {stops} from '../public/rail.js'

const read=name=>JSON.parse(gunzipSync(readFileSync(new URL('../server/'+name,import.meta.url))))
const stations=read('stations.json.gz').places,registry=read('places.json.gz')
const near=registry.filter(q=>stops.some(s=>Math.hypot(s.x-q.x,s.z-q.z)<800))
const firms=[...stations,...near].filter(q=>business.includes(q.kind))

test('every business by a station goes by a made-up name',()=>{
  const real=new Set(firms.map(q=>q.name.toLowerCase()))
  assert.ok(firms.length>400)
  for(const q of firms){
    const shown=venues.get('place-'+q.id)
    assert.ok(shown.name&&!real.has(shown.name.toLowerCase()),q.name+' shows as '+shown.name)
    assert.ok(!shown.site&&!shown.url,q.name+' links to the real business')
    assert.deepEqual([shown.x,shown.z,shown.kind,shown.address],[q.x,q.z,q.kind,q.address])
  }
})
test('schools, churches, museums and town halls keep their names',()=>{
  for(const q of [...stations,...near])if(!business.includes(q.kind))assert.equal(venues.get('place-'+q.id).name,q.name)
})
test('a chain keeps its colours and shape everywhere, others have no board of their own',()=>{
  const q=parody({id:1,kind:'pood',name:'Elva Selver'})
  assert.equal(q.name,'Pelver');assert.equal(q.sign[0],'#d8232a')
  assert.equal(parody({id:2,kind:'pood',name:'Juuksur'}).sign,undefined)
  for(const c of chains){assert.match(c.sign[0]+c.sign[1],/^(#[0-9a-f]{6}){2}$/);assert.ok(['box','round','disc'].includes(c.sign[2]));assert.ok(!c.match.test(c.name),c.name)}
})
test('an unlisted business gets a spare name by a station and keeps its own elsewhere',()=>{
  const q={id:-7,kind:'pood',name:'Uus Tundmatu Pood'}
  assert.notEqual(parody(q).name,q.name);assert.equal(parody(q,true),q)
})
test('neither the tiles nor the trip search carry the real names',async()=>{
  const tile=await data('tile',390,384),names=JSON.parse(gunzipSync(country)).places.map(p=>p[0])
  assert.ok(tile.places.length);assert.ok(tile.places.every(q=>!business.includes(q.kind)||venues.get('place-'+q.id).name===q.name))
  for(const n of ['Swedbank','Hesburger','Lidl','Balti Jaama turg'])assert.ok(!names.includes(n),n)
  assert.ok(names.includes('Sveta Pank')&&names.includes('Hessburks'))
})
