// B1708: the standing cars of a style and the far trees of a species are one draw for all the tiles (tile-join.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {T,dispose} from '../public/art.js'
import {grove} from '../public/grove.js'
import {standing,show,seat} from '../public/parked-cars.js'
import {tileJoin} from '../public/tile-join.js'
import {due,room,margin} from '../public/tile-join-rules.js'

const inside={in:true,count:false,changed:false,seen:true},out={in:false,count:false,changed:false,seen:false}
test('the shared mesh is filled only when it has to be',()=>{
  assert.equal(due([],0),'')
  assert.equal(due([inside,out],1),'')
  assert.equal(due([inside,{...inside,seen:false}],2),'','out of the picture a part stays in')
  assert.equal(due([inside,{...out,seen:true}],1),'fill','one comes into the picture')
  assert.equal(due([inside],2),'fill','one is gone')
  assert.equal(due([{...inside,count:true}],1),'fill')
  assert.equal(due([inside,{...inside,changed:true}],2),'patch')
  assert.equal(due([{...inside,changed:true},{...out,seen:true}],1),'fill')
})
test('it gets room to grow',()=>{
  assert.deepEqual([0,1,128,129,1000].map(n=>room(n)),[128,128,128,256,1024])
  assert.ok(margin.cars>0&&margin.trees>0)
})

// A camera at the origin looking along -z, as wide as it is high.
function lens(yaw=0){
  const c=new T.PerspectiveCamera(60,1,.1,400);c.rotation.y=yaw;c.updateMatrixWorld()
  return new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))
}
// One picture of the tiles: what unseen.js does round it.
function picture(join,tiles,view){
  const hidden=[],shown=[]
  for(const g of tiles)for(const o of g.children){
    const {join:shape,treeRange,distant}=o.userData
    if(shape&&(!treeRange||distant))join.offer(treeRange?'trees':'cars',shape,o)
  }
  join.draw(view,hidden,shown)
  const drawn=[...join.group.children.filter(o=>o.visible),...tiles.flatMap(g=>g.children.filter(o=>o.visible&&view.intersectsObject(o)))]
  for(const o of hidden)o.visible=true
  for(const o of shown)o.visible=false
  return {drawn,hidden,shown}
}
const places=o=>{const m=new T.Matrix4(),v=new T.Vector3(),out=[];for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);if(m.determinant())out.push(v.setFromMatrixPosition(m).toArray().map(Math.round).join())}return out}
const car=(x,z,type='Car')=>({x,y:0,z,a:0,type,color:0xff0000+Math.abs(x)})

