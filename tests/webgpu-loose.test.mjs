// B1982: a thing that was drawn is let go when it is thrown away, though its material lives on (public/webgpu-loose.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {setFlagsFromString} from 'node:v8'
import {runInNewContext} from 'node:vm'
import * as T from '../public/vendor/three.module.min.js'
import {loosen} from '../public/webgpu-loose.js'

setFlagsFromString('--expose-gc');const gc=runInNewContext('gc')
const collect=async()=>{for(let i=0;i<4;i++){gc();await new Promise(r=>setTimeout(r,5))}}
// As three.js's RenderObject: it listens to its material and its shape.
class Known{
  constructor(object,material){this.object=object;this.material=material;this.geometry=object.geometry;this.attributes=[];this.onMaterialDispose=()=>this.dispose();this.onGeometryDispose=()=>{this.attributes=null};material.addEventListener('dispose',this.onMaterialDispose);this.geometry.addEventListener('dispose',this.onGeometryDispose)}
  dispose(){this.material.removeEventListener('dispose',this.onMaterialDispose);this.geometry.removeEventListener('dispose',this.onGeometryDispose);this.onDispose()}
}
const stage=(loose=true)=>{
  const ended=[],renderer={_objects:{createRenderObject(object,material){const o=new Known(object,material);o.onDispose=()=>ended.push(object.name);return o}}}
  return {ended,stats:loose?loosen(renderer):null,make:(o,m)=>renderer._objects.createRenderObject(o,m)}
}
const thing=(name,g=new T.BufferGeometry())=>{const o=new T.Mesh(g);o.name=name;return o}

test('what is thrown away is not held by its material or its shape, and its listeners do not pile up',async()=>{
  for(const [loose,left] of [[false,true],[true,false]]){
    const s=stage(loose),material=new T.MeshBasicMaterial(),shape=new T.BufferGeometry(),refs=[]
    ;(()=>{for(let i=0;i<20;i++){const o=thing('o'+i,i%2?shape:undefined);s.make(o,material);refs.push(new WeakRef(o))}})()
    await collect();assert.equal(refs.some(r=>r.deref()),left)
    if(loose){assert.equal(s.stats.gone,20);assert.equal(material._listeners.dispose.length,1);assert.equal(shape._listeners.dispose.length,1)}
  }
})
test('at the end of a material or a shape its own are told as ever, once',()=>{
  const s=stage(),material=new T.MeshBasicMaterial(),a=thing('a'),b=thing('b'),c=thing('c'),[x,y,z]=[a,b,c].map(o=>s.make(o,material))
  a.geometry.dispose();assert.equal(x.attributes,null);assert.ok(y.attributes)
  y.dispose();assert.deepEqual(s.ended,['b']) // three.js ends one itself when its program changes
  material.dispose();assert.deepEqual(s.ended,['b','a','c']);material.dispose();assert.equal(s.ended.length,3)
  const d=s.make(b,material);assert.ok(d);material.dispose();assert.deepEqual(s.ended.slice(3),['b'],'a material used again after its end')
  assert.ok(z)
})
// As three.js's Geometries.
class Shapes{
  constructor(){this._geometryDisposeListeners=new Map();this.freed=[]}
  initGeometry(e){const t=e.geometry,r=()=>{for(const a of e.getAttributes())this.freed.push(a);t.removeEventListener('dispose',r);this._geometryDisposeListeners.delete(t)};t.addEventListener('dispose',r);this._geometryDisposeListeners.set(t,r)}
}
test('a shape does not hold the first thing drawn with it, nor is it held itself; its corners go at its end as ever',async()=>{
  for(const [loose,left] of [[false,true],[true,false]]){
    const shapes=new Shapes(),renderer={_geometries:shapes,_objects:{createRenderObject(){}}};if(loose)loosen(renderer)
    const shared=new T.BoxGeometry(),refs=[]
    const draw=(g,instances)=>{const tile=new T.Group(),o=new T.Mesh(g);tile.add(o);shapes.initGeometry({object:o,geometry:g,getAttributes:()=>[g.attributes.position,g.attributes.uv,...instances?[instances]:[]]});refs.push(new WeakRef(tile));return g}
    ;(()=>{draw(shared);refs.push(new WeakRef(draw(new T.BoxGeometry())))})()
    await collect();assert.equal(refs.some(r=>r.deref()),left)
    const places=new T.InstancedBufferAttribute(new Float32Array(16),16),own=draw(new T.BoxGeometry(),places)
    const later=new T.BufferAttribute(new Float32Array(9),3);shared.setAttribute('uv',later) // another one in its place meanwhile
    if(loose){shared.dispose();assert.deepEqual(shapes.freed.splice(0),[shared.attributes.position,later])}
    own.dispose();assert.deepEqual(shapes.freed.splice(0),[own.attributes.position,own.attributes.uv,places]);own.dispose();assert.equal(shapes.freed.length,0)
  }
})
test('three.js still makes and ends its own as this expects',async()=>{
  const {readFileSync}=await import('node:fs'),src=readFileSync(new URL('../public/vendor/three.webgpu.min.js',import.meta.url),'utf8')
  assert.match(src,/createRenderObject\(/);assert.match(src,/initGeometry\(e\)\{const t=e\.geometry;/);assert.match(src,/=e\.getAttributes\(\);null!==s/);assert.equal(src.match(/_geometryDisposeListeners/g).length,5);assert.match(src,/this\.material\.addEventListener\("dispose",this\.onMaterialDispose\)/);assert.match(src,/this\.geometry\.addEventListener\("dispose",this\.onGeometryDispose\)/)
})
