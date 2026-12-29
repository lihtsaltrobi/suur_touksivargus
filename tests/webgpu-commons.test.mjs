// B1674: the block of numbers that all the city's programs share under WebGPU (webgpu-commons.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {table,read,put,hash,anew,begun,ROOM,otherCorners} from '../public/webgpu-commons.js'
import * as T from '../public/vendor/three.module.min.js'

const src=readFileSync(new URL('../public/webgpu-commons.js',import.meta.url),'utf8')
test('a number keeps its place whoever asks first, and no two share one',()=>{
  const names=['fogColor','fogNear','sunDir','wet','season','cloudShade'],a=table(),b=table()
  const one=new Map(names.map(n=>[n,a(n)])),other=new Map([...names].reverse().map(n=>[n,b(n)]))
  for(const n of names)assert.equal(one.get(n),other.get(n),n)
  assert.ok([...one.values()].every(i=>i>=12&&i<ROOM),'the camera has the first twelve')
  const small=table(16,12),got=['a','b','c','d','e'].map(n=>small(n))
  assert.equal(new Set(got.slice(0,4)).size,4);assert.equal(got[4],-1,'full: the number stays with its program')
  assert.notEqual(hash('ab'),hash('ba'))
})
test('the places of the last visit are kept, whoever asks first and by whichever of its names (B1982)',()=>{
  // Two names that want one place.
  const room=64,list=Array.from({length:40},(_,i)=>'n'+i),two=list.find((n,i)=>list.slice(0,i).some(m=>12+hash(m)%room===12+hash(n)%room&&hash(m)%room>=12)),one=list.find(m=>m!==two&&hash(m)%room===hash(two)%room)
  const first=table(room),a=first(one),b=first(two);assert.notEqual(a,b)
  const wrong=table(room);assert.equal(wrong(two),a,'without what was kept the first one to come takes it')
  const second=table(room,12,first.kept());assert.equal(second(two),b);assert.equal(second(one),a)
  // Another name of the same number, and a name that two numbers have.
  const t=table(room),wave=t('puddleTime');t.also('time',wave);const p=t('panes'),q=t('panes');assert.notEqual(p,q)
  const u=table(room,12,t.kept());assert.equal(u('time'),wave);assert.equal(u('panes'),p);assert.equal(u('panes'),q)
  // A new name leaves the kept places alone while there are others.
  const kept=t.kept(),v=table(room,12,kept),held=new Set(Object.values(kept));for(let i=0;i<20;i++)assert.ok(!held.has(v('new'+i)))
  // What was kept is only taken as far as it makes sense.
  const odd=table(room,12,{x:3,y:9999,z:'a',w:20});assert.ok(odd('x')>=12);assert.ok(odd('y')<room);assert.equal(odd('w'),20)
})
test('a program reads each kind of number from the block',()=>{
  assert.equal(read('B.value',7,'float'),'B.value[7].x');assert.equal(read('B.value',7,'color'),'B.value[7].xyz');assert.equal(read('B.value',7,'vec4'),'B.value[7]')
  assert.equal(read('B',4,'mat4'),'mat4x4<f32>(B[4],B[5],B[6],B[7])')
})
test('only what changed is written',()=>{
  const d=new Float32Array(32)
  assert.equal(put(d,1,'float',.1),true);assert.equal(put(d,1,'float',.1),false,'compared as the card keeps it')
  assert.equal(put(d,2,'color',new T.Color(.5,.25,1)),true);assert.deepEqual([...d.slice(8,12)],[.5,.25,1,0])
  assert.equal(put(d,3,'vec4',new T.Vector4(1,2,3,4)),true);assert.deepEqual([...d.slice(12,16)],[1,2,3,4])
  assert.equal(put(d,0,'vec2',new T.Vector2(3,4)),true);assert.equal(put(d,4,'mat4',new T.Matrix4()),true);assert.equal(put(d,4,'mat4',new T.Matrix4()),false)
  assert.equal(put(d,1,'float',undefined),false)
})
test('wired: a thing seen for the first time is always gone over, and a changed texture tells every program',()=>{
  assert.match(src,/calm\.has\(m\)&&m\.renderObjects\.has\(o\)/)
  assert.match(src,/if\(m\.epoch===epoch\)\{m\.renderId=renderId/)
  assert.match(readFileSync(new URL('../public/webgpu-patch.js',import.meta.url),'utf8'),/isShadowPassMaterial===true\|\|!!b\.material\._patch\?\.pictures/)
})
test('new content in a shared texture is taken to the card and nothing else; another texture is told to all',()=>{
  const data=new Map(),sent=[],textures={get:t=>data.get(t)??data.set(t,{}).get(t),updateTexture(t){sent.push(t);const d=this.get(t);if(d.size!==t.size){d.size=t.size;d.generation=t.version}d.version=t.version}}
  const t={version:1,size:8,minFilter:1},was={};textures.updateTexture(t);sent.length=0
  assert.equal(anew(t,was,textures),true,'seen for the first time');assert.equal(anew(t,was,textures),false)
  t.version++;assert.equal(anew(t,was,textures),false);assert.deepEqual(sent,[t]);assert.equal(anew(t,was,textures),false);assert.equal(sent.length,1)
  t.version++;t.size=16;assert.equal(anew(t,was,textures),true,'made anew on the card')
  t.version++;t.minFilter=2;assert.equal(anew(t,was,textures),true,'read another way')
  assert.equal(anew({...t},was,textures),true,'another one')
  const map={isDepthTexture:true,version:1},had={};anew(map,had,textures);sent.length=0;map.version++;assert.equal(anew(map,had,textures),true);assert.equal(sent.length,0,'a target is made where it is drawn into')
  // One that a new program brings is no other one, whether it is on the card yet or not; if another took its place meanwhile, it is.
  const fresh={version:1,size:8,minFilter:1},know=begun(fresh,textures);textures.updateTexture(fresh);assert.equal(anew(fresh,know,textures),false);assert.equal(anew(fresh,know,textures),false)
  fresh.version++;fresh.size=32;assert.equal(anew(fresh,know,textures),true,'made anew later')
  const there=begun(fresh,textures);assert.equal(anew(fresh,there,textures),false);assert.equal(anew({...fresh},begun(fresh,textures),textures),true)
  const other=begun(fresh,textures);fresh.version++;fresh.minFilter=5;assert.equal(anew(fresh,other,textures),true);assert.deepEqual(begun(null,textures),{})
})
test('of a sheet of signs under WebGPU only the new ones go to the card, once it is there',async()=>{
  const {sendParts}=await import('../public/sign-atlas.js').catch(()=>({})),{PAGE}=await import('../public/sign-atlas-rules.js')
  if(!sendParts)return
  const log=[],tex={version:3},data=Uint8Array.from({length:PAGE.w*2*12},(_,i)=>(i%2?i>>12:i>>1)&255),news=[{x:4,y:2,w:16,h:8}],kept={version:3},there={};let sent=null
  const board={backend:{get:()=>there,device:{queue:{writeTexture:(to,d,how,size)=>{log.push([to.origin,d.byteLength,how.offset??0,how.bytesPerRow,size]);sent=d}}},generateMipmaps:()=>log.push('mips')},_textures:{get:()=>kept}}
  sendParts(board,{tex,news,data});assert.equal(tex.needsUpdate,true);assert.equal(log.length,0);assert.equal(news.length,0)
  there.texture={};news.push({x:4,y:2,w:16,h:8});sendParts(board,{tex,news,data});assert.deepEqual(log,[[[4,2],16*8*2,0,32,[16,8]],'mips'],'its own rows, not the page')
  for(let j=0;j<8;j++)for(let i=0;i<32;i++)assert.equal(sent[j*32+i],data[((j+2)*PAGE.w+4)*2+i],'row '+j)
  assert.equal(news.length,0)
  sendParts(board,{tex,news,data});assert.equal(log.length,2)
})
test('the light of the sunlit walls (wall-light.js) is in the sky\'s part, but not for the walls themselves',async()=>{
  const {readFileSync:read1}=await import('node:fs'),text=f=>read1(new URL('../public/'+f,import.meta.url),'utf8')
  const {wallGlsl,patchLights}=await import('../public/wall-light-rules.js'),line=s=>/wallC\.rgb \* [^;]*;/.exec(s)[0]
  assert.equal(line(wallGlsl('wallP','q','skyLit')),line(patchLights('irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );')),'as in WebGL')
  assert.match(text('sky-mirror-rules.js'),/#ifndef NO_WALL_LIGHT\r?\n\tvec3 wallP = cameraPosition \+ nearAt;/)
  assert.match(text('webgpu-patch.js'),/'NO_WALL_LIGHT' in b\.material\.defines/)
  const d=new Float32Array(4);assert.equal(put(d,0,'color',{r:1,g:2,b:3}),true);assert.deepEqual([...d],[1,2,3,0])
})
test('B1982: longer corners of the same version put into the same geometry are seen, in the picture and in the shadow maps',()=>{
  const g=new T.BufferGeometry(),set=n=>{for(const k of ['position','normal','color'])g.setAttribute(k,new T.BufferAttribute(new Float32Array(n*3),3))}
  // Two render objects of one geometry, as three.js keeps them: one for the picture and one for a map of the sun's.
  const make=()=>({geometry:g,attributes:null,vertexBuffers:null,getVertexBuffers(){return this.vertexBuffers??=(this.attributes=Object.values(g.attributes))}})
  set(1410);const both=[make(),make()]
  for(const o of both){assert.equal(otherCorners(o),true);o.getVertexBuffers();assert.equal(otherCorners(o),false);assert.equal(o.vertexBuffers[0].count,1410)}
  set(1890)
  for(const o of both){assert.equal(g.attributes.position.version,0);assert.equal(otherCorners(o),true,'each of them sees it');assert.ok(o.getVertexBuffers().every(a=>a.count===1890));assert.equal(otherCorners(o),false)}
  g.setIndex([0,1,2]);for(const o of both)assert.equal(otherCorners(o),true,'another index')
  assert.match(src,/return needs\.call\(this,o\)\|\|other/)
})
