// B1171 (M103): a moment of slow motion on your own screen. Checked in the browser: a real blast 6 m off slows the game
// to half speed for about a second at the modest hit effects, a second one at once or one 30 m off does nothing, a hard
// crash at the strong level goes to 0.3, a soft one and the off level do nothing, going down starts one.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {moments,moment,speed,length,look,ramp,rest} from '../public/slowmo-rules.js'

test('B1171 what starts a moment and how strong it is by the hit effects setting',()=>{
  assert.deepEqual(moment('crash',20,{level:'strong'}),{kind:'crash',scale:.3,hold:.45})
  assert.deepEqual(moment('crash',20),{kind:'crash',scale:.5,hold:.27},'the modest level: half speed, shorter')
  assert.equal(moment('crash',moments.crash.least-.1),null,'a soft knock is no moment')
  assert.equal(moment('blast',12.5),null);assert.ok(moment('blast',4))
  assert.ok(moment('down'))
  for(const o of [{level:'off'},{reduced:true},{game:true},{since:rest-1}])assert.equal(moment('blast',3,o),null,JSON.stringify(o))
  assert.ok(moment('blast',3,{since:rest}));assert.equal(moment('nap'),null)
})

test('B1171 the speed goes down quickly, holds and comes back smoothly',()=>{
  const m=moment('down',0,{level:'strong'})
  assert.equal(speed(m,-1),1);assert.equal(speed(null,.2),1);assert.equal(speed(m,0),1)
  assert.equal(speed(m,ramp.in),m.scale);assert.equal(speed(m,ramp.in+m.hold-.01),m.scale)
  const mid=speed(m,ramp.in+m.hold+ramp.out/2);assert.ok(mid>m.scale&&mid<1)
  assert.equal(speed(m,length(m)),1);assert.ok(length(m)<1.5,'over in under 1.5 s')
  let last=0;for(let t=ramp.in+m.hold;t<=length(m);t+=.02){const s=speed(m,t);assert.ok(s>=last-1e-9);last=s}
})

test('B1171 the colours drain with the speed, and the frame time, grading and hooks are wired',()=>{
  assert.equal(look(1),'');assert.equal(look(.25),'saturate(0.50) contrast(1.080)');assert.match(look(.6),/^saturate\(0\.7/)
  const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  assert.ok(src('main.js').includes('const dt=Math.max(.001,Math.min(.075,(now-last)/1000))*(G.slow||1)'))
  assert.ok(src('grading.js').includes('filter(v.now)].concat(G.slowLook||[]).filter(Boolean)'))
  assert.ok(src('rides.js').includes("w.slowmo?.('crash',impact) // B1171"))
  assert.ok(src('weapons-play.js').includes("w.slowmo?.('blast',Math.hypot(p.x-x,p.y-y,p.z-z)) // B1171"))
  assert.ok(src('slowmo.js').includes('onSetup(()=>{w.slowmo=slow})'));assert.ok(src('features.js').includes("import './slowmo.js' // B1171"))
})
