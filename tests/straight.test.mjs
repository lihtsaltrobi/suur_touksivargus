// B1982: things of the material in place are drawn the short way (public/straight.js), in runs of one kind (straight-rules.js).
import * as W from '../public/vendor/three.shaders.min.js' // three.js's own, for its WebGL renderer
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {T} from '../public/art.js'
import {kind,order,span,mirrors,runs} from '../public/straight-rules.js'
import {straight} from '../public/straight.js'
import {given} from '../public/repeats.js'

const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
test('a material\'s things of one kind come together, near ones first, and nothing else changes places',()=>{
  const thing=(id,material,z,o={},renderOrder=0,groupOrder=0)=>({id,material:{id:material},z,object:o,renderOrder,groupOrder})
  const list=[thing(1,4,9),thing(2,4,5,{isSkinnedMesh:true}),thing(3,4,2),thing(4,4,1,{isSkinnedMesh:true}),thing(5,3,50),thing(6,2,0,{},1),thing(7,4,2),thing(8,1,0,{},0,1),thing(9,4,0,{isInstancedMesh:true})]
  assert.deepEqual(list.sort(order).map(q=>q.id),[5,3,7,1,9,4,2,6,8])
  assert.equal(new Set([{},{isSkinnedMesh:true},{isInstancedMesh:true},{isInstancedMesh:true,instanceColor:{}}].map(kind)).size,4)
})
test('the corners drawn are those three.js would draw',()=>{
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(new Array(30).fill(0),3))
  assert.deepEqual(span(g,[]),[0,10]);g.setDrawRange(3,4);assert.deepEqual(span(g,[]),[3,4]);g.setDrawRange(8,9);assert.deepEqual(span(g,[]),[8,2])
  g.setDrawRange(20,3);assert.equal(span(g,[])[1],-1)
  g.setIndex([0,1,2,2,1,0]);g.setDrawRange(0,Infinity);assert.deepEqual(span(g,[]),[0,6])
})
test('a thing turned inside out is told from one that is not',()=>{
  const m=new T.Matrix4(),e=new T.Euler(1,2,3)
  for(const s of [[1,2,3],[-1,1,1],[-1,-1,1],[-2,-1,-1]]){
    m.compose(new T.Vector3(5,6,7),new T.Quaternion().setFromEuler(e),new T.Vector3(...s))
    assert.equal(mirrors(m.elements),m.determinant()<0)
  }
})
// A graphics card and a three.js that only write down what they are told.
function stage(){
  const log=[],vaos=new Map(),uniforms={},names=['modelViewMatrix','normalMatrix','modelMatrix','receiveShadow']
  for(const n of names)uniforms[n]={setValue:(gl,v)=>log.push(n)}
  const programs=[{getUniforms:()=>({map:uniforms})},{getUniforms:()=>({map:uniforms})}],kept=new Map()
  const properties={get:m=>{if(!kept.has(m))kept.set(m,{currentProgram:programs[0],receiveShadow:false});return kept.get(m)}}
  const gl={TRIANGLES:4,UNSIGNED_SHORT:5123,UNSIGNED_INT:5125,UNSIGNED_BYTE:5121,bindVertexArray:v=>log.push('shape '+v.name),
    drawElements:(m,n,t,at)=>log.push(`elements ${n} ${t} ${at}`),drawArrays:(m,from,n)=>log.push(`arrays ${from} ${n}`),
    drawElementsInstanced:(m,n,t,at,c)=>log.push(`elements ${n} x${c}`),drawArraysInstanced:(m,from,n,c)=>log.push(`arrays ${n} x${c}`)}
  const info={render:{calls:0},update(){this.render.calls++}}
  let current=null
  const renderer={domElement:{addEventListener(){}},properties,info,getContext:()=>gl,setOpaqueSort(){},render(){},setRenderTarget(){},
    getRenderTarget:()=>null,toneMapping:0,toneMappingExposure:1,outputColorSpace:'srgb',clippingPlanes:[],
    state:{useProgram(p){log.push('program '+p);return true},setMaterial(m){log.push('paint '+m.name)}},
    renderBufferDirect(camera,root,geometry,material,object){
      if(!vaos.has(geometry))vaos.set(geometry,{name:geometry.name})
      if(current!==geometry){current=geometry;gl.bindVertexArray(vaos.get(geometry))} // as three.js: not told again of the one it believes in place
      properties.get(material).receiveShadow=object.receiveShadow;info.update();log.push('three '+object.name)
    }}
  straight(renderer)
  const camera={},root={},shape=(name,corners=6)=>{const g=new T.BufferGeometry();g.name=name;g.setAttribute('position',new T.Float32BufferAttribute(new Array(corners*3).fill(0),3));return g}
  const mesh=(name,g,m)=>{const o=new T.Mesh(g,m);o.name=name;return o}
  const draw=(...list)=>{log.length=0;renderer.render();for(const o of list)renderer.renderBufferDirect(camera,root,o.geometry,o.material,o,null);return log.join(', ')}
  return {renderer,properties,programs,shape,mesh,draw,log,camera,root}
}
const place='modelViewMatrix, normalMatrix, modelMatrix'
test('what three.js has drawn once goes the short way after another of its material, and only then',()=>{
  const {draw,shape,mesh,properties,programs}=stage(),m=new T.MeshStandardMaterial(),other=new T.MeshStandardMaterial(),a=mesh('a',shape('A'),m),b=mesh('b',shape('B',9),m),c=mesh('c',shape('C'),other)
  b.geometry.setIndex([0,1,2]);b.geometry.setDrawRange(0,3)
  assert.equal(draw(a,b,c),'shape A, three a, shape B, three b, shape C, three c')
  assert.equal(draw(a,b,c),`shape A, three a, ${place}, shape B, elements 3 5123 0, shape A, shape C, three c`)
  // (B2386) The order of its corners written anew in the same list: only three.js's own way sends that to the card.
  b.geometry.index.needsUpdate=true;assert.match(draw(a,b),/three b$/);assert.match(draw(a,b),/elements 3 5123 0$/)
  // Its shape gets other numbers: three.js looks at it once more.
  b.geometry.setAttribute('color',new T.Float32BufferAttribute(new Array(27).fill(0),3))
  assert.match(draw(a,b),/three b$/);assert.match(draw(a,b),/elements 3 5123 0/)
  b.geometry.dispose();assert.match(draw(a,b),/three b/);assert.match(draw(a,b),/elements 3/)
  // Shadows on it now, inside out, another shape, a changed material, another program.
  b.receiveShadow=true;assert.match(draw(a,b),/receiveShadow, modelView/)
  b.matrixWorld.makeScale(-1,1,1);assert.match(draw(a,b),/three b/);b.matrixWorld.identity()
  b.geometry=shape('D');assert.match(draw(a,b),/three b/);assert.match(draw(a,b),/shape D, arrays 0 6/)
  m.needsUpdate=true;assert.match(draw(a,b),/shape D, arrays 0 6/);properties.get(m).currentProgram=programs[1];assert.match(draw(a,b),/three b/)
})
test('nothing is taken to be in place after another target or for another camera, and three.js finds its own shape there',()=>{
  const {draw,shape,mesh,renderer,log,camera,root}=stage(),m=new T.MeshStandardMaterial(),a=mesh('a',shape('A'),m),b=mesh('b',shape('B'),m)
  draw(a,b);draw(a,b)
  assert.equal(log.at(-1),'arrays 0 6');log.length=0
  renderer.setRenderTarget(null);assert.deepEqual(log,['shape A'])
  renderer.renderBufferDirect(camera,root,b.geometry,m,b,null);assert.equal(log.at(-1),'three b')
  renderer.renderBufferDirect({},root,a.geometry,m,a,null);assert.equal(log.at(-1),'three a')
  renderer.renderBufferDirect(camera,null,a.geometry,m,a,null);assert.equal(log.at(-1),'three a')
})
test('another paint goes three.js\'s way once and then the way in between, and three.js looks again at one whose values are gone',()=>{
  const {draw,shape,mesh,properties}=stage(),paint=name=>{
    const m=new T.MeshBasicMaterial({name,toneMapped:false}),own=properties.get(m),values=Object.assign([{id:'opacity',setValue:()=>{}}],{packed:true,ids:['opacity']})
    Object.assign(own,{__version:m.version,outputColorSpace:'srgb',toneMapping:0,fog:undefined,uniforms:T.UniformsUtils.clone(W.ShaderLib.basic.uniforms),uniformsList:values});return m
  }
  const p=paint('p'),q=paint('q'),a=mesh('a',shape('A'),p),b=mesh('b',shape('B'),q),c=mesh('c',shape('C'),p)
  given.textures={resetTextureUnits(){}}
  try{
    assert.equal(draw(a,b),'shape A, three a, shape B, three b')
    assert.equal(draw(a,b),`shape A, three a, program undefined, receiveShadow, paint q, ${place}, shape B, arrays 0 6`)
    assert.match(draw(a,b,c),/arrays 0 6, shape A, program null, shape C, three c$/,'the paint three.js drew with last, and q\'s values are there')
    assert.match(draw(a,b,c),/paint p, [^p]*shape C, arrays 0 6/)
    q.needsUpdate=true;assert.match(draw(a,b),/three b$/)
  }finally{given.textures=null}
})
test('instances that share a shape are not drawn with each other\'s places',()=>{
  const {draw,shape,mesh}=stage(),m=new T.MeshStandardMaterial(),g=shape('G'),a=mesh('a',shape('A'),m)
  const [p,q]=['p','q'].map(name=>{const o=new T.InstancedMesh(g,m,3);o.name=name;return o})
  draw(a,p);assert.match(draw(a,p),/shape G, arrays 6 x3$/)
  p.count=0;assert.ok(!/arrays/.test(draw(a,p)));p.count=2
  assert.match(draw(a,q),/three q$/,'never drawn yet');assert.match(draw(a,p),/three p$/,'the shape holds q\'s places now');assert.match(draw(a,p),/arrays 6 x2$/)
})
test('it stands under the waiting for programs, and three.js still works as it expects',()=>{
  assert.match(src('patient.js'),/straight\(renderer\)[^\n]*\n\s*const gates=gate\(\),draw=renderer\.renderBufferDirect/)
  const three=src('vendor/three.module.min.js')
  assert.match(three,/groupOrder!==\w+\.groupOrder\?\w+\.groupOrder-\w+\.groupOrder:\w+\.renderOrder!==\w+\.renderOrder\?\w+\.renderOrder-\w+\.renderOrder:\w+\.material\.id!==\w+\.material\.id\?\w+\.material\.id-\w+\.material\.id:\w+\.z!==\w+\.z\?(\w+)\.z-\w+\.z/)
  assert.match(three,/uniformsList=Rr\.seqWithValue|uniformsList=\w+\.seqWithValue/)
})
test('B1982: paints of one program follow each other, those never drawn yet where they were',()=>{
  const paint=id=>({id}),one={},two={},a=paint(1),b=paint(2),c=paint(3),d=paint(4),plain={},many={isInstancedMesh:true}
  runs(a,plain,one);runs(b,plain,two);runs(c,plain,one);runs(a,many,two)
  const list=[[d,plain],[c,plain],[a,many],[b,plain],[a,plain]].map(([material,object],id)=>({material,object,id,z:0,groupOrder:0,renderOrder:0}))
  assert.deepEqual(list.sort(order).map(q=>q.id),[4,1,2,3,0])
})
