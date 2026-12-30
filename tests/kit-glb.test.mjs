// B2299: our own reader of the model files gives the very same scene as three.js's GLTFLoader did, for every file of the game.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import {GLTFLoader} from './three/GLTFLoader.js'
import {readGlb} from '../public/kit/glb.js'

const dir=new URL('../public/models/',import.meta.url),files=readdirSync(dir,{recursive:true}).filter(f=>f.endsWith('.glb'))
const list=a=>a&&{array:(a.data||a).array.constructor.name,bytes:Buffer.from((a.data||a).array.buffer,(a.data||a).array.byteOffset,(a.data||a).array.byteLength).toString('base64'),count:a.count,size:a.itemSize,sign:a.normalized,step:a.data?.stride,at:a.offset}
const plain=v=>v&&typeof v==='object'?v.isColor||v.isVector2||v.isEuler||v.isVector3?v.toArray():v:typeof v==='number'&&!Number.isFinite(v)?String(v):v
const says=o=>({name:o.name,type:o.type,data:o.userData,place:[...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()],world:[...o.matrixWorld.elements],
  geometry:o.geometry&&{names:Object.keys(o.geometry.attributes),lists:Object.values(o.geometry.attributes).map(list),index:list(o.geometry.index),box:[...o.geometry.boundingBox.min,...o.geometry.boundingBox.max],
    ball:[...o.geometry.boundingSphere.center,o.geometry.boundingSphere.radius]},
  material:o.material&&Object.fromEntries(Object.keys(o.material).filter(k=>!['uuid','version','userData'].includes(k)&&!k.startsWith('_listeners')).sort().map(k=>[k,plain(o.material[k])])),children:o.children.map(says)})

test('B2299: every model file is read as three.js read it',async()=>{
  assert.ok(files.length>=100)
  for(const f of files){
    const b=readFileSync(new URL(f.replaceAll('\\','/'),dir)),data=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
    // (it turned the strength of a normal map round, which none of our surfaces has)
    const old=(await new GLTFLoader().parseAsync(data.slice(0),'')).scene,now=readGlb(data)
    old.traverse(o=>o.material?.normalScale.set(1,1))
    old.updateMatrixWorld(true);now.updateMatrixWorld(true)
    assert.deepEqual(says(now),says(old),f)
  }
})
test('B2299: a file with something our models do not have is refused aloud',()=>{
  const file=json=>{const t=Buffer.from(JSON.stringify(json).padEnd(Math.ceil(JSON.stringify(json).length/4)*4)),b=Buffer.alloc(28+t.length);b.writeUInt32LE(0x46546c67,0);b.writeUInt32LE(t.length,12);t.copy(b,20);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}
  const base={scenes:[{nodes:[0]}],nodes:[{name:'a'}]}
  assert.equal(readGlb(file(base)).children[0].name,'a')
  assert.throws(()=>readGlb(file({...base,skins:[{}]})),/skins/)
  assert.throws(()=>readGlb(file({...base,extensionsRequired:['KHR_draco_mesh_compression']})),/draco/)
  assert.throws(()=>readGlb(new ArrayBuffer(4)),/no glb/)
})
