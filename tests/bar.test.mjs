import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {join} from '../public/plugins/bar/index.js'
import {project,data} from '../server/geo.mjs'
import {spot,owns} from '../public/venues.js'
import {labelsAt} from '../public/areas.js'
import {inside,distance} from '../public/city.js'
import {manifest} from '../public/plugins/bar/index.js'
import {site,yard,facade,door,normal,marker,beat,dance,moves,wobble,wobbleSeconds,drinks,price} from '../public/plugins/bar/party.js'

test('Triinu baar stands at the real roadside place in Rimmi küla, the door on its house facing the lane',async()=>{
  const at=spot(manifest.at),[rx,rz]=project([26.61461,57.79039])
  assert.ok(Math.hypot(at.x-marker.x,at.z-marker.z)<.02)
  assert.ok(Math.hypot(at.x-rx,at.z-rz)<25,'at 57°47\'25.4"N 26°36\'52.6"E')
  assert.ok(Math.hypot(...site)&&Math.hypot(site[0]-rx,site[1]-rz)<.01)
  const [tx,tz]=project([26.7225,58.3803])
  assert.ok(Math.hypot(at.x-tx,at.z-tz)>50000,'no longer in Tartu')
  assert.equal(manifest.city,'Rimmi')
  const t=await data('tile',Math.round(at.x/300),Math.round(at.z/300))
  assert.equal(labelsAt(t.areas,at.x,at.z)[1],'Rimmi küla')
  const box=b=>({line:b.line,minX:-Infinity,maxX:Infinity,minZ:-Infinity,maxZ:Infinity})
  // The marker's 1.05 m disc and a step around it are clear of every footprint.
  for(const b of t.blocks)assert.ok(!inside(box(b),at.x,at.z,1.6),'marker in a building')
  // The door is on a mapped facade edge, and the building is on the far side of it.
  const owner=t.blocks.find(b=>b.line.some(([x,z])=>x===facade[0][0]&&z===facade[0][1])&&b.line.some(([x,z])=>x===facade[1][0]&&z===facade[1][1]))
  assert.ok(owner,'facade belongs to a footprint')
  assert.ok(inside(box(owner),door.x-normal.x*.5,door.z-normal.z*.5,0)&&!inside(box(owner),door.x+normal.x*.5,door.z+normal.z*.5,0))
  // Beside the gravel lane, not on it.
  const lane=Math.min(...t.ways.filter(w=>w.width===4).map(w=>distance(w.line,at.x,at.z)))
  assert.ok(lane<10,'by the lane')
  for(const w of t.ways)assert.ok(distance(w.line,at.x,at.z)>w.width/2+2,'on '+w.name)
})
test('the yard: living quarters, workshop, cabins, car park and pole sign stand on open ground of the bar tile',async()=>{
  const t=await data('tile',Math.round(marker.x/300),Math.round(marker.z/300))
  const box=b=>({line:b.line,minX:-Infinity,maxX:Infinity,minZ:-Infinity,maxZ:Infinity})
  const rect=({x,z,w,d,a=0})=>{const c=Math.cos(a),s=Math.sin(a);return [[-1,-1],[1,-1],[1,1],[-1,1],[0,0]].map(([u,v])=>[x+u*w/2*c+v*d/2*s,z-u*w/2*s+v*d/2*c])}
  const pieces=[{...yard.workshop},...yard.cabins,{...yard.parking},{...yard.car,w:1.9,d:4.4},{...yard.pole,w:3.8,d:.4}]
  assert.equal(yard.cabins.length,4)
  for(const q of pieces){
    assert.ok(owns(Math.round(marker.x/300)*300,Math.round(marker.z/300)*300,q.x,q.z),'drawn by the marker tile')
    for(const [x,z] of rect(q)){
      for(const b of t.blocks)assert.ok(!inside(box(b),x,z,.3),'in a building at '+x+','+z)
      for(const w of t.ways)assert.ok(distance(w.line,x,z)>w.width/2+.8,'on '+(w.name||'the lane')+' at '+x+','+z)
    }
  }
  // No two pieces overlap (car on the car park excepted).
  const solids=[yard.workshop,...yard.cabins]
  for(let i=0;i<solids.length;i++)for(let j=i+1;j<solids.length;j++)assert.ok(Math.hypot(solids[i].x-solids[j].x,solids[i].z-solids[j].z)>4.5)
  // The living quarters' door is on the house's north wing, facing the lane like the bar's.
  const owner=t.blocks.find(b=>inside(box(b),yard.home.x-Math.sin(yard.home.a)*.5,yard.home.z-Math.cos(yard.home.a)*.5,0))
  assert.ok(owner&&!inside(box(owner),yard.home.x+Math.sin(yard.home.a)*.5,yard.home.z+Math.cos(yard.home.a)*.5,0))
})
test('party music keeps four on the floor and loops every eight bars',()=>{
  for(let bar=0;bar<8;bar++)for(let s=0;s<16;s++){
    const e=beat(bar,s)
    assert.equal(e.some(x=>x.v==='kick'),s%4===0)
    assert.deepEqual(e,beat(bar+8,s))
    for(const x of e)assert.ok(x.g>0&&x.g<=1)
  }
  assert.ok(!beat(0,0).some(x=>x.v==='lead')&&beat(4,0).some(x=>x.v==='lead'))
})
test('dance moves pose the joints and stay within reach',()=>{
  const r=()=>({rotation:{x:0,y:0,z:0,set(a,b,c){this.x=a;this.y=b;this.z=c}},position:{y:0}})
  const j={body:r(),legs:[r(),r()],shins:[r(),r()],arms:[r(),r()]}
  assert.deepEqual(moves.slice(1),['Hüppa','Twist','Disko'])
  for(let m=1;m<=3;m++)for(let b=0;b<8;b+=.25){
    dance(j,m,b)
    for(const a of j.arms)assert.ok(Math.abs(a.rotation.x)<=3.2&&Math.abs(a.rotation.z)<1)
    assert.ok(Math.abs(j.body.position.y)<.1&&Math.abs(j.body.rotation.y)<.5)
  }
  dance(j,1,0);const up=j.arms[0].rotation.x;dance(j,1,1)
  assert.ok(up>2&&j.arms[1].rotation.x>2,'the pumping fist alternates')
})
test('a drink is cheap, soft and sways the camera briefly',()=>{
  assert.ok(price>0&&price<=5&&drinks.length>3)
  assert.deepEqual(wobble(-1),{roll:0,drift:0});assert.deepEqual(wobble(wobbleSeconds),{roll:0,drift:0})
  for(let a=0;a<wobbleSeconds;a+=.1){const {roll,drift}=wobble(a);assert.ok(Math.abs(roll)<.08&&Math.abs(drift)<.2)}
})
test('B1837: the neon tubes join into one mesh, each where it was, as long and of its colour',()=>{
  const g=new T.Group();g.position.set(5,1,-3);g.rotation.y=.7
  const turned=new T.Group();turned.position.set(1,2,0);turned.rotation.y=Math.PI;g.add(turned)
  const tube=(to,c,x,y,z,...size)=>{const m=new T.Mesh(new T.BoxGeometry(...size),new T.MeshBasicMaterial({color:c}));m.userData.tube=true;m.position.set(x,y,z);to.add(m);return m}
  const list=[tube(g,0xff4fd8,0,1,0,3,.05,.05),tube(turned,0x3ff6ff,1,0,.2,.05,.8,.05),tube(turned,0xffe23f,-1,0,.2,.05,.8,.05)],still=new T.Mesh();g.add(still)
  g.updateMatrixWorld(true)
  const was=list.map(m=>({at:new T.Box3().setFromObject(m,true),c:m.material.color.getHex()})),all=join(g),m=new T.Matrix4(),c=new T.Color()
  assert.equal(all.count,3);assert.ok(still.parent===g&&list.every(m=>!m.parent))
  g.updateMatrixWorld(true)
  was.forEach(({at,c:colour},i)=>{
    all.getMatrixAt(i,m);const one=new T.Mesh(all.geometry);one.matrixAutoUpdate=false;one.matrix.copy(all.matrixWorld).multiply(m)
    const now=new T.Box3().setFromObject(one,true);all.getColorAt(i,c)
    assert.ok(now.min.distanceTo(at.min)<1e-5&&now.max.distanceTo(at.max)<1e-5,i+'');assert.equal(c.getHex(),colour)
  })
  assert.equal(join(new T.Group()),undefined)
})
