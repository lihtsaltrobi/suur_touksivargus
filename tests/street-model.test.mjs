// B1825: the street furniture of Blender (tools/blender/street.py): how much each thing may cost, that it stands where the
// boxes stood, that a tile's things are one mesh and each knows its own part of it, and that all still works without the file.
import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {T,batch,box,cyl,group,dispose} from '../public/art.js'
import {names,model,place,modelled,without,looks,paint,shaft,FOLD} from '../public/street-model.js'
import {furnish} from '../public/verges.js'
import {lightArt} from '../public/jams-art.js'
import {roadPosts} from '../public/road-posts.js'
import {thing,stand} from '../public/thing-rules.js'
import {benchLooks,binLooks} from '../public/repeat-rules.js'
import {benchFeet} from '../public/contact-rules.js'
import {CABINET} from '../public/utility-rules.js'
import {BOLLARD} from '../public/street-bins-rules.js'
import {postSpots} from '../public/decal-rules.js'

const near=(a,b,e=.02)=>assert.ok(Math.abs(a-b)<=e,a+' is not '+b)
const size=name=>new T.Box3().setFromArray(model(name).pos)
const triangles=g=>{let n=0;g.traverse(o=>{if(o.isMesh)n+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)});return n}
const street=g=>g.children.filter(o=>o.name==='Tänavamööbel')

