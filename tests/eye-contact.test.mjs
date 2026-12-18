// B1185 (M117): passers-by meet the player's eye for a moment by turning head and shoulders; one with a grudge turns away.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {contact,twist,hold,rearm,most} from '../public/eye-contact-rules.js'
import {notice} from '../public/eyes-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1185 one looks for a moment, then ahead, and again only after the player was further off', () => {
  const s={at:null,done:false}
  assert.equal(contact(s,true,4,10,.5),1);assert.equal(contact(s,true,4,10+hold[0],.5),1)
  assert.equal(contact(s,true,4,10+hold[1]+.1,.5),0,'then ahead again');assert.equal(contact(s,true,4,20,.5),0,'not while still near')
  assert.equal(contact(s,false,rearm+1,21,.5),0);assert.equal(contact(s,true,4,22,.5),1,'after the player was further off')
  assert.equal(contact({at:null,done:false},false,3,0,0),0,'nothing out of sight')
})

test('B1185 head and shoulders turn towards the player, more the nearer and the more to a side; away with a grudge', () => {
  assert.ok(twist(2.2,3,3.7,1)<-.3,'one on the right: a turn to the right (yaw below zero)')
  assert.ok(twist(-2.2,3,3.7,1)>.3)
  assert.ok(Math.abs(twist(1,6,6.1,1))<Math.abs(twist(1,2,2.2,1)))
  assert.equal(twist(2.2,3,3.7,0),0);assert.equal(twist(2,3,notice+1,1),0)
  assert.ok(twist(2.2,3,3.7,1,true)>0,'with a grudge, away from the player on the right')
  for(const [r,a] of [[5,.2],[-5,.2],[1,1]])assert.ok(Math.abs(twist(r,a,Math.hypot(r,a),1))<=most)
})

test('B1185 eyes.js turns each near walker, on top of the walk pose, and leaves the pose alone when it is done', () => {
  const e=read('eyes.js')
  assert.ok(e.includes('if(me)meet(rec,actor,id,eyes,me,t,dt)')&&e.includes('wary=!!to&&!!grudgeOf(id)'))
  assert.ok(e.includes('const base=st.left!=null&&body.rotation.y===st.left?st.base:body.rotation.y'))
  assert.ok(read('grudge.js').includes('export const grudgeOf=id=>'))
})
