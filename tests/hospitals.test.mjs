import test from 'node:test'
import assert from 'node:assert/strict'
import {hospitals,nearest,wake} from '../public/hospital-rules.js'
import {hospital} from '../public/city.js'
import {spots} from '../public/spots.js'
import {project} from '../public/projection.js'

const find=name=>hospitals.find(h=>h.name.startsWith(name))
const at=(lon,lat)=>project([lon,lat])

test('B1079: a death goes to the nearest hospital, the Kalamaja clinic first in the list',()=>{
  assert.equal(hospitals[0].x,hospital.x);assert.equal(hospitals[0].a,hospital.a)
  // Kalamaja is nearest to the office.
  assert.deepEqual(wake(nearest(0,0)),{x:hospital.x,z:hospital.z,a:hospital.a,y:hospital.y})
  assert.equal(nearest(...at(24.7037,59.3990)).name,'Põhja-Eesti Regionaalhaigla') // Mustamäe
  assert.equal(nearest(...at(24.758,59.428)).name,'Ida-Tallinna Keskhaigla') // Ravi tn
  assert.equal(nearest(...at(26.70,58.371)).name,'Tartu Ülikooli Kliinikum') // Toomemägi, beside it
  assert.equal(nearest(...at(28.19,59.375)).name,'Narva haigla')
  // Nothing sensible to measure from: the old behaviour.
  assert.equal(nearest(NaN,0),hospitals[0])
})
test('B1079: inside Tallinn a Tallinn hospital wins over a nearer one over the border',()=>{
  const list=[{name:'A',city:'Tallinn',x:9000,z:0},{name:'B',city:'Maardu',x:10950,z:0}]
  assert.equal(nearest(10900,0,list).name,'A');assert.equal(nearest(11500,0,list).name,'B')
})
test('B1079: every hospital wakes the player a few metres out of its door, facing away, and is on the map',()=>{
  for(const h of hospitals){
    const d=Math.hypot(h.x-h.door.x,h.z-h.door.z);assert.ok(d>2&&d<3,h.name)
    // The heading a looks along (-sin a, -cos a), which points from the door to the spot.
    assert.ok(-Math.sin(h.a)*(h.x-h.door.x)-Math.cos(h.a)*(h.z-h.door.z)>2,h.name)
  }
  const map=spots([]).filter(s=>s.kind==='hospital')
  assert.equal(map.length,hospitals.length);assert.ok(map.some(s=>s.name==='Tartu Ülikooli Kliinikum'))
  assert.ok(find('Tallinna Lastehaigla')&&find('Lääne-Tallinna'))
})
test('B1306: health centres and the hospitals of the newly covered towns are respawn points too',()=>{
  // Tartu centre is nearer the Raatuse centre than the Kliinikum, Mustamäe's west end its own centre.
  assert.equal(nearest(...at(26.72,58.378)).name,'Raatuse Tervisekeskus')
  assert.equal(nearest(...at(24.665,59.401)).name,'Mustamäe Tervisekeskus')
  for(const [lon,lat,name] of [[24.50,58.385,'Pärnu'],[25.557,58.886,'Järvamaa haigla'],[22.48,58.25,'Kuressaare haigla'],[23.54,58.94,'Läänemaa haigla'],[27.0,57.84,'Võru Tervisekeskus']])
    assert.ok(nearest(...at(lon,lat)).name.startsWith(name),name)
  const centres=hospitals.filter(h=>h.kind==='centre')
  assert.ok(centres.length>=12&&hospitals.every(h=>h.kind==='centre'||h.kind==='hospital'))
  // A centre is never a second door on a hospital's house.
  for(const c of centres)for(const h of hospitals.filter(h=>h.kind==='hospital'))assert.ok(Math.hypot(c.x-h.x,c.z-h.z)>100,c.name+' / '+h.name)
  // The Viimsi centre is inside Tallinn's reach, Saku's outside it.
  assert.equal(find('Karulaugu').city,'Tallinn');assert.equal(find('Saku').city,'Saku')
})
