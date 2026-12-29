// B1982: under WebGPU what stands still is chosen for several pictures at once (public/keep-rules.js, draw-list.js): on a fast drive nothing that is in
// the picture is missing from it, and only a small part is looked at.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {share,runSetup,w as had} from '../public/game.js'
import {hold,freeze,spots,spotOf} from '../public/freeze.js'
import {stats} from '../public/draw-list.js'
import {boxOutside} from '../public/boxes.js'
import {keep,choose,forget} from '../public/keep-rules.js'

const scene=hold(new T.Scene()),camera=new T.PerspectiveCamera(60,1.6,.1,300),canvas={addEventListener(){}}
const renderer={isWebGPURenderer:true,domElement:canvas,info:{render:{frame:0},frame:0},_projectObject(){},bundles:{on:true,steady:()=>true,one(){}},standing(){}}
share({scene,camera,renderer,canvas,w:had||{game:null}});runSetup()
let n=5;const rnd=()=>(n=n*16807%2147483647)/2147483647,near=k=>(rnd()-.5)*k
const box=new T.BoxGeometry(6,8,4),town=new T.Group(),still=[]
for(let z=-1500;z<=100;z+=10)for(const x of [-90,-40,-12,12,40,90]){const o=new T.Mesh(box);o.position.set(x+near(8),4,z);o.rotation.y=rnd()*6;town.add(o);still.push(o)}
const wood=new T.InstancedMesh(box,undefined,2);town.add(wood)
const plant=(x,z)=>{for(let i=0;i<2;i++)wood.setMatrixAt(i,new T.Matrix4().makeTranslation(x+i,4,z));wood.instanceMatrix.needsUpdate=true;wood.computeBoundingSphere()}
plant(10,-1400)
freeze(town);scene.add(town)
const frustum=new T.Frustum(),m=new T.Matrix4(),planes=new Float64Array(24)
let walked=0
function look(){
  keep.frame++;camera.updateMatrixWorld();scene.updateMatrixWorld()
  const {position:p,quaternion:q}=camera;choose(true,{x:p.x,y:p.y,z:p.z,qx:q.x,qy:q.y,qz:q.z,qw:q.w,fov:camera.fov,aspect:camera.aspect})
  const got=new Set(),to={opaque:[],push:o=>{got.add(o);to.opaque.push(o)},pushLight(){}}
  renderer._projectObject(scene,camera,0,to,null);walked+=stats.walked
  frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));frustum.planes.forEach((p,i)=>planes.set([p.normal.x,p.normal.y,p.normal.z,p.constant],i*4))
  return {got,want:still.filter(o=>o.visible&&frustum.intersectsObject(o)&&!boxOutside(o,planes))}
}
function drive(pictures,go){
  walked=0;let seen=0
  for(let i=0;i<pictures;i++){go(i);const {got,want}=look();seen+=want.length;for(const o of want)assert.ok(got.has(o),`picture ${i}: one ${Math.round(o.position.distanceTo(camera.position))} m off is missing`)}
  return {walked:walked/pictures,seen:seen/pictures}
}
test('200 km/h, 40 pictures a second: all of it is there, and an eighth of what stands is looked at',()=>{
  forget();camera.position.set(0,3,90);drive(40,()=>{camera.position.z-=1.4})
  const straight=drive(600,()=>{camera.position.z-=1.4});assert.ok(straight.seen>30)
  assert.ok(straight.walked<still.length*.16,straight.walked+' of '+still.length)
  drive(300,i=>{camera.rotation.y=Math.sin(i/40)*.6;camera.position.z+=1.4}) // and backwards, looking about
  camera.rotation.y=Math.PI/2;drive(300,()=>{camera.position.z-=1.4}) // looking to its side
  camera.rotation.y=0
})
test('what gets its own mesh back is in the picture at once, not when its part is next chosen',()=>{
  forget();camera.position.set(0,3,0);camera.rotation.set(0,0,0);plant(0,-60);look()
  const s=spotOf(wood),part=()=>spots.part[s]
  // Drawn by the one mesh of all the tiles (unseen.js marks it so for each picture).
  for(let i=0;i<20;i++){spots.turn++;spots.gone[s]=spots.lent[s]=spots.turn;assert.ok(!look().got.has(wood))}
  for(let i=0;i<30;i++){spots.turn++;const mine=i%3===0;if(!mine)spots.gone[s]=spots.lent[s]=spots.turn;assert.equal(look().got.has(wood),mine,'picture '+i)}
  assert.ok(part()>=0)
})
test('a wood that has changed its shape may be of another part from then on, and is chosen with that one',()=>{
  // (Its part goes by its shape's middle, and a tile's own middle lies on the edge of a square.)
  forget();spots.turn++;plant(0,-70);const s=spotOf(wood),{laid}=stats,been=new Set(),shapes=[-1,1].map(x=>new T.BoxGeometry(6,8,4).translate(x,0,0))
  for(let i=0;i<12;i++){
    wood.geometry=shapes[i%2];plant(0,-70);const o=new T.Mesh(box);still[i].add(freeze(o)) // (what hangs on a thing that draws has all of it laid out anew)
    for(let k=0;k<11;k++){const {got}=look();been.add(spots.part[s]);assert.ok(got.has(wood),'at '+i+', '+k)}
  }
  assert.ok(been.size>1&&stats.laid>laid)
})
