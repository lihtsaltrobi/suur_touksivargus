import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../public/vendor/three.module.min.js'

// hat-fit.js without the page: art.js needs a document.
const src=readFileSync(new URL('../public/hat-fit.js',import.meta.url),'utf8').replace(/import .*\r?\n/,'').replace(/export /g,'')
const {headOf,crownOf}=new Function('T',src+';return {headOf,crownOf}')(T)
const mesh=(o,y,z=0)=>{const m=new T.Mesh(new T.BoxGeometry(.1,.2,.1));m.position.set(0,y,z);o.add(m);return m}

test('#24021: a hat is hung at the top of the head in the head\'s own frame, wherever the figure stands',()=>{
  const street=new T.Group(),actor=new T.Group(),body=new T.Group(),head=new T.Group()
  street.position.set(880,-2,510);street.add(actor);actor.scale.setScalar(.9);actor.rotation.y=2;actor.add(body);body.add(head)
  head.position.y=1.5;mesh(body,1);mesh(head,.3);mesh(head,.6,.25) // a bun behind does not count
  actor.userData.joints={body,head}
  assert.equal(headOf(actor),head)
  const at=crownOf(actor)
  assert.ok(Math.abs(at.y-.4)<1e-6&&Math.abs(at.x)<1e-6&&Math.abs(at.z)<1e-6,at.toArray().join())
})
test('#24021: a figure without a head of its own wears it on the body',()=>{
  const actor=new T.Group(),body=new T.Group();actor.add(body);mesh(body,1.8);actor.userData.joints={body}
  assert.equal(headOf(actor),body);assert.ok(Math.abs(crownOf(actor).y-1.9)<1e-6)
})
