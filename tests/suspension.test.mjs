// B1329: the springs and the body of the player's vehicle (suspension-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {sprung,heft,landing,kerb,rattle,lean,creaks,most,gap} from '../public/suspension-rules.js'
import {surfaces} from '../public/road-surface.js'

test('cars, vans, lorries and bikes have springs; a skateboard and skis do not', () => {
  for(const t of ['Car','Van','Truck','Moto','Bolt','Bike','Quad'])assert.ok(sprung(t),t)
  for(const t of ['Skate','Ski','Board','',undefined])assert.ok(!sprung(t),String(t))
  assert.ok(heft('Truck')>heft('Van')&&heft('Van')>heft('Car')&&heft('Car')>=0&&heft('Rig')<=1)
})

test('a landing thumps deeper and louder the harder and heavier; a dip in the road does not; a high fall bottoms out', () => {
  assert.equal(landing(1),null)
  assert.equal(landing(NaN),null)
  const soft=landing(2.5),hard=landing(8),lorry=landing(2.5,1)
  assert.ok(hard.level>soft.level&&hard.hz<soft.hz&&lorry.hz<soft.hz)
  assert.ok(!soft.bottom&&hard.bottom)
  assert.ok(hard.level<=1&&landing(40).level===1)
})

test('a kerb knocks at speed; a hill, a crawl or a warp does not', () => {
  assert.ok(kerb(8,.13,12)>0)
  assert.ok(kerb(-6,-.1,12)>0,'down a kerb')
  assert.equal(kerb(1,.05,30),0,'a steep hill changes the vertical speed slowly')
  assert.equal(kerb(8,.13,.5),0)
  assert.equal(kerb(40,5,12),0)
  assert.ok(kerb(10,.2,15)>kerb(4,.1,4))
})

test('cobbles rattle the body, asphalt does not, and a damaged car rattles more; creaks come once per lean', () => {
  assert.equal(rattle(surfaces.asphalt.shake,20),0)
  assert.ok(rattle(surfaces.sett.shake,15)>rattle(surfaces.gravel.shake,15))
  assert.equal(rattle(surfaces.sett.shake,0),0)
  assert.ok(rattle(surfaces.sett.shake,15,2)>rattle(surfaces.sett.shake,15,0))
  assert.ok(rattle(surfaces.sett.shake,40,9)<=1)
  assert.ok(lean(20,.5,0)>1&&lean(20,.1,0)<1&&lean(10,0,-9)>1&&lean(10,0,9)<1)
  assert.ok(creaks(.8,1.1)&&!creaks(1.1,1.3)&&!creaks(.5,.9))
  assert.ok(most>=2&&most<=4&&gap.creak>gap.knock)
})
