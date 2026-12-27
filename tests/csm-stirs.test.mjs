// B1982: the middle sun map is drawn half as often while nothing that moves by itself has moved in it (public/shadow-rules.js, csm.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {cascadesFor,stirs,noted} from '../public/shadow-rules.js'
const [,mid]=cascadesFor(0),at={x:0,y:0,z:0}
const thing=(x,moves=true,radius=5)=>{const o=new T.Object3D();o.position.x=x;o.updateMatrixWorld();return {o,moves,radius}}
const put=({o},f)=>{f(o);o.updateMatrixWorld()}
test('a bus that drives, turns, comes or goes stirs the map; one that stands, a house and what is far off do not',()=>{
  const part=new Map(),bus=thing(20),house=thing(10,false),away=thing(900),small=thing(5,true,.5),all=[bus,house,away,small]
  assert.ok(stirs(part,mid,at,all),'not noted yet')
  noted(part,mid,at,all);assert.ok(!stirs(part,mid,at,all))
  for(const q of [house,away,small])put(q,o=>{o.position.x+=1})
  assert.ok(!stirs(part,mid,at,all))
  put(bus,o=>{o.position.z+=.2});assert.ok(stirs(part,mid,at,all));noted(part,mid,at,all);assert.ok(!stirs(part,mid,at,all))
  put(bus,o=>{o.rotation.y+=.1});assert.ok(stirs(part,mid,at,all));noted(part,mid,at,all)
  put(away,o=>{o.position.x=40});assert.ok(stirs(part,mid,at,all),'one that came');noted(part,mid,at,all)
  put(bus,o=>{o.position.x=900});assert.ok(stirs(part,mid,at,all),'one that went')
})
