import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.core.min.js'
import * as M from '../public/kit/math.js'
import * as G from '../public/kit/geometry.js'
import {plain,same,dice,missing,called} from './fixtures/kit-same.mjs'

const K={...M,...G},d=dice(77),{n,rnd,i:int}=d
const both=f=>{const x=f();return [x(K),x(T)]}
const numbers=k=>Array.from({length:k},n)
const quiet=f=>{const was={warn:console.warn,error:console.error,log:console.log},said=[];for(const k in was)console[k]=()=>said.push(k);try{return [f(),said.filter(k=>k!=='log')]}finally{Object.assign(console,was)}}

const KINDS=['Int8','Uint8','Uint16','Uint32','Float32','Float16']
test('a new attribute has the fields and the marks of three.js, of whatever it is made',()=>{
  for(const k of KINDS)for(const l of [[1,2,3,4],6,new Float32Array([1,2,3]),[-1,300,70000,.5]])for(const more of [[],[true]])same(new K[k+'BufferAttribute'](l,3,...more),new T[k+'BufferAttribute'](l,3,...more),k)
  const f=new Float32Array(6);same(new K.BufferAttribute(f,3),new T.BufferAttribute(f,3));assert.equal(new K.BufferAttribute(f,3).array,f);same(new K.BufferAttribute(undefined,3),new T.BufferAttribute(undefined,3))
  for(const more of [[],[true],[false,2]])same(new K.InstancedBufferAttribute(f,3,...more),new T.InstancedBufferAttribute(f,3,...more))
  same(new K.InterleavedBuffer(f,3),new T.InterleavedBuffer(f,3));for(const more of [[],[4]])same(new K.InstancedInterleavedBuffer(f,3,...more),new T.InstancedInterleavedBuffer(f,3,...more))
  assert.throws(()=>new K.BufferAttribute([1,2,3],3),TypeError)
  const a=new K.BufferAttribute(f,3),b=new K.BufferAttribute(f,3);assert.notEqual(a.id,b.id)
})
const attribute=()=>{
  const kind=d.pick(['Int8','Uint8','Uint16','Uint32','Float32','Float32','Float32','Float16','plain','Instanced','Interleaved','Interleaved']),size=d.pick([3,3,4]),norm=rnd()<.3&&kind!=='Float16',l=numbers(size*6).map(x=>/^U?[iI]nt/.test(kind)?x|0:Math.max(-9e3,Math.min(9e3,x)))
  if(kind==='Interleaved'){const all=numbers((size+3)*6);return m=>new m.InterleavedBufferAttribute(new m.InterleavedBuffer(new Float32Array(all),size+3),size,2)}
  if(kind==='plain'||kind==='Instanced')return m=>new m[kind==='plain'?'BufferAttribute':'InstancedBufferAttribute'](new Float32Array(l),size)
  return m=>new m[kind+'BufferAttribute'](l,size,norm)
}
const put=()=>{const p=numbers(3),q=new T.Quaternion(...numbers(4)).normalize().toArray(),s=numbers(3);return m=>new m.Matrix4().compose(new m.Vector3(...p),new m.Quaternion(...q),new m.Vector3(...s))}
test('what the methods of an attribute give and leave',()=>{
  const small=()=>d.pick([-1,1,0,.5,rnd()*2-1,rnd()*2-1])
  for(let run=0;run<1500;run++){
    const [a,b]=both(attribute),i=int(6),k=int(3),l=Array.from({length:4},small),[ma,mb]=both(put)
    for(const [name,...args] of [['getX',i],['getY',i],['getZ',i],['getW',i%3],['getComponent',i,k],['setX',i,l[0]],['setY',i,l[1]],['setZ',i,l[2]],['setComponent',i,k,l[3]],['setXY',i,l[0],l[1]],['setXYZ',i,...l.slice(0,3)],...(a.itemSize===4?[['setW',i,l[0]],['setXYZW',i,...l]]:[])]){
      const [x,said]=quiet(()=>a[name](...args)),[y]=quiet(()=>b[name](...args));assert.equal(x===a,y===b,name);if(x!==a)same(x,y,name);same(a,b,name+' '+a.constructor.name+' '+said)
    }
    const name=d.pick(['applyMatrix4','applyNormalMatrix','transformDirection']),[x]=quiet(()=>a[name](name==='applyNormalMatrix'?new K.Matrix3().getNormalMatrix(ma):ma))
    quiet(()=>b[name](name==='applyNormalMatrix'?new T.Matrix3().getNormalMatrix(mb):mb));assert.equal(x,a);same(a,b,name)
  }
  for(const size of [1,2,3])for(const norm of [false,true]){const l=numbers(size*4),m=numbers(9),[a,b]=[K,T].map(k=>new k.Float32BufferAttribute(l,size,norm).applyMatrix3(new k.Matrix3(...m)));same(a,b)}
})
test('versions, ranges, usage, the word of the renderer, and copies',()=>{
  const run=m=>[new m.Float32BufferAttribute([1,2,3,4,5,6],3),new m.InstancedBufferAttribute(new Uint8Array([1,2,3]),3,true,2),new m.Int8BufferAttribute([1,-2,3],1,true),new m.Float16BufferAttribute([1,2],1),new m.InterleavedBuffer(new Float32Array([1,2,3,4]),2),
    new m.InstancedInterleavedBuffer(new Float32Array([1,2,3,4]),2,3)].map(a=>{
    let heard=0;const out=[a.onUploadCallback()];assert.equal(a.onUpload(()=>{heard++}),a);a.onUploadCallback();assert.equal(a.setUsage(35048),a);a.name=a.isInterleavedBuffer?undefined:'x'
    a.needsUpdate=true;a.needsUpdate=true;a.needsUpdate=false;a.addUpdateRange(1,2);a.addUpdateRange(0,1);out.push(plain(a),heard,a.needsUpdate);a.clearUpdateRanges();assert.equal(a.set([9],1),a);out.push(plain(a))
    const c=a.clone({});assert.notEqual(c.array,a.array);assert.equal(c.constructor,a.constructor);assert.notEqual(c.array.buffer,a.array.buffer);c.array[0]=5;assert.notEqual(a.array[0],5)
    if(a.isInterleavedBuffer)c.meshPerAttribute=a.meshPerAttribute // (three.js forgets that one)
    out.push(plain(c));return out
  })
  assert.deepEqual(JSON.parse(JSON.stringify(run(K))),JSON.parse(JSON.stringify(run(T))))
  const g=[K,T].map(m=>{const a=new m.InterleavedBufferAttribute(new m.InterleavedBuffer(new Float32Array(numbers(0).concat([1,2,3,4,5,6,7,8])),4),2,1);a.needsUpdate=true;return [a,a.count,a.array,quiet(()=>a.clone())[0]]});same(...g)
})
// Shapes of all sorts: with an index or not, with normals, in one buffer or many, with groups, boxes measured already.
const shape=(o={})=>{
  const count=(2+int(6))*3,index=o.index??rnd()<.6,list=index&&Array.from({length:(1+int(8))*3},()=>int(count)),p=numbers(count*3),nor=rnd()<.5&&numbers(count*3),uv=rnd()<.5&&numbers(count*2),mixed=rnd()<.2,tangent=rnd()<.2&&numbers(count*4)
  const box=rnd()<.5,ball=rnd()<.5,groups=rnd()<.4,big=rnd()<.1,morph=!o.plain&&rnd()<.2&&[numbers(count*3),numbers(count*3)],relative=rnd()<.5,byte=nor&&rnd()<.3
  return m=>{
    const g=new m.BufferGeometry()
    if(mixed){const all=new m.InterleavedBuffer(new Float32Array(count*8).map((_,i)=>i%8<3?p[(i>>3)*3+i%8]:i%8<6?1:.5),8);g.setAttribute('position',new m.InterleavedBufferAttribute(all,3,0)).setAttribute('normal',new m.InterleavedBufferAttribute(all,3,3)).setAttribute('uv',new m.InterleavedBufferAttribute(all,2,6))}
    else{g.setAttribute('position',new m.Float32BufferAttribute(p,3));if(nor)g.setAttribute('normal',byte?new m.Int8BufferAttribute(nor.map(x=>x|0),3,true):new m.BufferAttribute(new Float32Array(nor),3));if(uv)g.setAttribute('uv',new m.Float32BufferAttribute(uv,2))}
    if(tangent)g.setAttribute('tangent',new m.Float32BufferAttribute(tangent,4))
    if(morph){g.morphAttributes.position=morph.map(l=>new m.Float32BufferAttribute(l,3));g.morphTargetsRelative=relative}
    if(index)g.setIndex(big?new m.Uint32BufferAttribute(list,1):list)
    if(groups){g.addGroup(0,3);g.addGroup(3,3,2)}
    if(box)g.computeBoundingBox();if(ball)g.computeBoundingSphere()
    g.name='it';g.userData={a:1};g.setDrawRange(1,5)
    return g
  }
}
test('a shape: every method leaves what three.js leaves',()=>{
  same(new K.BufferGeometry(),new T.BufferGeometry());same(new K.InstancedBufferGeometry(),new T.InstancedBufferGeometry())
  const calls=[()=>['rotateX',n()],()=>['rotateY',n()],()=>['rotateZ',n()],()=>['translate',...numbers(3)],()=>['scale',...numbers(3)],()=>['scale',1,1,-1],()=>['center'],()=>['computeBoundingBox'],()=>['computeBoundingSphere'],()=>['computeVertexNormals'],
    ()=>['toNonIndexed'],()=>['clone'],()=>['clearGroups'],()=>['deleteAttribute','uv'],()=>['getIndex'],()=>['getIndirect'],()=>['getAttribute','uv'],()=>['hasAttribute','normal'],()=>['hasAttribute','x'],()=>['addGroup',1,2,3],()=>['setDrawRange',4,5],()=>['setIndex',null]]
  for(let run=0;run<1500;run++){
    const [a,b]=both(shape);same(a,b,'born')
    for(let k=0;k<3;k++){
      const [name,...args]=d.pick(calls)()
      if(name==='toNonIndexed'&&a.index===null)assert.deepEqual(quiet(()=>a.toNonIndexed())[1],['warn'])
      const [x,sx]=quiet(()=>a[name](...args)),[y,sy]=quiet(()=>b[name](...args)),what=name+' run '+run
      assert.equal(x===a,y===b,what);assert.deepEqual(sx,sy,what);if(x!==a)same(x,y,what);same(a,b,what)
    }
    const [ma,mb]=both(put);assert.equal(quiet(()=>a.applyMatrix4(ma))[0],a);quiet(()=>b.applyMatrix4(mb));same(a,b,'applyMatrix4')
  }
})
test('a copy shares nothing but userData, and what lay in one buffer lies in one buffer again',()=>{
  for(let run=0;run<200;run++){
    const a=both(shape)[0],c=a.clone();same(c,a);assert.equal(c.userData,a.userData);assert.notEqual(c.uuid,a.uuid);assert.notEqual(c.id,a.id)
    for(const k in a.attributes){assert.notEqual(c.attributes[k],a.attributes[k]);assert.notEqual(c.attributes[k].array.buffer,a.attributes[k].array.buffer)}
    if(a.attributes.position.data)assert.equal(c.attributes.position.data,c.attributes.uv.data)
    if(a.index)assert.notEqual(c.index.array,a.index.array);if(a.boundingBox)assert.notEqual(c.boundingBox,a.boundingBox)
  }
  const q=[K,T].map(m=>{const g=new m.InstancedBufferGeometry();g.instanceCount=7;g.setAttribute('at',new m.InstancedBufferAttribute(new Float32Array(6),3,false,2));return [g.clone(),new m.InstancedBufferGeometry().copy(g)]});same(...q);assert.ok(q[0][0] instanceof K.InstancedBufferGeometry)
})
test('the index is of 16 bits as long as it can be; points in place of corners; no corners at all',()=>{
  for(const l of [[0,1,2],[65534],[65535],[1,65536,2],[]])same(new K.BufferGeometry().setIndex(l),new T.BufferGeometry().setIndex(l))
  const run=m=>{
    const p=numbersOnce.map(q=>new m[q.length===2?'Vector2':'Vector3'](...q)),g=new m.BufferGeometry().setFromPoints(p),h=new m.BufferGeometry().setFromPoints(p.slice(0,2)),e=new m.BufferGeometry()
    const [,said]=quiet(()=>{h.setFromPoints(p.slice(1));h.setFromPoints(p.slice(3));e.computeBoundingBox();e.computeBoundingSphere();e.computeVertexNormals()})
    const [,nan]=quiet(()=>{const g=new m.BufferGeometry().setAttribute('position',new m.Float32BufferAttribute([0,NaN,1,1,1,1],3));g.computeBoundingBox();g.computeBoundingSphere()})
    return [g,h,e,said,nan]
  }
  const numbersOnce=[numbers(3),numbers(2),numbers(3),numbers(3)]
  same(run(K),run(T))
})
test('the game changes these on the prototypes, so everything must go through them',()=>{
  const p=K.BufferGeometry.prototype,was={},heard=[]
  for(const k of ['computeBoundingBox','computeBoundingSphere','setIndex','setAttribute','applyMatrix4']){was[k]=p[k];p[k]=function(...a){heard.push(k);return was[k].apply(this,a)}}
  const did=f=>{heard.length=0;f();return heard.join()}
  try{
    const g=new K.BufferGeometry();assert.equal(did(()=>g.setFromPoints([new K.Vector3(1,2,3),new K.Vector3(),new K.Vector3(4,5,6)])),'setAttribute')
    assert.equal(did(()=>g.translate(1,2,3)),'applyMatrix4');g.computeBoundingBox();g.computeBoundingSphere();assert.equal(did(()=>g.rotateX(1)),'applyMatrix4,computeBoundingBox,computeBoundingSphere')
    assert.equal(did(()=>g.center()),'computeBoundingBox,applyMatrix4,computeBoundingBox,computeBoundingSphere');g.setIndex([0,1,2]);assert.equal(did(()=>g.clone()),'setIndex,setAttribute');assert.equal(did(()=>g.computeVertexNormals()),'setAttribute')
  }finally{Object.assign(p,was)}
  const g=new K.BufferGeometry();let gone=0;g.addEventListener('dispose',e=>{assert.equal(e.target,g);gone++});g.dispose();assert.equal(gone,1)
})
test('nothing the game calls is left out',()=>{
  const kinds=['BufferAttribute','InstancedBufferAttribute','InterleavedBuffer','InterleavedBufferAttribute','InstancedInterleavedBuffer','BufferGeometry','InstancedBufferGeometry']
  const had=new Set([...kinds,'Vector3','Matrix4','Color'].flatMap(k=>Object.getOwnPropertyNames(K[k].prototype))),names=[...new Set(kinds.flatMap(k=>missing(T[k],K[k])))].filter(k=>!had.has(k))
  assert.ok(names.length>3,names.join());assert.deepEqual(called(names),[])
})
