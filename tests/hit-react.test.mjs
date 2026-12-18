// B1169 (M101): the upper body of a player gives with a blow or a bullet on a damped spring and swings back.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {kick,settle,rest,blow,bullet,most} from '../public/hit-react-rules.js'
import {moves} from '../public/fists.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
function run(s){let peak={x:0,z:0,y:0},low=0,t=0;while(s&&t<3){s=settle(s,1/60);t+=1/60;if(s){for(const k of ['x','z','y'])peak[k]=Math.max(peak[k],Math.abs(s[k]));low=Math.min(low,s.x)}}return {peak,low,t,still:!s}}

test('B1169 a blow from in front bends the torso back, overshoots a little and comes to rest within a second', () => {
  const r=run(kick(rest(),0,1,0,blow(moves.kick.strength))) // facing -z, pushed along +z: from in front
  assert.ok(r.peak.x>.25&&r.peak.x<most&&r.low<0&&r.low>-.1&&r.still&&r.t<1.2,JSON.stringify(r))
  assert.ok(r.peak.z<1e-9&&r.peak.y<1e-9)
  assert.ok(kick(rest(),0,1,0,blow(2)).vx>0&&kick(rest(),0,-1,0,blow(2)).vx<0,'from behind it bends forward (x below zero)')
})

test('B1169 a kick moves the body more than a punch, a blocked blow less, and a blow from the side tilts and twists', () => {
  const k=run(kick(rest(),0,1,0,blow(moves.kick.strength))).peak.x,pn=run(kick(rest(),0,1,0,blow(moves.punch.strength))).peak.x
  const b=run(kick(rest(),0,1,0,blow(moves.kick.strength,true))).peak.x
  assert.ok(k>pn*1.5&&b<k*.5)
  const side=run(kick(rest(),1,0,0,blow(4))).peak
  assert.ok(side.z>.2&&side.y>.1&&side.x<1e-9)
  assert.ok(bullet(1)<bullet(3)&&bullet(1,true)>bullet(1)&&bullet(9)<=4.8)
  const s=rest();for(let i=0;i<6;i++)kick(s,0,1,0,blow(4));assert.ok(run(s).peak.x<=most,'quick hits add up, within bounds')
})

test('B1169 every client swings the struck player: blows from melee.js, shots as events and from weapons-play.js', () => {
  const m=read('melee.js'),wp=read('weapons-play.js'),sy=read('sync.js'),h=read('hit-react.js')
  assert.ok(m.indexOf('    struck(s) // B1169')<m.indexOf('if(s.id!==net.id||p.chill'),'before only the victim goes on')
  assert.ok(wp.includes('for(const [q,{n,head}] of struck)hitShot(q.id,net.id,n,head)'))
  assert.ok(h.includes('onEvent(21,(e,by)=>{if(e.hit!=null)shot(e.hit,by,e.n,e.head===true)})')&&h.includes('evading(q.act,net.now())'))
  const b=sy.indexOf('put(o,blend('),r=sy.indexOf('o.hitReact=settle(o.hitReact,dt)'),hg=sy.indexOf('hinge(o.body.userData.joints.body)')
  assert.ok(b>0&&b<r&&r<hg,'after the pose blend, before the hinge at the hips')
  assert.match(read('features.js'),/import '\.\/hit-react\.js' \/\/ B1169\r?\n/)
})
