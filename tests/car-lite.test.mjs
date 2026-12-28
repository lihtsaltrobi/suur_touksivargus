// B1647: a far traffic car is its own model thinned out, and a model fades into its stand-in by a screen-door.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T,vehicle} from '../public/art.js'
import {liteShape} from '../public/car-lite.js'
import {keeps,least,section} from '../public/car-lite-rules.js'
import {types} from '../public/far-cars-rules.js'
import {HEAD,TAIL,GLASS} from '../public/car-shine-rules.js'
import {faded,EACH,fadeByInstance,fadeActor,restore,fadeDepth} from '../public/fade-art.js'

const tris=o=>{let n=0;o.traverse(m=>{if(m.isMesh)n+=(m.geometry.index?m.geometry.index.count:m.geometry.attributes.position.count)/3});return n}
test('what of a model its stand-in keeps: the body, glass and lamps, not the strips and badges',()=>{
  assert.ok(keeps([4.4,1.9,1.4]));assert.ok(!keeps([2,.048,.025]),'a side stripe');assert.ok(!keeps([.05,.04,1]),'a trim strip')
  assert.ok(keeps([.2,.05,.02],HEAD)&&keeps([.2,.05,.02],TAIL)&&!keeps([.2,.05,.02]),'a lamp a little smaller than the rest')
  assert.ok(keeps([.8,.03,.01],GLASS));assert.ok(keeps([1,least,.01])&&!keeps([1,least-.001,.01]))
  assert.equal(section(-12),-8);assert.equal(section(-8),-8);assert.equal(section(8),8)
})
test('each far car is the same car as near: its outline, paint, glass and lamps in about half the triangles',()=>{
  for(const type of types){
    const geo=liteShape(type),full=vehicle(new T.Group(),type,0x3458ee)
    assert.equal(liteShape(type),geo,'made once')
    geo.computeBoundingBox()
    const a=geo.boundingBox,b=new T.Box3().setFromObject(full),n=geo.attributes.position.count/3
    for(const k of ['x','y','z'])assert.ok(Math.abs(a.max[k]-b.max[k])<.2&&Math.abs(a.min[k]-b.min[k])<.2,type+' '+k+' '+[a.min[k],b.min[k],a.max[k],b.max[k]])
    assert.ok(n<tris(full)*.6&&n<1300,type+' '+n+' of '+tris(full))
    const c=geo.attributes.color,kinds=new Set();let paint=0
    for(let i=0;i<c.count;i+=3){const r=c.getX(i);if(r<0)paint++;else kinds.add(Math.floor(r*.5))}
    // Headlamps at the front (-z), tail lamps at the back, glass; the paint in the car's own colour (the van's is its livery).
    for(const k of [GLASS,HEAD,TAIL])assert.ok(kinds.has(k),type+' kind '+k)
    if(type!=='Van')assert.ok(paint*3>c.count*.15,type+' paint')
    const p=geo.attributes.position;let head=0,tail=0
    for(let i=0;i<c.count;i++){const k=c.getX(i)<0?4:Math.floor(c.getX(i)*.5);if(k===HEAD)head+=p.getZ(i);if(k===TAIL)tail+=p.getZ(i)}
    assert.ok(head<0&&tail>0,type+' lamps the right way round')
  }
})
test('a screen-door copy of a material: one a step, the same program, freed with it, put back after the picture',()=>{
  const m=new T.MeshStandardMaterial({color:0xff0000})
  assert.equal(faded(m,0),m)
  const a=faded(m,.5),b=faded(m,.5),c=faded(m,-.25)
  assert.equal(a,b);assert.notEqual(a,c);assert.notEqual(a,m);assert.equal(a.color.getHex(),0xff0000)
  assert.equal(a.customProgramCacheKey(),c.customProgramCacheKey(),'one program for every step')
  const s={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader}
  a.onBeforeCompile(s);assert.equal(s.uniforms.standFade.value,.5);assert.match(s.fragmentShader,/discard/)
  let freed=0;a.addEventListener('dispose',()=>freed++);m.dispose();assert.equal(freed,1)
  // Per instance: the attribute read in both the picture and its shadow.
  const i=fadeByInstance(new T.MeshStandardMaterial()),v={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader}
  i.onBeforeCompile(v);assert.match(v.vertexShader,/attribute float standFade/);assert.match(v.fragmentShader,/vStandFade/)
  const d={uniforms:{},vertexShader:T.ShaderLib.depth.vertexShader,fragmentShader:T.ShaderLib.depth.fragmentShader}
  fadeDepth().onBeforeCompile(d);assert.match(d.fragmentShader,/discard/)
  // An actor's meshes take the copies for the picture and get their own back after it.
  const g=new T.Group(),own=new T.MeshStandardMaterial(),mesh=new T.Mesh(new T.BoxGeometry(),own);g.add(mesh)
  const undo=fadeActor(g,.25);assert.equal(mesh.material,faded(own,.25));restore(undo);assert.equal(mesh.material,own);assert.equal(undo.length,0)
  // B1982: under WebGPU one copy for every step and every thing, the share read from the thing.
  const two=new T.Mesh(mesh.geometry,own),h=new T.Group();h.add(two)
  fadeActor(g,.25,undo,true);const copy=mesh.material;fadeActor(h,-.5,undo,true);assert.equal(two.material,copy)
  const q={uniforms:{},vertexShader:'',fragmentShader:''};copy.onBeforeCompile(q)
  assert.deepEqual([mesh,two].map(q.uniforms.standFade.each),[.25,-.5]);restore(undo)
  fadeActor(g,.75,undo,true);assert.equal(mesh.material,copy);assert.equal(q.uniforms.standFade.each(mesh),.75);restore(undo)
  assert.equal(copy.customProgramCacheKey(),faded(own,.25).customProgramCacheKey());assert.equal(copy,faded(own,EACH))
})
