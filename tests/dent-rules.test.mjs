// B1783: a crash bends the car's own body (dent-rules.js), in a copy shared by every such car (dents.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {bend,folds,flank,zoneOf,OUT,ROAD,PUSH,FOLD,HANG,CAVE} from '../public/dent-rules.js'
import {dent,undent,dentTrim,dentLeaf,dentsOf,sizeOf,kept,most,bending,atOnce} from '../public/dents.js'
import {T,vehicle,dispose,group,box,painted} from '../public/art.js'
import {split} from '../public/pieces.js'
import {decalGeometry} from '../public/hatch-art.js'
import {dents} from '../public/accident-rules.js'
import {fumes} from '../public/blaze-rules.js'

const size={x:.9,front:-2.2,rear:2.05,belt:.92,roof:1.46,cowl:-1.05,tail:1.9,r:.325,axles:[-1.32,1.32],k:1,edge:.36}
const all=[[1,0,0,0],[2,0,0,0],[3,0,0,0],[0,1,0,0],[0,2,0,0],[0,3,0,0],[0,0,1,0],[0,0,2,0],[0,0,3,0],[0,0,0,3],[3,3,3,3]]
const grid=[];for(let x=-.9;x<=.901;x+=.1)for(let y=.15;y<=1.5;y+=.09)for(let z=-2.2;z<=2.05;z+=.085)grid.push([x,y,z])
const far=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])
const meshOf=o=>{let m=null;o.traverse(q=>{if(q.isMesh&&!m)m=q});return m}
const car=(crush,wear=2.9,type='Car')=>vehicle(new T.Group(),type,0x3458ee,crush?wear:0,0,type,crush)

