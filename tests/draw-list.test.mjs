// B1982: the list of what may be drawn (public/draw-list.js) hands three.js everything its own search would find, whatever
// moves, grows, hides or comes in between.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {share,runSetup,w as had} from '../public/game.js'
import {hold,freeze,freezing,layout,lift,moving} from '../public/freeze.js'
import {whole,stats as drawList} from '../public/draw-list.js'

const scene=hold(new T.Scene()),camera=new T.PerspectiveCamera(60,1.6,.1,300),canvas={addEventListener(){}},gl={getParameter:()=>32,pixelStorei(){},clear(){}}
const straight=[],list={init(){},push:o=>straight.push(o.id)}
const renderer={domElement:canvas,getContext:()=>gl,info:{render:{frame:0},programs:[]},renderBufferDirect(){},renderLists:{get:()=>list}}
share({scene,camera,renderer,canvas,w:had||{game:null}});runSetup()
let n=5;const rnd=()=>(n=n*16807%2147483647)/2147483647,near=k=>(rnd()-.5)*k
const box=new T.BoxGeometry(2,3,4),town=new T.Group(),still=[],movers=[]
for(let i=0;i<300;i++){const o=new T.Mesh(box);o.position.set(near(400),near(20),near(400));o.scale.setScalar(.5+rnd()*3);o.rotation.y=rnd()*6;town.add(o);still.push(o)}
const crowd=new T.InstancedMesh(box,undefined,2);crowd.setMatrixAt(0,new T.Matrix4());crowd.setMatrixAt(1,new T.Matrix4().makeTranslation(5,0,0));town.add(crowd);still.push(crowd)
freeze(town);scene.add(town)
for(let i=0;i<40;i++){const g=new T.Group(),o=new T.Mesh(box);o.position.y=1;g.add(o);g.position.set(near(300),0,near(300));scene.add(g);movers.push(g)}
const frustum=new T.Frustum(),m=new T.Matrix4()
// The meshes in the picture: by three.js's own rule over the whole scene, and among what was handed over.
const inView=()=>{const out=[];scene.traverseVisible(o=>{if(o.isMesh&&(!o.frustumCulled||frustum.intersectsObject(o)))out.push(o.id)});return out.sort((a,b)=>a-b)}
let beside=0
const corner=new T.Vector3(),place=new T.Matrix4()
const outside=o=>{
  const {min,max}=o.geometry.boundingBox
  for(let k=0;k<(o.isInstancedMesh?o.count:1);k++){
    place.copy(o.matrixWorld);if(o.isInstancedMesh){o.getMatrixAt(k,place);place.premultiply(o.matrixWorld)}
    if(!frustum.planes.some(p=>{for(let i=0;i<8;i++)if(p.distanceToPoint(corner.set(i&1?max.x:min.x,i&2?max.y:min.y,i&4?max.z:min.z).applyMatrix4(place))>=0)return false;return true}))return false
  }
  return true
}
let most=0 // went straight into three.js's list
function look(){
  scene.updateMatrixWorld();camera.updateMatrixWorld()
  frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const want=inView()
  scene.onBeforeRender(renderer,scene,camera);straight.length=0;renderer.renderLists.get(scene,0).init()
  const own=inView(),got=[...own,...straight].sort((a,b)=>a-b);whole();most=Math.max(most,straight.length)
  // B1982: but for those whose ball is in it and their boxes not (boxes.js): not a corner of theirs is.
  const there=new Set(got),out=want.filter(id=>!there.has(id));beside+=out.length
  for(const id of out)assert.ok(outside(scene.getObjectById(id)),'left out although it is in the picture')
  assert.deepEqual(got,want.filter(id=>!out.includes(id)));return got
}
test('the picture is whole as the camera turns and things move, are lifted, hidden, brought in and taken away',()=>{
  let seen=0
  for(let i=0;i<200;i++){
    camera.position.set(near(200),2,near(200));camera.rotation.y=rnd()*6
    for(const g of movers)if(rnd()<.3){g.position.x+=near(2);g.position.z+=near(2);g.rotation.y+=near(1)} // as traffic does: what jumps while it dozes far off (freeze.js sleep) has its parts follow later
    if(i%7===0)lift(still[i%300],near(60))
    if(i%5===0)still[(i*3)%300].visible=rnd()<.5
    if(i%11===0){crowd.setMatrixAt(1,new T.Matrix4().makeTranslation(near(300),0,near(300)));crowd.computeBoundingSphere()}
    if(i%13===0){const o=new T.Mesh(new T.BoxGeometry(5,5,5));o.position.set(near(200),0,near(200));town.add(freeze(o));still.push(o)}
    if(i%17===0)town.remove(still[i%300])
    seen+=look().length
  }
  assert.ok(seen>2000&&most>10&&beside>20,seen+' '+most+' '+beside)
})
test('a shape whose ball is measured anew counts at once',()=>{
  const g=new T.BoxGeometry(1,1,1),o=new T.Mesh(g);o.position.set(0,0,60);town.add(freeze(o));camera.position.set(0,0,0);camera.rotation.set(0,0,0);look();look()
  assert.ok(!look().includes(o.id));g.translate(0,0,-100);g.computeBoundingSphere();assert.ok(look().includes(o.id))
})
test('B1982: what is put into the city while it is built joins the list without laying it all out again',()=>{
  camera.position.set(0,2,0);camera.rotation.set(0,0,0);look();const {laid}=drawList
  for(let i=0;i<120;i++){
    const g=new T.Group();for(let k=0;k<4;k++){const o=new T.Mesh(box);o.position.set(near(200),0,near(200));g.add(k%2?o:moving(o))}
    town.add(freeze(g));if(i%3===0)g.children[1].geometry=new T.BoxGeometry(9,9,9)
    camera.rotation.y=rnd()*6;look()
  }
  assert.equal(drawList.laid,laid)
  // One that was taken out and is put back, a lamp, one hung on something handed over whole: laid out anew, still right.
  const o=still[20];town.remove(o);look();town.add(o);look();town.add(freeze(new T.PointLight()));look();const hat=new T.Mesh(box);still[21].add(freeze(hat));look()
  still[22].add(still[23]);look();assert.ok(drawList.laid>laid)
})
test('B1982: a tile filled while it could still move is listed thing by thing as soon as it is kept and shown',()=>{
  const {rested}=drawList;let g
  for(let k=0;k<3;k++){
    g=new T.Group();g.visible=false;town.add(g);look()
    for(let i=0;i<40;i++){const o=new T.Mesh(box);o.position.set(near(200),0,near(200));g.add(o);if(i%10===0)look()}
    if(k)for(const _ of freezing(g));else freeze(g)
    assert.equal(layout.kept.length,1,'only itself');look();assert.equal(drawList.rested,rested+k,'not before it is shown')
    g.visible=true;for(let i=0;i<4;i++){camera.rotation.y=i*1.6;look()}
    assert.equal(drawList.rested,rested+k+1)
  }
  // Another one that comes into it later, one that goes, and all of it hidden.
  const o=new T.Mesh(box);o.position.set(5,0,-20);g.add(freeze(o));for(let i=0;i<40;i++){camera.rotation.y=i;look()}
  camera.position.set(0,2,0);camera.rotation.y=0;assert.ok(look().includes(o.id));g.remove(g.children[0]);look();g.visible=false;assert.ok(!look().includes(o.id));g.visible=true;assert.ok(look().includes(o.id))
})
