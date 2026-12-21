// B1094 (M009) steps while turning on the spot, B1111 (M029) idle gestures.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {idle,fresh,fidget,from,to,after,every,shuffle} from '../public/idle-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const dt=1/60
// Turns at rate rad/s for n frames.
function spin(s,rate,n,still=true){for(let i=0;i<n;i++)idle(s,s.a+rate*dt,dt,still);return s}

test('B1094 a quick turn on the spot steps; a slow one or a moving figure does not; it stops when the turn slows', () => {
  assert.equal(spin(fresh(0),2,30).on,true)
  assert.equal(spin(fresh(0),.6,60).on,false,'a slow turn')
  assert.equal(spin(fresh(0),2,30,false).on,false,'walking already moves the legs')
  const s=spin(fresh(0),2,30);spin(s,.8,30);assert.equal(s.on,true,'keeps stepping above '+to);spin(s,0,30);assert.equal(s.on,false)
  assert.equal(spin(fresh(3.1),2,30).on,true,'across the wrap of the heading');assert.ok(from>to&&shuffle<1)
})

test('B1111 nothing in the first seconds; then gestures that start and end at rest, with rests between', () => {
  for(const t of [0,2,after-.01])assert.deepEqual(fidget(t,0),{twist:0,roll:0,knee:0,side:0})
  let look=0,knee=0,quiet=0
  for(let t=after;t<after+3*every;t+=.05){const f=fidget(t,0);look=Math.max(look,Math.abs(f.twist));knee=Math.max(knee,f.knee);if(!f.twist&&!f.knee)quiet++}
  assert.ok(look>.2&&look<.4,'looks round '+look);assert.ok(knee>.2&&knee<.35,'weight on a leg '+knee);assert.ok(quiet>40,'rests')
  // Smooth: no jump from one twentieth of a second to the next.
  for(let t=after;t<after+3*every;t+=.05){const a=fidget(t,.37),b=fidget(t+.05,.37);assert.ok(Math.abs(a.twist-b.twist)<.05&&Math.abs(a.knee-b.knee)<.05,String(t))}
})

test('B1094 B1111 the still time builds only standing; sync.js steps and fidgets each figure', () => {
  const s=fresh(0);for(let i=0;i<120;i++)idle(s,0,dt,true);assert.ok(Math.abs(s.still-2)<1e-6)
  idle(s,0,dt,false);assert.equal(s.still,0)
  const m=read('sync.js')
  assert.ok(m.includes('const s=idle(o.idle??=fresh(o.rotation.y),o.rotation.y,dt,still)'))
  assert.ok(m.includes('(q.moving||s.on),q.ride,q.carry,br,s.on&&!q.moving?shuffle:reach(o.pace||0))'))
  assert.ok(m.includes('fidget(s.still,o.body.userData.eyes?.seed||0)'))
})
