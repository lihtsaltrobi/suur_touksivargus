// B1824: the hare, the squirrel, the pigeon, the fish and the farm animals of tools/blender/wildlife.py.
import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync,readFileSync} from 'node:fs'
import {T,bake} from '../public/art.js'
import {animal,catchFish,pigeon,wholeOf} from '../public/animals.js'
import {wildlife,wildShapes,beast} from '../public/wildlife-model.js'

const box=o=>{o.updateMatrixWorld(true);const b=new T.Box3(),v=new T.Vector3();o.traverse(m=>{if(m.isMesh&&m.parent.visible){const q=m.geometry.attributes.position;for(let i=0;i<q.count;i++)b.expandByPoint(v.fromBufferAttribute(q,i).applyMatrix4(m.matrixWorld))}});return b}
const cost=o=>{let draws=0,tris=0;o.traverse(m=>{if(m.isMesh&&m.parent.visible){draws++;tris+=m.geometry.attributes.position.count/3}});return {draws,tris}}
const near=(a,b,e,what)=>assert.ok(Math.abs(a-b)<e,what+' '+a.toFixed(3))

test('B1824 the file is there, small, and holds every animal',()=>{
  assert.ok(wildlife())
  assert.deepEqual(wildShapes().sort(),['carp','cow','hare','hen','perch','pigeon','pike','roach','sheep','squirrel','tench'])
  assert.ok(statSync(new URL('../public/models/wildlife.glb',import.meta.url)).size<120e3)
})
test('B1824 a hare and a squirrel cost no more than before, keep their size and never sink into the ground',()=>{
  for(const [kind,tris,high,long] of [['hare',900,.70,.71],['squirrel',1008,.45,.53]])for(const seed of [0,1]){
    const o=animal(new T.Group(),kind,seed),u=o.userData,c=cost(o),b=box(o)
    assert.equal(c.draws,8);assert.ok(c.tris<=tris,kind+' '+c.tris)
    near(b.max.y,high,.05,kind+' height');assert.ok(b.max.z-b.min.z>long*.85&&b.max.z-b.min.z<long*1.05);near(b.min.y,0,.004,kind+' stands')
    let least=9;for(let p=0;p<6.3;p+=.1){u.animate(p);const y=box(o).min.y;assert.ok(y>-.025,kind+' at '+p.toFixed(1)+' '+y);least=Math.min(least,y)}
    assert.ok(least<.01)
    u.rest(1);near(box(o).min.y,0,.004,kind+' sits');assert.equal(u.resting,true);assert.equal(o.rotation.x,0);assert.ok(cost(o).draws<=8&&cost(o).tris<=tris)
    u.animate(0);assert.equal(u.resting,false);near(box(o).max.y,b.max.y,1e-6,kind+' stands up again')
    assert.equal(wholeOf(o)[0].geometry.attributes.position.count/3,c.tris)
  }
})
test('B1824 the hind legs of a leaping hare go together, out behind it after the take-off',()=>{
  const o=animal(new T.Group(),'hare',0),turns=p=>{o.userData.animate(p);return o.children.filter(q=>q.position.y>.2&&q.position.z>.1&&q!==o.userData.tail).map(q=>q.rotation.x)}
  const after=turns(.6),before=turns(Math.PI-.6)
  assert.equal(after.length,2);assert.equal(after[0],after[1]);assert.ok(after[0]<-.4&&before[0]>.4)
})
test('B1824 the pigeon is one draw standing and flying, and its wings beat',()=>{
  const o=pigeon(new T.Group()),mesh=o.children[0],stands=mesh.geometry,b=box(o)
  assert.deepEqual(cost(o).draws,1);assert.ok(cost(o).tris<=420);near(b.min.y,0,.004,'stands');near(b.max.y,.305,.02,'high')
  const seen=new Set();for(let t=0;t<.4;t+=.02){o.userData.fly(true,t);seen.add(mesh.geometry);assert.ok(cost(o).tris<=420&&box(o).max.x>.25)}
  assert.equal(seen.size,3);o.userData.fly(false,1);assert.equal(mesh.geometry,stands)
})
test('B1824 the fish: two draws, as long as before, no triangle more',()=>{
  for(const [name,tris] of [['särg',412],['ahven',484],['linask',412],['haug',772],['karpkala',412]]){
    const o=catchFish(new T.Group(),name,1);o.scale.setScalar(1);const c=cost(o),b=box(o)
    assert.equal(c.draws,2);assert.ok(c.tris<=tris,name+' '+c.tris);near(b.max.z-b.min.z,name==='haug'?.57:.516,.02,name)
  }
})
test('B1824 the farm animals are one mesh each, face +z, stand on the ground and wear the tag of their plot',()=>{
  for(const [k,tris,high,long] of [['lehm',700,1.65,2.1],['lammas',700,1.06,1.4],['kana',320,.68,.65]]){
    const o=bake(beast(new T.Group(),k,0x4988ff),'test-'+k),b=box(o),c=cost(o)
    assert.equal(c.draws,1);assert.ok(c.tris<=tris,k+' '+c.tris);near(b.min.y,0,.004,k);near(b.max.y,high,.04,k);near(b.max.z-b.min.z,long,.2,k)
    const q=o.children[0].geometry.attributes,blue=new T.Color(0x4988ff);let n=0
    for(let i=0;i<q.color.count;i++)if(Math.abs(q.color.getX(i)-blue.r)+Math.abs(q.color.getZ(i)-blue.b)<.01)n++
    assert.ok(n>=24,k+' tag')
    // The eyes are in the front half.
    const ink=new T.Color(0x1b1a22);let z=0,m=0;for(let i=0;i<q.color.count;i++)if(Math.abs(q.color.getX(i)-ink.r)+Math.abs(q.color.getZ(i)-ink.b)<.001){z+=q.position.getZ(i);m++}
    assert.ok(m&&z/m>.1,k+' looks along +z')
  }
})
test('B1824 without the file the callers still have their hand-built animals',()=>{
  const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  assert.match(read('animals.js'),/if\(wildlife\(\)\)\{/);assert.match(read('animals.js'),/else fishOfBalls/);assert.match(read('animals.js'),/if\(wildlife\(\)\)return bird\(g\)/)
  assert.match(read('farm-animals.js'),/if\(wildlife\(\)\)beast\(g,k,tag\)\r?\n\s+else if\(k==='lehm'\)/)
})