test('every thing keeps to its triangles, and the file is small',()=>{
  assert.ok(modelled())
  const most={lamp:220,parklamp:160,bench:260,binround:180,bintimber:180,bollard:60,shelter:420,stop:120,signal:260,walk:160,signpole:48,cabinet:150,pillar:180,board:140,adbig:140,adsmall:140}
  assert.deepEqual(names().sort(),Object.keys(most).sort())
  for(const [name,n] of Object.entries(most))assert.ok(model(name).index.length/3<=n,name+' '+model(name).index.length/3)
  assert.ok(statSync(new URL('../public/models/street.glb',import.meta.url)).size<120*1024)
})
test('a lamp, a bench and a bin have fewer triangles than the boxes and posts they were made of',()=>{
  for(const [kind,look] of [[0,0],[1,0],[2,0],[2,3]]){
    const now=new T.Group(),was=new T.Group();furnish(now,kind,look);without(()=>furnish(was,kind,look))
    assert.ok(triangles(now)<triangles(was),kind+': '+triangles(now)+' of '+triangles(was));assert.equal(now.children.length,1)
  }
})
test('each stands on the ground and keeps its outer measures, its light and its seat',()=>{
  for(const name of names()){near(size(name).min.y,0,1e-3);assert.ok(model(name).feet.length>=4,name)}
  const at=(name,area)=>{const m=model(name),b=new T.Box3();for(const q of m.area)if(q.name===area)for(let i=q.from;i<q.from+q.count;i++)b.expandByPoint(new T.Vector3().fromArray(m.pos,i*3));return b}
  const glow=at('lamp','glow').getCenter(new T.Vector3());near(glow.x,0);near(glow.y,5.13,.03);near(glow.z,1)
  near(at('parklamp','glow').getCenter(new T.Vector3()).y,3.7,.12)
  near(at('bench','seat').max.y,.555,1e-3);assert.ok(at('bench','back').min.x>at('bench','seat').min.x+.3,'the back is at +x')
  near(size('bench').max.z,.91);near(size('bench').min.z,-.91)
  near(size('bollard').max.y,BOLLARD.h,1e-3);assert.ok(size('bollard').max.x<=BOLLARD.r)
  for(const bin of ['binround','bintimber']){near(size(bin).max.y,1);assert.ok(size(bin).max.x<=.312)}
  const roof=size('shelter');near(roof.max.x,1.65);near(roof.min.z,-1.9);near(roof.max.z,-.3);near(roof.max.y,2.57)
  near(size('signal').max.y,3.56);near(size('walk').max.y,2.76);near(size('signpole').max.y,1,1e-3)
  near(size('cabinet').max.y,CABINET.plinth+CABINET.grey.h+.015);near(at('cabinet','case').max.x*2,CABINET.grey.w,.01)
  assert.ok(at('pillar','drum').max.x<=.6201,'the posters hang 1.2 cm off the drum')
  for(const [u,v] of benchFeet){const m=model('bench');assert.ok(m.feet.some(i=>Math.hypot(m.pos[i*3]-u,m.pos[i*3+2]-v)<.06),'a leg at '+[u,v])}
})
test('B1233 a cabinet has its upright edges cut off and keeps its outer size; B1228 bolts are bare metal, half alpha',()=>{
  const m=model('cabinet'),box=q=>{const b=new T.Box3(),v=new T.Vector3();for(let i=q.from;i<q.from+q.count;i++)b.expandByPoint(v.fromArray(m.pos,i*3));return b}
  const body=m.area.find(q=>q.name==='case'),b=box(body);near(b.max.x,.525,1e-3);near(b.max.z,.19,1e-3)
  for(let i=body.from;i<body.from+body.count;i++)assert.ok(Math.abs(m.pos[i*3])<.51||Math.abs(m.pos[i*3+2])<.18,'no sharp corner')
  let slant=0;const p=k=>new T.Vector3().fromArray(m.pos,m.index[k]*3);for(let k=0;k<m.index.length;k+=3){const u=p(k),n=p(k+1).sub(u).cross(p(k+2).sub(u)).normalize();if(m.index[k]>=body.from&&m.index[k]<body.from+body.count&&Math.abs(Math.abs(n.x)-Math.abs(n.z))<.02)slant++}
  assert.equal(slant,8,'two faces an edge')
  for(const name of ['lamp','bench','bollard','cabinet'])assert.ok(model(name).area.some(q=>q.name==='bolt'),name)
  const g=new T.Group();place(g,'cabinet');const c=g.children[0].geometry.attributes.color,at=new Set();for(let i=0;i<c.count;i++)at.add(c.array[i*4+3]);assert.deepEqual([...at].sort(),[128,255])
  assert.ok(c.normalized)
  const s={uniforms:{},vertexShader:T.ShaderLib.physical.vertexShader,fragmentShader:T.ShaderLib.physical.fragmentShader};paint.onBeforeCompile(s);assert.match(s.fragmentShader,/bareM=step\(\.25,vColor\.a\)\*step\(vColor\.a,\.75\)/)
})
test('a tile\'s things are one mesh, and each knows its own corners and faces there',()=>{
  const g=new T.Group(),t={things:[],props:[]},list=[]
  for(let k=0;k<4;k++){
    const x=k*30-45,o=group(g,x,1,10,k);furnish(o,[0,1,2,2][k],k);list.push(stand(t,thing(['lamp','bench','bin','bin'][k],x,1,10),[o]))
  }
  const o=group(g,20,1,-20,0);place(o,'shelter');cyl(o,0x112233,3,1,0,.1,2,.1);list.push(stand(t,thing('shelter',20,1,-20),[o]))
  const before=triangles(g);batch(g,100,()=>1)
  assert.equal(g.children.filter(o=>o.isMesh).length,2,'the odd post goes along; B1245: the glass is a mesh of its own');const [mesh]=street(g),geo=mesh.geometry,pane=g.children.find(o=>o.name==='Tänavaklaas'),solid=geo.index.count-pane.geometry.index.count,{position,color,normal,grime}=geo.attributes
  assert.equal(geo.index.count/3,before);assert.equal(geo.drawRange.count,solid);assert.equal(pane.geometry.attributes.position,position);assert.ok(mesh.userData.tileGeometry&&mesh.castShadow&&mesh.receiveShadow)
  let faces=0
  for(const q of list){
    assert.equal(q.meshes.length,0);assert.equal(q.parts.length,0);assert.ok(q.plates.length)
    const b=new T.Box3()
    for(const p of q.plates){
      assert.ok(p.mesh===mesh||p.mesh===pane);faces+=p.faces[1];const ix=p.mesh.geometry.index
      for(let i=p.faces[0];i<p.faces[0]+p.faces[1];i++)assert.ok(ix.getX(i)>=p.from&&ix.getX(i)<p.from+p.count)
      for(let i=p.from;i<p.from+p.count;i++)b.expandByPoint(new T.Vector3().fromBufferAttribute(position,i).add(mesh.position))
    }
    near(b.min.y,1,1e-3);assert.ok(b.distanceToPoint(new T.Vector3(q.x,1.5,q.z))<1.9,q.kind)
  }
  assert.equal(faces,geo.index.count,'every face belongs to a thing')
  assert.ok(color.normalized&&normal.normalized&&color.array instanceof Uint8Array)
  for(let i=0;i<normal.count;i++)near(new T.Vector3().fromBufferAttribute(normal,i).length(),1,.02)
  assert.equal(grime.getX(0),1);assert.ok(grime.getY(0)>0)
  // The glass is behind the faces that cast, and left out of the shadow map.
  assert.ok(list[4].plates.some(p=>p.mesh===pane&&p.count===model('shelter').n-model('shelter').cast))
  assert.equal(pane.castShadow,false);mesh.onBeforeShadow?.();assert.equal(geo.drawRange.count,solid);mesh.onAfterShadow?.();assert.equal(geo.drawRange.count,solid)
  let freed=0;geo.addEventListener('dispose',()=>freed++);dispose(g);assert.equal(freed,1)
})
test('many posts left over keep their own instances',()=>{
  const g=new T.Group();furnish(g,2);for(let i=0;i<FOLD/20;i++)box(g,0xffffff,i,0,0,1,1,1)
  batch(g,100,()=>0);assert.equal(street(g).length,1);assert.equal(g.children.filter(o=>o.isInstancedMesh).length,1)
})
test('on a slope each foot reaches down to the ground, and nothing else moves',()=>{
  const g=new T.Group();furnish(g,1,0,[0,.2,.05,0]);batch(g)
  const [mesh]=street(g),m=model('bench'),p=mesh.geometry.attributes.position
  for(let i=0;i<m.n;i++){
    const [x,y,z]=[0,1,2].map(k=>m.pos[i*3+k]),low=y>1e-4?0:z<0&&x>0?.2:z>0&&x<0?.05:0
    near(p.getY(i)+mesh.position.y,y-low,1e-5)
  }
})
test('the paints of benches and bins, and what glows, are in the corners\' colours',()=>{
  const rgb=(name,area,colours)=>{const g=new T.Group(),c=place(g,name,{colours}).geometry.attributes.color,q=model(name).area.find(q=>q.name===area),i=q.from
    return [new T.Color(c.getX(i)**2,c.getY(i)**2,c.getZ(i)**2),c.getW(i)]}
  const same=(c,hex)=>{const d=new T.Color(hex);assert.ok(Math.abs(c.r-d.r)+Math.abs(c.g-d.g)+Math.abs(c.b-d.b)<.02,c.getHexString()+' '+d.getHexString())}
  same(rgb('bench','seat',{seat:benchLooks[2][0]})[0],benchLooks[2][0]);same(rgb('binround','shell',{shell:binLooks[1][0]})[0],binLooks[1][0])
  same(rgb('signal','black')[0],looks.black)
  assert.ok(rgb('lamp','glow')[1]*255<1.5);assert.equal(rgb('lamp','steel')[1],1)
  for(const name of names())for(const {name:area} of model(name).area)assert.equal(area==='glow',['lamp','parklamp'].includes(name)&&area==='glow')
  // The material: the root taken back, the alpha used for the glow only.
  const s={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};paint.onBeforeCompile(s)
  assert.ok(s.vertexShader.includes('vColor.rgb*vColor.rgb')&&s.fragmentShader.includes('diffuseColor.a=opacity')&&s.fragmentShader.includes('litLevel*')&&s.uniforms.litLevel)
})
test('the lights of a junction are models with round lenses before them, and things of the tile',()=>{
  const t={g:new T.Group(),props:[],things:[],signals:[{arms:[{pole:{x:5,z:0,a:0}}],walks:[{x:5.8,z:0,a:1}]}]}
  const lamps=lightArt(t.g,t.signals,()=>0),m=new T.Matrix4()
  roadPosts(t,[],null,()=>0);batch(t.g,100,()=>0)
  assert.deepEqual(t.g.children.filter(o=>o.isMesh).map(o=>o.name).sort(),['Tänavamööbel','Valgusfoorid'])
  assert.deepEqual(t.things.map(q=>[q.kind,q.parts.length,q.plates.length,q.meshes.length]),[['trafficLight',3,1,0],['walkLight',2,1,0]])
  // The front of each lens stands before its housing.
  const front=(name)=>{let z=0;const q=model(name).area.find(q=>q.name==='black');for(let i=q.from;i<q.from+q.count;i++)if(Math.abs(model(name).pos[i*3+1]-(name==='signal'?2.59:2.17))<.05)z=Math.max(z,model(name).pos[i*3+2]);return z}
  for(const [i,name] of [[0,'signal'],[3,'walk']]){
    lamps.getMatrixAt(i,m);const mid=new T.Vector3().setFromMatrixPosition(m),face=new T.Vector3(0,0,.5).applyMatrix4(m),at=t.things[i?1:0]
    const out=Math.hypot(face.x-at.x,face.z-at.z);assert.ok(out>front(name)+.005&&out<front(name)+.05,name+' '+out+' '+front(name));assert.ok(mid.y>2)
  }
})
test('a scrap on a lamp post sits on the post as thick as it is there',()=>{
  near(shaft.lamp(.135),.078,1e-3);near(shaft.lamp(4.94),.036,1e-3)
  const posts=Array.from({length:300},(_,i)=>({x:i*17,y:2,z:i*31,r:shaft.lamp})),spots=postSpots(posts,{tags:()=>['tallinn','kalamaja']})
  assert.ok(spots.length);for(const s of spots)near(s.r,shaft.lamp(s.y-2),1e-6)
})
test('without the file the boxes and posts stand in',()=>without(()=>{
  assert.ok(!modelled());const g=new T.Group();assert.equal(place(g,'lamp'),null)
  for(const kind of [0,1,2])furnish(g,kind)
  batch(g,100,()=>0);assert.equal(street(g).length,0);assert.ok(g.children.every(o=>!o.isMesh||o.isInstancedMesh))
}))
