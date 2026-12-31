// B1300: smoke and fire from damaged vehicles (blaze-rules.js, blaze.js, puffs-rules.js kinds and wind).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {burn,fireLife,fumes,motor,engine,breeze,near} from '../public/blaze-rules.js'
import {kinds,step} from '../public/puffs-rules.js'

const rate=(list,kind)=>list.find(([k])=>k===kind)?.[1]||0

test('a damaged engine steams, then smokes; a wreck burns, then smoulders thinner and thinner', () => {
  assert.deepEqual(fumes(0),[]);assert.deepEqual(fumes(1).map(([k])=>k),['steam']);assert.deepEqual(fumes(2.5).map(([k])=>k),['fume'])
  assert.ok(rate(fumes(2),'fume')>rate(fumes(1),'steam'))
  const lit=fumes(3,.5),full=fumes(3,10),dying=fumes(3,burn-2)
  assert.ok(rate(lit,'flame')<rate(full,'flame')&&rate(dying,'flame')<rate(full,'flame'),'takes hold, then dies down')
  assert.ok(rate(full,'soot')>rate(fumes(3,burn+10),'soot'));assert.equal(rate(fumes(3,burn+10),'flame'),0)
  assert.ok(rate(fumes(3,burn+30),'soot')>rate(fumes(3,burn+300),'soot'));assert.ok(rate(fumes(3,burn+3000),'soot')>=.8)
  assert.deepEqual(fumes(3,null),[['soot',.8]],'a wreck from before the player came by only smoulders')
  assert.equal(fireLife(0),burn);assert.equal(fireLife(1),burn/2);assert.ok(rate(fumes(3,30,fireLife(1)),'flame')===0,'rain puts it out sooner')
})

test('engines only, and the smoke comes from under the bonnet', () => {
  for(const t of ['Car','Sport','SUV','Van','Truck','Moto','Quad'])assert.ok(motor(t),t)
  for(const t of ['Bike','Bolt','Cargo','Skate','Solo','Nope'])assert.ok(!motor(t),t)
  const car=engine('Car'),truck=engine('Truck');assert.ok(car.ahead>1&&car.ahead<1.6&&car.up>.7&&car.up<1.1);assert.ok(truck.ahead>3&&truck.up>1.5)
  assert.ok(near({x:0,z:0},{x:3,z:2})&&!near({x:0,z:0},{x:5,z:0}))
})

test('the smoke drifts with the wind; the wheel puffs that do not drift stay as they were', () => {
  const [wx,wz]=breeze(1,0,0),[sx,sz]=breeze(2,0,0);assert.ok(wx>0&&wz>0&&wx>wz*2);assert.ok(Math.abs(sx/wx-2)<1e-9&&Math.abs(sz/wz-2)<1e-9)
  for(const k of ['steam','fume','soot','flame','smoke','dust'])assert.ok(kinds[k].wind,k)
  for(const k of ['snow','spray','slush','mud'])assert.ok(!kinds[k].wind,k)
  assert.ok(kinds.flame.glow&&!kinds.soot.glow)
  const q={kind:'soot',x:0,y:1,z:0,vx:0,vy:1,vz:0,age:0,life:3,scale:1,floor:0,wx:1.5,wz:.5}
  while(step(q,1/60));assert.ok(q.x>2&&q.z>.6&&q.y>3,JSON.stringify(q))
  const still={kind:'spray',x:0,y:1,z:0,vx:1,vy:1,vz:0,age:0,life:.6,scale:1,floor:0}
  while(step(still,1/60));let x=0,vx=1;for(let t=0;t<.6-1e-9;t+=1/60){vx*=Math.exp(-kinds.spray.drag/60);x+=vx/60};assert.ok(Math.abs(still.x-x)<.02,'unchanged without wind')
})

test('every wreck burst but a petrol pump sets one burning, and the module is loaded', () => {
  const wreck=readFileSync(new URL('../public/wreck.js',import.meta.url),'utf8')
  assert.match(wreck,/if\(!big&&!f\)\{kindled\.push\(\{x,y,z,time\}\)/)
  // B2332: a craft that falls burns where it comes to lie, or where it went up if this page can't let it fall.
  assert.equal(readFileSync(new URL('../public/craft-fall.js',import.meta.url),'utf8').match(/kindled\.push\(/g).length,2)
  assert.match(readFileSync(new URL('../public/features.js',import.meta.url),'utf8'),/import '\.\/blaze\.js'/)
})
