// B1821: the buses and trams from Blender: which body a departure has, their files, and that all who ask agree on the doors.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {T,models as baked} from '../public/art.js'
import {bodyOf,shapes,bulk,isLong,longLines} from '../public/transit-kinds-rules.js'
import {models,built} from '../public/transit-model.js'
import {cabins,doorsIn,clamp,cabin} from '../public/buswalk-rules.js'
import {bays} from '../public/bus-cabin-rules.js'
import {lines} from '../public/transit.js'
import {coach,farther} from '../public/trains-art.js'
import {spots} from '../public/lamp-rules.js'
import {reshape,doorsOn,steps} from '../public/doorway.js'

test('the long bus drives on its lines, every other tram is an old one',()=>{
  assert.equal(bodyOf({mode:1,ref:'67'}),'long');assert.equal(bodyOf({mode:1,ref:'5'},3),1);assert.equal(bodyOf({mode:2,ref:'67'}),2)
  assert.deepEqual([0,1,2,3].map(k=>bodyOf({mode:4,ref:'T1',index:2},k)),[4,'old',4,'old'])
  assert.equal(bodyOf({mode:8,ref:'60'},1),8)
  assert.ok(Math.abs(bulk(shapes.long)-18)<.01)
  const all=lines(JSON.parse(gunzipSync(readFileSync(new URL('../server/transit.json.gz',import.meta.url)))).routes)
  for(const ref of longLines)assert.ok(all.some(r=>r.ref===ref&&isLong(r)),ref+' is a line')
  assert.ok(all.filter(r=>r.ref&&isLong(r)).every(r=>Math.abs(r.points?.[0]?.x??0)<20000),'in Tallinn')
})
test('every section has its doors, wheels clear of them, and three shapes within the budget',()=>{
  for(const [kind,q] of Object.entries(shapes)){
    for(let i=0;i<q.sections;i++){
      const made=built(new T.Group(),isNaN(kind)?kind:+kind,i,kind==='8'?{paint:0x112233,stripe:0x445566}:null),n=g=>g.attributes.position.count/3
      assert.ok(made.mesh.geometry.userData.lamps||i&&i<q.sections-1||kind==='4','lamps')
      assert.ok(n(made.mesh.geometry)<7000);assert.ok(n(made.far[0])<1200&&n(made.far[1])<n(made.far[0]),kind+' '+n(made.far[0]))
      made.mesh.geometry.computeBoundingBox();const b=made.mesh.geometry.boundingBox
      assert.ok(b.min.y>-.02&&b.max.x<1.65&&b.min.x>-1.65&&b.min.z>-q.length/2-.5&&b.max.z<q.length/2+.3,kind+JSON.stringify(b))
      const axles=(q.axles?.[i]||[]);assert.equal((made.mesh.geometry.userData.pieces||[]).filter(p=>p.kind==='wheel').length,axles.length*2)
      for(const [z] of axles)for(const d of q.doors[i])assert.ok(Math.abs(z-d)>.48+.5,kind+' a wheel in the door')
    }
  }
  for(const f of ['bus','tram','coach','train'])assert.ok(statSync(new URL('../public/models/'+f+'.glb',import.meta.url)).size<320e3)
  assert.equal(models.count,4)
})
test('a train car of any length is one body with its lenses, open on its platform side, plainer afar',()=>{
  for(const [kind,length] of [['skoda',26.4],['flirt',18.6],['flirt',17.6],['short',19.6]])for(const cab of [true,false]){
    const {skin,lamps,lit,far,open}=coach(kind,length,cab),n=g=>g.attributes.position.count/3
    skin.computeBoundingBox();const b=skin.boundingBox
    assert.ok(Math.abs(b.max.x-length/2)<.35&&Math.abs(b.min.x+length/2)<.35,kind+length+' '+b.min.x+' '+b.max.x);assert.ok(b.max.z<1.6&&b.min.z>-1.6&&b.min.y>-.02)
    assert.equal(!!lamps,cab);assert.equal(lit,null,'the panes glow by themselves')
    assert.ok(n(skin)<7000&&n(far[0])<1500&&n(far[1])<800,kind+' '+[skin,...far].map(n));assert.ok(n(open(1))<9000)
  }
  assert.deepEqual([10,79,81,76,74,200,175,165].reduce((l,d)=>[...l,farther(d,l.at(-1))],[0]).slice(1),[0,0,1,1,0,2,2,1])
})
test('the glow of a train sits on its lenses at both ends',()=>{
  for(const [kind,length] of [['skoda',26.4],['flirt',18.6]]){
    const {lamps}=coach(kind,length,true),[x,y,z]=spots[kind].front,q=lamps.white.attributes.position;let best=9
    lamps.white.computeBoundingBox();const nose=lamps.white.boundingBox.min.z // B2410: as every vehicle looks, along -z
    for(let i=0;i<q.count;i++)best=Math.min(best,Math.hypot(Math.abs(q.getX(i))-x,q.getY(i)-y,q.getZ(i)-z))
    assert.ok(best<.45&&Math.abs(nose-z)<.12,kind+' '+best+' '+nose);assert.deepEqual(spots[kind].rear,[x,y,-z])
  }
})
test('the cabin, its windows and the people outside use the same doors',()=>{
  for(const [kind,q] of Object.entries(shapes)){
    const c=cabins[kind];assert.equal(c.n,q.sections);assert.equal(c.L,q.length)
    if(kind==='8')continue
    for(let i=0;i<c.n;i++){
      assert.deepEqual(doorsIn(c,i),q.doors[i])
      const all=bays(c,i);assert.deepEqual(all.filter(b=>b.door).map(b=>+b.z.toFixed(2)),q.doors[i])
      for(let k=1;k<all.length;k++)assert.ok(all[k].z-all[k].w/2>=all[k-1].z+all[k-1].w/2-.011,'bays do not overlap')
      // From the aisle one gets to each door.
      for(const d of q.doors[i]){const at=clamp(c,.5,i*(c.L+.4)+d);assert.ok(Math.abs(at.z-i*(c.L+.4)-d)<.5&&at.x>.2,kind+' '+i+' '+d)}
    }
  }
  assert.equal(cabin('none'),null)
})
test('open doors and the shape for afar keep the wheels, and a body parted near by gets no second set',()=>{
  const {mesh,far}=built(new T.Group(),1,0),shut=mesh.geometry
  const doors=doorsOn(mesh,'test',()=>({holes:[],parts:[],panes:null,floor:.35,ceil:2.75}),far)
  doors.distance(steps[0]*1.2);assert.equal(mesh.geometry,far[0]);doors.distance(steps[0]*1.02);assert.equal(mesh.geometry,far[0],'no flicker at the edge')
  doors.distance(steps[1]*1.2);assert.equal(mesh.geometry,far[1]);doors(true);assert.equal(mesh.geometry,far[1],'afar the doors are not seen')
  doors.distance(10);const wide=mesh.geometry;assert.notEqual(wide,shut);assert.equal(wide.userData.pieces.length,shut.userData.pieces.length)
  doors(false);assert.equal(mesh.geometry,shut)
  mesh.userData.whole=shut;reshape(mesh,wide);assert.equal(mesh.userData.whole,wide);assert.ok(mesh.geometry.attributes.position.count<wide.attributes.position.count)
})
