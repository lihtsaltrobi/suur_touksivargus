// B1164 (M096): lock-on to a target (lockon-rules.js), and where the game uses it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {levels,known,reachOf,letGo,cone,pick,next,track,broken,follow,followPitch,pitchTo,flick,flickAt,lookThrough} from '../public/lockon-rules.js'
import {keyOf,B} from '../public/gamepad-rules.js'
import {bindings} from '../public/controls-data.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1164 levels: off, soft and hard, soft unless a known one is kept', () => {
  assert.deepEqual(levels,['off','soft','hard'])
  assert.equal(known('hard'),'hard')
  assert.equal(known('bogus'),'soft')
  assert.equal(known(null),'soft')
})

test('B1164 reach: fists a short way, a gun its range up to 90 m, letting go a little further', () => {
  assert.equal(reachOf(68),68)
  assert.equal(reachOf(200),90)
  assert.equal(reachOf(68,true),15)
  assert.ok(letGo(68)>68)
  assert.ok(cone(3)>cone(60)&&cone(500)>=.3&&cone(1)<=.6)
})

test('B1164 pick: the target nearest the crosshair, a close one before a far one, never behind a wall or out of reach', () => {
  assert.equal(pick([],68),-1)
  assert.equal(pick([{off:.2,d:20},{off:.02,d:20}],68),1,'nearest the crosshair')
  assert.equal(pick([{off:.05,d:60},{off:.05,d:10}],68),1,'close before far')
  assert.equal(pick([{off:0,d:10,seen:false},{off:.1,d:30,seen:true}],68),1,'not behind a wall')
  assert.equal(pick([{off:0,d:80}],68),-1,'out of reach')
  assert.equal(pick([{off:1,d:20}],68),-1,'too far off the crosshair')
  assert.equal(pick([{off:0,d:.5}],68),-1,'not inside oneself')
})

test('B1164 next: a flick goes to the nearest target that way, and nowhere when there is none', () => {
  const list=[{off:-.4,d:20},{off:0,d:20},{off:.3,d:20},{off:.9,d:20},{off:.35,d:20,seen:false}]
  assert.equal(next(list,0,1,68,1),2,'right')
  assert.equal(next(list,0,-1,68,1),0,'left')
  assert.equal(next(list,.9,1,68,3),-1,'nothing further right')
  assert.equal(next([{off:2.5,d:10}],0,1,68),-1,'not behind the player')
})

test('B1164 track: the same object, else the same player, else whoever stands where it was', () => {
  const a={},b={}
  const list=[{ref:a,id:null,x:0,z:0},{ref:b,id:'p2',x:10,z:0},{ref:{},id:null,x:20.5,z:0}]
  assert.equal(track(list,{ref:b}),1)
  assert.equal(track(list,{ref:{},id:'p2'}),1)
  assert.equal(track(list,{ref:{},id:null,x:20,z:.5}),2,'a new object at the same spot')
  assert.equal(track(list,{ref:{},id:null,x:40,z:0}),-1,'gone')
  assert.equal(track(list,null),-1)
})

test('B1164 the lock breaks when the target is gone, too far, out of sight a second, or (soft) turned away from', () => {
  assert.equal(broken({d:20,reach:68}),null)
  assert.equal(broken({gone:true}),'gone')
  assert.equal(broken({d:68*1.25,reach:68}),'far')
  assert.equal(broken({d:70,reach:68}),null,'a little past the reach still holds')
  assert.equal(broken({d:20,reach:68,blind:.5}),null,'a short look behind a post')
  assert.equal(broken({d:20,reach:68,blind:1.2}),'sight')
  assert.equal(broken({d:20,reach:68,off:1.5,level:'soft'}),'turned')
  assert.equal(broken({d:20,reach:68,off:1.5,level:'hard'}),null)
})

test('B1164 strength: soft pulls gently, hard almost at once, off not at all, never past the target', () => {
  const dt=1/60,off=.3
  const s=follow('soft',off,dt),h=follow('hard',off,dt)
  assert.equal(follow('off',off,dt),0)
  assert.ok(s>0&&h>s*4&&h<off,'hard much stronger, neither past')
  assert.ok(follow('soft',-off,dt)<0,'the same way as the target')
  let left=off;for(let i=0;i<30;i++)left-=follow('hard',left,dt)
  assert.ok(Math.abs(left)<.001,'hard is on the target in half a second')
  assert.equal(followPitch('soft',.2,dt),0)
  assert.ok(followPitch('hard',.2,dt)>0)
  assert.ok(Math.abs(pitchTo(0,0,20)-(.126+.15/20))<1e-12)
})

test('B1164 flick: a quick sideways move switches once, then rests; soft needs a bigger one; hard keeps the turn', () => {
  const s={sum:0,at:-9,ready:0}
  assert.equal(flick(s,40,1,'hard'),0)
  assert.equal(flick(s,50,1.05,'hard'),1)
  assert.equal(flick(s,100,1.1,'hard'),0,'resting')
  assert.equal(flick(s,-100,1.6,'hard'),-1)
  const slow={sum:0,at:-9,ready:0}
  for(let t=0;t<2;t+=.3)assert.equal(flick(slow,60,t,'hard'),0,'a slow turn is not a flick')
  assert.equal(flick({sum:0,at:-9,ready:0},120,1,'soft'),0)
  assert.ok(flickAt.soft>flickAt.hard)
  assert.equal(lookThrough('hard',30),0)
  assert.equal(lookThrough('soft',30),30)
})

test('B1164 wiring: Ö and R3 lock on, the Controls row, the menu lets go of the trigger, no assist on top', () => {
  assert.equal(keyOf(B.r3),'Semicolon')
  assert.ok(bindings.some(b=>b.keys.includes('Semicolon')&&/lukust/i.test(b.text)))
  const l=read('lockon.js')
  assert.ok(l.includes("localStorage.setItem('lockon'"))
  assert.ok(l.includes('if(ui.modal&&!wasModal)G.fireHeld=false'))
  assert.ok(l.includes('if(ui.modal){suspended=true;return}'))
  assert.ok(read('input.js').includes('dx=lockLook(dx)'))
  assert.ok(read('gamepad.js').includes('if(fired){trigger(false);fired=false}\n    if(aimed){aim(false);aimed=false}\n    menu(g,down,dt)'))
  assert.ok(read('features.js').includes("import './lockon.js'"))
})
