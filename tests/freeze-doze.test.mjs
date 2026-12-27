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

test('B1982: a figure that stands about has its parts looked at in every fourth picture, until anything of it changes or it is near',()=>{
  const scene=listed(hold(new T.Scene())),man=new T.Group(),arm=new T.Group(),hand=new T.Mesh(),near=new T.Group(),nose=new T.Mesh()
  man.position.set(60,0,0);arm.position.y=1;hand.position.y=1;man.add(arm);arm.add(hand);scene.add(man);near.position.x=5;near.add(nose);scene.add(near)
  const walk=(n=1)=>{for(let i=0;i<n;i++)scene.updateMatrixWorld()},y=o=>+o.matrixWorld.elements[13].toFixed(6),x=o=>+o.matrixWorld.elements[12].toFixed(6)
  walk(30);const had=walks.calm;walk(16);assert.ok(walks.calm-had>=8&&walks.calm-had<=12,'one of the two, three pictures of four: '+(walks.calm-had))
  let most=0
  for(let k=0;k<8;k++){ // whichever picture it begins to move in
    walk(20+k);arm.position.y=2+k;let n=0;while(y(hand)!==3+k){walk();n++}
    most=Math.max(most,n);arm.position.y+=.5;walk();assert.equal(y(hand),3.5+k,'once it moves, in every picture')
  }
  assert.ok(most>1&&most<=4,most)
  walk(20);man.position.x=70;walk();assert.equal(x(hand),70,'itself at once, with its parts')
  walk(20);nose.position.y=4;walk();assert.equal(y(nose),4,'one near by in the same picture')
  for(let k=0;k<4;k++){
    walk(20+k);const hat=new T.Mesh();hat.position.y=9;hand.add(hat);walk();assert.equal(x(hat),70,'what is put into it is placed at once')
    walk(20+k);hand.position.y=5+k;hand.updateMatrix();walk();assert.equal(y(hand),arm.position.y+5+k,'made by hand: at once')
    walk(20+k);man.matrixWorldNeedsUpdate=true;arm.position.y=20+k;walk();assert.equal(y(arm),20+k)
  }
})
