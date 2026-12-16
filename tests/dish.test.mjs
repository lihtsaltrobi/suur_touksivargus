import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import {dish,statue,serve,bite,quips} from '../public/dish.js'
import {project,data} from '../server/geo.mjs'
import {spot} from '../public/venues.js'
import {inside,distance} from '../public/city.js'
import {covers} from '../public/fuel.js'
import {inBay} from '../public/sea.js'

test('the giant plate stands on open ground in the middle of Vabaduse väljak',async()=>{
  const {x,z,r}=statue,[vx,vz]=project([24.7437,59.4334])
  assert.ok(Math.hypot(x-vx,z-vz)<15,'on Vabaduse väljak')
  const t=await data('tile',Math.round(x/300),Math.round(z/300))
  t.x=Math.round(x/300)*300;t.z=Math.round(z/300)*300
  assert.ok(!inBay(t,x,z))
  const box=b=>({line:b.line,minX:-Infinity,maxX:Infinity,minZ:-Infinity,maxZ:Infinity})
  // The plinth and a walk around it stay clear of buildings, roads, tracks, stops and pumps.
  for(const b of t.blocks||[])assert.ok(!inside(box(b),x,z,r+3),'in a building')
  for(const w of t.ways)if(w.width>=4)assert.ok(distance(w.line,x,z)>w.width/2+r+2,'on '+(w.name||'a road'))
  for(const l of [...t.trams||[],...t.rails||[]])assert.ok(distance(l,x,z)>r+6,'on a track')
  for(const s of t.stops||[])assert.ok(Math.hypot(s[0]-x,s[1]-z)>r+10,'at stop '+s[2])
  for(const f of t.fuel||[])assert.ok(!covers(f,x,z)&&Math.hypot(f[0]-x,f[1]-z)>20)
  assert.ok(t.ways.some(w=>distance(w.line,x,z)<w.width/2+r+12),'reachable from a street or path')
  for(const id of readdirSync(new URL('../public/plugins',import.meta.url))){
    const {manifest}=await import('../public/plugins/'+id+'/index.js'),at=spot(manifest.at)
    if(!manifest.door)assert.ok(Math.hypot(at.x-x,at.z-z)>40,id+' marker too close')
  }
})
test('the dish costs money, heals up to full and refuses an empty wallet',()=>{
  const stats={money:20,health:50}
  const a=serve(stats,0)
  assert.ok(a.ok&&a.text.includes(dish.name)&&a.text.includes(quips[0]))
  assert.deepEqual(stats,{money:20-dish.price,health:50+dish.heal})
  serve(stats,.99);assert.equal(stats.health,100)
  const poor={money:dish.price-1,health:10},b=serve(poor)
  assert.ok(!b.ok);assert.deepEqual(poor,{money:dish.price-1,health:10})
  assert.ok(dish.price>=5&&dish.price<=12&&dish.heal>0)
})
test('eating raises the fork three times and puts it down at the end',()=>{
  assert.equal(bite(-1),0);assert.equal(bite(dish.seconds),0);assert.equal(bite(0),0)
  let peaks=0,last=0,up=false
  for(let a=0;a<dish.seconds;a+=.01){
    const b=bite(a);assert.ok(b>=0&&b<=1)
    if(b>.95&&!up){peaks++;up=true}
    if(b<.2)up=false
    last=b
  }
  assert.equal(peaks,3);assert.ok(last<.1)
})
