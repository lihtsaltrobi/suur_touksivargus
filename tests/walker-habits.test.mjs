// B1176 (M108): passers-by with habits of their own stop now and then by the shared clock: a phone, a window, a look.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {habit,kinds,shown,pose,into,turn,ease} from '../public/walker-habits-rules.js'
import {rested,resting} from '../public/animal-ways-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1176 about six in ten walkers have a habit, the same for the same walker', () => {
  const c={none:0,phone:0,window:0,look:0}
  for(let i=0;i<1000;i++){const h=habit('-3000,2700,'+i);c[h?.kind||'none']++
    if(h){const k=kinds[h.kind];assert.ok(h.every>=k.every[0]&&h.every<=k.every[1]&&h.rest>=k.rest[0]&&h.rest<=k.rest[1]&&h.every>h.rest)}}
  assert.ok(c.none>320&&c.none<480,JSON.stringify(c));for(const k of ['phone','window','look'])assert.ok(c[k]>120,k)
  assert.deepEqual(habit('5,6,7'),habit('5,6,7'))
})

test('B1176 a stop is at the same moments as the rests it shares the clock of', () => {
  const h=habit('-3000,2700,3')||habit('-3000,2700,4')
  for(let t=1.7e9;t<1.7e9+200;t+=.13)assert.equal(into(t,h)>=0,resting(t,h))
  assert.equal(into(1,null),-1)
})

test('B1176 roles with their hands full only look round; the window turn eases in and out', () => {
  assert.equal(shown('phone','shopper'),'look');assert.equal(shown('phone','commuter'),'phone');assert.equal(shown('phone',undefined),'phone')
  assert.equal(shown('window','dogwalker'),'look');assert.equal(shown('window','parent'),'look');assert.equal(shown('window','shopper'),'window')
  assert.equal(shown('look','jogger'),'look')
  const w={rest:4}
  assert.equal(turn('window',1,0,w),-0);assert.equal(turn('window',1,2,w),-1.25);assert.equal(turn('window',-1,2,w),1.25)
  assert.ok(Math.abs(turn('window',1,ease/2,w))<1.25&&Math.abs(turn('window',1,4-ease/2,w))<1.25)
  assert.equal(turn('look',1,2,w),0);assert.equal(turn('window',1,-1,w),0)
})

test('B1176 the phone comes up in the left hand before the chest, the head bent', () => {
  const r=()=>({rotation:{x:0,y:0,z:0,set(a,b,c){this.x=a;this.y=b;this.z=c}}})
  const j={arms:[r(),r()],forearms:[r(),r()],body:r()}
  pose('phone',j,0)
  assert.ok(j.arms[0].rotation.x>0&&j.forearms[0].rotation.x>1,'a limb\'s + is forward');assert.equal(j.arms[1].rotation.x,0,'the right keeps its bag')
  assert.ok(j.body.rotation.x<0,'a torso\'s - is forward')
})

test('B1176 a stop that comes with another hold is not taken twice: the clock never runs back', () => {
  const h={every:20,rest:5,at:.3},t0=1.7e9
  let held=0,last=null,prev=-Infinity
  for(let t=t0;t<t0+60;t+=.05){
    let left=last!==null?rested(t,h)-rested(last,h):0
    if(last!==null&&t>t0+10&&t<t0+20){held+=t-last-left;left=0} // a player in the way, over a stop
    last=t
    const clock=t-held-rested(t,h)
    assert.ok(clock>=prev-1e-6);prev=clock
  }
})

test('B1176 road-art.js stops walkers by their habit in the clock, the route and every hold', () => {
  const r=read('road-art.js')
  for(const s of ['route:time=>path?path.at(time-held-restedFor(time,habit)+hurry*outside.shift+offset/speed)','const clock=T-held-restedFor(T,habit)+hurry*outside.shift',
    '{const c=time-held-restedFor(time,habit)+hurry*outside.shift+offset/speed','px,pz)){held+=time-last-restLeft;restLeft=0}','last!==null){held+=time-last-restLeft;restLeft=0} // B1190',
    'else if(fright.look){held+=gap-restLeft;restLeft=0}','held+=(fright.back?(1+r)*gap:(1-r)*gap)-restLeft;restLeft=0',
    "const pausing=walk&&!fright&&!rec.talking&&!still&&!rec.kerb?restInto(time,habit):-1,doing=pausing>=0?habitShown(habit.kind,rec.role):null",
    'if(posed&&doing)habitPose(doing,actor.userData.joints,time)'])assert.ok(r.includes(s),s)
  assert.ok(!/(const|let|function)\s+(walkerHabit|habitShown|habitPose|restInto|habitTurn)\b|[,{]\s*(walkerHabit|habitShown|habitPose|restInto|habitTurn)\s*=/.test(r),'not shadowed')
})
