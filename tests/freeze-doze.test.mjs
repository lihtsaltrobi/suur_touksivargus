// B1982: what is far off and not drawn has its place made now and then only (public/freeze.js); one that is drawn again is right at once.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {share} from '../public/game.js'
import {hold,listed,sleep,laze,walks} from '../public/freeze.js'
import {none} from '../public/put-away.js'

const scene=listed(hold(new T.Scene())),camera=new T.PerspectiveCamera();share({scene,camera})
const actor=x=>{const g=new T.Group(),part=new T.Mesh();part.position.y=1;g.add(part);g.position.x=x;scene.add(g);return {g,part}}
const at=o=>o.matrixWorld.elements[12],walk=n=>{while(n--)scene.updateMatrixWorld()}
const all=[actor(500),actor(500),actor(500),actor(500)],[doze,put,hid,far]=all
walk(2)
test('a dozing, a put away and a far hidden one follow within four pictures, one whose stand-in is drawn at once',()=>{
  sleep(doze.g,true);hid.g.visible=false
  for(const q of [put,far]){laze(q.g,true);q.kids=q.g.children;q.g.children=none}
  far.g.userData.far=true
  let most=0
  for(let i=0;i<40;i++){for(const {g} of all)g.position.x+=1;walk(1);assert.equal(at(far.g),far.g.position.x);for(const {g} of [doze,put,hid])most=Math.max(most,g.position.x-at(g))}
  assert.equal(most,3);assert.ok(walks.rests>0)
})
test('what is given back is placed with all its parts in the same picture',()=>{
  put.g.children=put.kids;put.g.matrixWorldNeedsUpdate=true;far.g.children=far.kids;far.g.matrixWorldNeedsUpdate=true;sleep(doze.g,false);hid.g.visible=true
  for(const {g} of all)g.position.x+=5
  walk(1);for(const {g,part} of all){assert.equal(at(g),g.position.x);assert.equal(at(part),g.position.x)}
})