test('the cars of a style on several tiles are one draw, each where and as it was',()=>{
  const a=new T.Group(),b=new T.Group(),behind=new T.Group(),join=tileJoin(),view=lens()
  const first=standing(a,[car(-10,-90),car(10,-90),car(0,-60,'SUV')]);standing(b,[car(5,-150)]);standing(behind,[car(0,200)])
  const tiles=[a,b,behind],{drawn}=picture(join,tiles,view)
  assert.equal(drawn.length,2,'a draw a style')
  const cars=join.sets.get('car Car').mesh
  assert.deepEqual(places(cars).sort(),['-10,0,-90','10,0,-90','5,0,-150'],'not the ones behind the camera')
  const c=new T.Color(),own=new T.Color();cars.getColorAt(1,c);first[1].mesh.getColorAt(1,own);assert.ok(c.equals(own))
  assert.equal(cars.material,first[0].mesh.material);assert.equal(cars.castShadow,false);assert.equal(cars.receiveShadow,true)
  // Nothing new: nothing sent.
  const {fills}=join.stats,sent=cars.instanceMatrix.version
  picture(join,tiles,view);assert.equal(join.stats.fills,fills);assert.equal(cars.instanceMatrix.version,sent)
  // One fades: only its tile's stretch goes.
  cars.instanceMatrix.clearUpdateRanges()
  show(first[1],true,.5);picture(join,tiles,view)
  assert.equal(join.stats.fills,fills);assert.equal(join.stats.patches,1)
  assert.equal(cars.geometry.attributes.standFade.getX(1),.5)
  assert.deepEqual(cars.instanceMatrix.updateRanges,[{start:0,count:32}])
  // One is driven off, one leaves with the hour.
  show(first[0],false);picture(join,tiles,view);assert.deepEqual(places(cars).sort(),['10,0,-90','5,0,-150'])
  show(first[0]);first[0].off=true;seat(first[0].mesh);picture(join,tiles,view)
  assert.equal(cars.count,2);assert.deepEqual(places(cars).sort(),['10,0,-90','5,0,-150'])
  // Its tile is dropped.
  dispose(b);tiles.splice(1,1);picture(join,tiles,view);assert.deepEqual(places(cars),['10,0,-90'])
  // Looking the other way: only the other one, and nothing drawn twice or left hidden.
  const back=picture(join,tiles,lens(Math.PI))
  assert.deepEqual(back.drawn.flatMap(places),['0,0,200']);assert.ok(tiles.every(g=>g.children.every(o=>o.visible)))
})
test('with room for no more the shared mesh is made anew and the old one freed',()=>{
  const g=new T.Group(),join=tileJoin(),view=lens(),many=n=>Array.from({length:n},(_,i)=>car(i%20-10,-60-i))
  standing(g,many(100));picture(join,[g],view)
  const old=join.sets.get('car Car').mesh;let freed=0
  for(const o of [old,old.geometry])o.addEventListener('dispose',()=>freed++)
  const more=new T.Group();standing(more,many(90));picture(join,[g,more],view)
  const now=join.sets.get('car Car').mesh
  assert.notEqual(now,old);assert.equal(freed,2);assert.equal(now.count,190);assert.deepEqual(join.group.children,[now])
})
// B1344 did this for the quarters of one tile.
test('the far trees of a species are one draw, the near and changing ones stay with their tile',()=>{
  const a=new T.Group(),b=new T.Group(),join=tileJoin(),view=lens(),tiles=[a,b]
  grove(a,[[-20,-140,'birch'],[-30,-130,'birch'],[20,-145,'birch']],()=>0,()=>{})
  grove(b,[[30,-160,'birch'],[0,-200,'spruce']],()=>0,()=>{})
  const at=(z,zoom=false)=>{for(const g of tiles)for(const o of g.children)o.userData.treeRange({x:0,z},false,zoom);return picture(join,tiles,view)}
  const far=at(400)
  assert.equal(far.drawn.length,2)
  const birch=join.sets.get('tree birch|summer').mesh
  assert.equal(birch.count,4);assert.equal(birch.castShadow,false);assert.equal(birch.receiveShadow,true)
  assert.equal(birch.userData.farShadow,true);assert.ok(birch.customDepthMaterial)
  const near=at(-150);assert.ok(near.drawn.every(o=>o.parent!==join.group),'near by each is drawn whole by its tile')
  assert.ok(near.drawn.length>=4&&near.hidden.length===0)
  assert.equal(at(400,true).shown.length,0,'zoomed in all are whole')
  assert.equal(at(400).drawn.length,2)
  // In the fog one is hidden by unseen.js before: it is not drawn on its own and comes back with the others.
  const fog=b.children[0];fog.visible=false;assert.ok(!picture(join,tiles,view).hidden.includes(fog));assert.equal(fog.visible,false)
})
test('B1982: a mesh that is not drawn for long piles up no stretches, and all of it goes when it is',()=>{
  const g=new T.Group(),join=tileJoin(),view=lens(),[one]=standing(g,[car(-10,-90),car(10,-90)]);picture(join,[g],view)
  const {mesh}=join.sets.get('car Car'),a=mesh.geometry.attributes.standFade;a.clearUpdateRanges()
  for(let i=0;i<200;i++){show(one,true,(i%9)/10);picture(join,[g],view);assert.ok(a.updateRanges.length<=64)}
  assert.ok(a.updateRanges.some(r=>r.start===0&&r.count===a.array.length))
})