test('nothing moves without dents, the same place always moves alike, and only near the hit',()=>{
  for(const q of grid)assert.deepEqual(bend(...q,size,[0,0,0,0]),q)
  for(const c of all)for(const q of grid)assert.deepEqual(bend(...q,size,c),bend(...q,size,c))
  for(const q of grid){
    if(q[2]>0)assert.deepEqual(bend(...q,size,[3,0,0,0]),q,'a front hit leaves the rear alone')
    if(q[2]<0)assert.deepEqual(bend(...q,size,[0,3,0,0]),q)
    if(q[0]>0)assert.deepEqual(bend(...q,size,[0,0,3,0]),q,'a hit on the left leaves the right flank alone')
  }
})
test('neighbours stay neighbours: no tear anywhere',()=>{
  for(const c of all)for(const [x,y,z] of grid){
    const p=bend(x,y,z,size,c)
    for(const [i,j,k] of [[.001,0,0],[0,.001,0],[0,0,.001]])assert.ok(far(p,bend(x+i,y+j,z+k,size,c))<.012,`${c} ${x} ${y} ${z}`)
  }
})
test('in, up and down, but not out past the limit, nor under the road',()=>{
  for(const c of all)for(const [x,y,z] of grid){
    const [X,Y,Z]=bend(x,y,z,size,c)
    assert.ok(Math.abs(X)<=Math.abs(x)+OUT+1e-9&&Z>=size.front-OUT&&Z<=size.rear+OUT&&Y>=Math.min(y,ROAD)-1e-9&&Y<=y+.45,`${c} ${[x,y,z]} -> ${[X,Y,Z]}`)
  }
})
test('each level is worse than the one before: nose, bonnet, bumper, boot and doors',()=>{
  const at=(q,c)=>bend(...q,size,c)
  for(const [q,side,k,way] of [[[.2,.6,-2.2],0,2,1],[[0,.92,-1.6],0,1,1],[[.8,.3,-2.15],0,1,-1],[[-.2,.6,2.05],1,2,-1],[[-.9,.55,-.03],2,0,1],[[.9,.55,-.03],3,0,-1]]){
    let was=0
    for(const n of [1,2,3]){const c=[0,0,0,0];c[side]=n;const moved=(at(q,c)[k]-q[k])*way;assert.ok(moved>was+.02,`${side} ${n}: ${moved}`);was=moved}
  }
  for(const list of [PUSH,FOLD,HANG,CAVE])assert.ok(list[0]===0&&list[1]<list[2]&&list[2]<list[3])
  // Uneven: the front's right corner hangs lower, the rear's left one.
  assert.ok(at([.8,.3,-2.15],[2,0,0,0])[1]<at([-.8,.3,-2.15],[2,0,0,0])[1]-.03);assert.ok(at([-.8,.3,2],[0,2,0,0])[1]<at([.8,.3,2],[0,2,0,0])[1]-.03)
})
test('the wheels keep their room: a side hit stops at the arches, a front one before the tyre',()=>{
  const {mid,half}=flank(size);assert.ok(mid-half>size.axles[0]+size.r&&mid+half<size.axles[1]-size.r)
  for(const y of [.2,.35,.5])for(const x of [.75,.85,-.85])for(let z=-2.2;z<size.axles[0]-size.r-.05;z+=.05)
    assert.ok(bend(x,y,z,size,[3,0,0,0])[2]<size.axles[0]-size.r+.03,`${x} ${y} ${z}`)
  assert.ok(zoneOf(size,false).deep>1&&folds(size,[2,0,0,0]).length>8&&folds(size,[0,0,0,0]).length===0)
})
test('the body itself bends: one mesh, the same material, its wheels round, its lamps still lamps',()=>{
  const whole=meshOf(car()),o=car([3,0,2,0]),m=meshOf(o),g=m.geometry
  let n=0;o.traverse(q=>{if(q.isMesh)n++});assert.equal(n,1);assert.equal(m.material,painted)
  assert.ok(g!==whole.geometry&&g.userData.lamps&&m.onBeforeRender===whole.onBeforeRender)
  assert.ok(g.attributes.position.count<whole.geometry.attributes.position.count*2.6)
  for(const v of g.attributes.position.array)assert.ok(Number.isFinite(v))
  // Every colour keeps a kind and lens steps the shader can read.
  const kinds=a=>{const s=new Set();for(let i=0;i<a.length;i+=3)s.add(Math.floor(a[i]/2));return [...s].sort()}
  assert.deepEqual(kinds(g.attributes.color.array),kinds(whole.geometry.attributes.color.array))
  const c=g.attributes.color.array;for(let i=0;i<c.length;i+=3){const k=Math.floor(c[i]/2);if(k===2||k===3)for(const j of [1,2]){const step=Math.floor(c[i+j]/2);assert.ok(step>=0&&step%64<=32&&c[i+j]-2*step<=1.001)}}
  // The wheels: the same shapes, one front one crooked.
  const a=split(whole.geometry).pieces.filter(q=>q.kind==='wheel'),b=split(g).pieces.filter(q=>q.kind==='wheel')
  assert.equal(b.length,4);let askew=0
  b.forEach((q,i)=>{
    const p=q.geometry.attributes.position.array,r=a[i].geometry.attributes.position.array;assert.equal(p.length,r.length)
    for(let k=0;k<p.length;k+=97)assert.ok(Math.abs(p[k]-r[k])<1e-3)
    if(q.matrix.elements.some((v,k)=>Math.abs(v-a[i].matrix.elements[k])>1e-3))askew++
  })
  assert.equal(askew,1)
})
test('the bent mesh has no tears: what shared an edge shares it still',()=>{
  // The paint of the whole body and of the bent one have the same number of open edges for their length of cut.
  const open=g=>{
    const p=g.attributes.position.array,c=g.attributes.color.array,id=new Map(),at=i=>{const k=[0,1,2].map(j=>Math.round(p[i*3+j]*5e3)).join();if(!id.has(k))id.set(k,[id.size,p[i*3],p[i*3+1],p[i*3+2]]);return id.get(k)}
    const edges=new Map();let long=0
    for(let i=0;i<p.length/3;i+=3){if(Math.floor(c[i*3]/2)!==4)continue;for(let k=0;k<3;k++){const a=at(i+k),b=at(i+(k+1)%3);if(a[0]===b[0])continue;const e=a[0]<b[0]?a[0]+','+b[0]:b[0]+','+a[0],o=edges.get(e)||{n:0,l:far(a.slice(1),b.slice(1))};o.n++;edges.set(e,o)}}
    for(const e of edges.values())if(e.n%2)long+=e.l
    return long
  }
  const before=open(meshOf(car()).geometry),after=open(meshOf(car([2,2,2,2])).geometry)
  assert.ok(after<before*1.35+1,`${before} m of open edges, then ${after}`)
})
test('two cars alike share one body; the copies are bounded and let go with the car',()=>{
  const a=car([2,0,0,0],2),b=car([2,0,0,0],2);assert.equal(meshOf(a).geometry,meshOf(b).geometry)
  const q=meshOf(a).userData.dent;assert.equal(q.users,2);dispose(a);assert.equal(q.users,1);dispose(b);assert.equal(q.users,0)
  let gone=0;q.geometry.addEventListener('dispose',()=>gone++)
  const held=car([1,1,1,1],2.9)
  for(let i=0;i<most+4;i++)dispose(vehicle(new T.Group(),'Hatch',0x100000+i,1,0,'Hatch',[1,0,0,0]))
  assert.ok(kept().size<=most);assert.equal(gone,1,'the oldest nobody shows is freed');assert.ok([...kept().values()].includes(meshOf(held).userData.dent))
  dispose(held)
})
test('B1732: in the game a new shape is made in steps; the car shows what it had meanwhile, then just the same shape',t=>{
  t.after(atOnce)
  const at=o=>meshOf(o).geometry.attributes.position.array,whole=car(),plain=meshOf(whole).geometry
  const once=vehicle(new T.Group(),'Car',0x3344aa,2,0,'Car',[1,2,0,0]),shape=Float32Array.from(at(once));dispose(once)
  for(const [k,q] of [...kept()])if(!q.users)kept().delete(k)
  assert.equal(bending(0),0)
  const o=vehicle(new T.Group(),'Car',0x3344aa,2,0,'Car',[1,2,0,0]),twin=vehicle(new T.Group(),'Car',0x3344aa,2,0,'Car',[1,2,0,0]),gone=vehicle(new T.Group(),'Car',0x3344aa,2,0,'Car',[1,2,0,0])
  const q=meshOf(o).userData.dent,said=o.userData.bent
  assert.equal(meshOf(o).geometry,q.base);assert.ok(dentsOf(o),'its lamps know the dents at once')
  dispose(gone);let n=0;while(bending(0.01))n++
  assert.ok(n>3,'in several frames: '+n);assert.deepEqual(at(o),shape);assert.equal(meshOf(twin).geometry,meshOf(o).geometry)
  assert.equal(o.userData.bent,said+1,'parts.js takes its wheels off the new shape');assert.equal(q.users,2)
  // Dented more: the dents it had stay till the new ones are there; a side it will not have is not shown.
  const more=vehicle(new T.Group(),'Car',0x3344aa,2,0,'Car',[2,2,0,0]);assert.equal(meshOf(more).geometry,meshOf(o).geometry);assert.equal(q.users,3)
  const less=vehicle(new T.Group(),'Car',0x3344aa,1,0,'Car',[0,0,1,0]);assert.equal(meshOf(less).geometry,q.base)
  while(bending(50));
  assert.notEqual(meshOf(more).geometry,meshOf(o).geometry);assert.notEqual(meshOf(less).geometry,q.base);assert.equal(q.users,2)
  for(const v of [whole,o,twin,more,less])dispose(v)
  assert.equal(q.users,0);assert.ok(plain)
})
test('every body bends at every side; a wreck is flat, dark and bent',()=>{
  for(const type of ['Car','Saloon','Wagon','Estate','SUV','Crossover','Coupe','Sport','Pemm','Laada','Aiksamm','Aukude','Toidujota','Tosla','Hiiluks','Fantoom','Van'])for(const c of [[2,0,0,0],[0,2,0,0],[0,0,2,0],[0,0,0,2]]){
    const o=car(c,2,type),q=meshOf(o).userData.dent;assert.ok(q&&q.geometry!==q.base,type+c);dispose(o)
  }
  const o=car([3,0,0,0],3),m=meshOf(o);assert.equal(o.scale.y,.68);assert.ok(m.material!==painted&&m.userData.dent.geometry!==m.userData.dent.base)
})
test('a wordmark, a door and the lamps go with the body; whole again it is as it was',()=>{
  const taxi=car([0,0,2,0],2);taxi.add(new T.Mesh(decalGeometry(),new T.MeshBasicMaterial()));dentTrim(taxi);let bent=0;taxi.traverse(m=>{if(m.userData.dent&&m.userData.dent.geometry!==m.userData.dent.base)bent++});assert.equal(bent,2)
  const o=car(),was=meshOf(o).geometry;assert.equal(dentsOf(o),null)
  dent(o,'Car',[0,0,3,0]);dentTrim(o);assert.ok(meshOf(o).geometry!==was&&dentsOf(o).crush[2]===3)
  const root=new T.Group(),leaf=group(root,-.91,0,-.74);const panel=box(leaf,0xff0000,0,.6,.55,.06,.66,1.1)
  dentLeaf(root,'Car',[0,0,3,0]);root.updateWorldMatrix(true,true)
  const b=new T.Box3().setFromObject(panel);assert.ok(b.max.x>-.75&&b.min.x>-1&&panel.userData.tileGeometry)
  undent(o);assert.equal(meshOf(o).geometry,was);assert.equal(dentsOf(o),null)
})
test('an accident in the traffic: the side the shove came from; the smoke thins out',()=>{
  const at={from:[0,0,0],hard:true}
  assert.deepEqual(dents({...at,x:0,z:1}),[2,0,0,0],'pushed back: its nose');assert.deepEqual(dents({...at,x:0,z:-1}),[0,2,0,0])
  assert.deepEqual(dents({...at,x:1,z:0,hard:false}),[0,0,1,0],'pushed to the right: its left side');assert.equal(dents({x:1,z:1}),null)
  assert.deepEqual(fumes(1.6,null,45,1.6),[['fume',7]]);assert.deepEqual(fumes(1.6),[['steam',1.2]])
  assert.ok(fumes(0,null,45,0,.5)[0][1]<fumes(0,null,45,0,1)[0][1]);assert.deepEqual(fumes(0),[])
})
