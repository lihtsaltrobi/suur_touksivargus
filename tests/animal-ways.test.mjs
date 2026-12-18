// B1186 (M119): each street animal has its own pace, boldness and habit of stopping; rests go by the shared clock.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ways,rested,resting,habits} from '../public/animal-ways-rules.js'
import {kinds} from '../public/animals.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1186 every street animal kind has ways of its own, the same for the same seed', () => {
  for(const k of Object.keys(kinds)){
    assert.ok(habits[k],k)
    for(let s=0;s<40;s+=.7){
      const w=ways(k,s)
      assert.ok(w.pace>=.8&&w.pace<=1.2&&w.bold>=.6&&w.bold<=1.5&&w.every>w.rest&&w.rest>0,JSON.stringify(w))
    }
    assert.deepEqual(ways(k,12.3),ways(k,12.3))
  }
  assert.notEqual(ways('cat',4).pace,ways('cat',4.03).pace,'tiles mixed into the seed give others')
  assert.equal(ways('pigeon',1),null)
})

test('B1186 rests take their share of the time, and the trail\'s clock stands still in them only', () => {
  for(const [k,s] of [['cat',3],['squirrel',8],['hare',1],['dog',5]]){
    const w=ways(k,s),t0=1.7e9
    let n=0,prev=t0-rested(t0,w)
    for(let t=t0;t<t0+600;t+=.05){
      const clock=t-rested(t,w)
      assert.ok(clock>=prev-1e-6,'never back');if(resting(t,w)){n++;if(resting(t-.05,w))assert.ok(clock-prev<1e-5,'still while resting')}
      prev=clock
    }
    assert.ok(Math.abs(n/12000-w.rest/w.every)<.03,k)
  }
})

test('B1186 a petting in a rest does not stand the clock still twice', () => {
  const w=ways('cat',3),t0=1.7e9,until=t0+40
  let held=0,last=null,prev=-Infinity
  for(let t=t0;t<t0+60;t+=.05){
    if(last!==null){const e=Math.min(t,until),s=last;if(e>s)held+=Math.max(0,e-s-(rested(e,w)-rested(s,w)))}
    last=t
    const clock=t-held-rested(t,w)
    assert.ok(clock>=prev-1e-6);prev=clock
  }
})

test('B1186 road-art.js uses the ways; the models sit, stand up or sniff; shy ones take fright from further off', () => {
  const r=read('road-art.js')
  assert.ok(r.includes("import {ways as animalWays,rested as restedFor,resting as restingNow} from './animal-ways-rules.js'"))
  assert.ok(!/(const|let|function)\s+(animalWays|restedFor|restingNow)\b|[,{]\s*(animalWays|restedFor|restingNow)\s*=/.test(r),'not shadowed')
  assert.ok(r.includes("pace=kinds[kind].speed*(manner?.pace??1)")&&r.includes("pet.rotation.order='YXZ'"))
  assert.ok(r.includes('const clock=time-friend.held-restedFor(time,manner)+friend.shift')&&r.includes('if(dozing&&pet.userData.rest)pet.userData.rest(time)'))
  assert.equal((read('animals.js').match(/\n  rest\(t\)\{/g)||[]).length,2)
  assert.equal((read('animal-fear.js').match(/\*\(f\.ways\?\.bold\?\?1\)/g)||[]).length,2)
})
