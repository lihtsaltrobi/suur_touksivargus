// B1982: another paint without three.js's questions (public/next-paint.js).
import * as W from '../public/vendor/three.shaders.min.js' // three.js's own, for its WebGL renderer
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {T} from '../public/art.js'
import {MeshPhongMaterial} from '../public/vendor/three.core.min.js'
import {known,values,sheet,nextPaint,LIGHTS} from '../public/next-paint.js'

const three=readFileSync(new URL('../public/vendor/three.module.min.js',import.meta.url),'utf8')
// three.js's own refresh of a paint's values, cut out of it.
function own(){
  const m=three.match(/const (\w+)=new \w+,(\w+)=new \w+;function (\w+)\(e,t\)\{function n\(e,t\)/)
  assert.ok(m,'three.js lays out the values elsewhere now')
  const from=three.indexOf(`function ${m[3]}(`,m.index)
  let at=three.indexOf('{',from),deep=0
  do{deep+=three[at]==='{'?1:three[at]==='}'?-1:0;at++}while(deep)
  const text=three.slice(from,at),back=text.match(/\.side===(\w+)&&/)[1]
  return new Function(m[1],m[2],back,text+';return '+m[3])(new T.Euler(),new T.Matrix4(),T.BackSide)
}
const flat=b=>Object.fromEntries(Object.entries(b).map(([k,{value:v}])=>[k,v?.isTexture?v.uuid:v?.toArray?v.toArray():v]))
const picture=(x=0)=>{const t=new T.Texture();t.offset.set(x,.25);t.repeat.set(2,3);t.rotation=x;return t}
const list=type=>T.UniformsUtils.clone(W.ShaderLib[{MeshStandardMaterial:'standard',MeshLambertMaterial:'lambert',MeshBasicMaterial:'basic',MeshDepthMaterial:'depth',SpriteMaterial:'sprite'}[type]].uniforms)
const paints=[
  new T.MeshStandardMaterial({color:0x336699,roughness:.3,metalness:.2,emissive:0x112233,emissiveIntensity:2,opacity:.5,transparent:true}),
  new T.MeshStandardMaterial({map:picture(1),alphaMap:picture(2),bumpMap:picture(3),bumpScale:4,normalMap:picture(4),normalScale:new T.Vector2(2,-1),emissiveMap:picture(5),roughnessMap:picture(6),
    metalnessMap:picture(7),aoMap:picture(8),aoMapIntensity:.4,lightMap:picture(9),lightMapIntensity:3,displacementMap:picture(10),displacementScale:2,displacementBias:.1,alphaTest:.5,side:T.BackSide}),
  new T.MeshLambertMaterial({color:0xff8800,map:picture(1),specularMap:picture(2),emissive:0x445566}),
  new T.MeshBasicMaterial({color:0x123456,map:picture(1),aoMap:picture(2),lightMap:picture(3),alphaTest:.2}),
  new T.MeshDepthMaterial({map:picture(1),alphaTest:.3,alphaMap:picture(2)}),
  new T.SpriteMaterial({color:0xabcdef,map:picture(1),alphaMap:picture(2),alphaTest:.1,rotation:2,opacity:.7})]
test('a paint\'s values are laid out as three.js lays them out',()=>{
  const Values=own(),skies=[null,{isTexture:true,uuid:'soft'},{isTexture:true,uuid:'cube',isCubeTexture:true,isRenderTargetTexture:false},{isTexture:true,uuid:'drawn',isCubeTexture:true,isRenderTargetTexture:true}]
  for(const m of paints)for(const envMap of m.isMeshStandardMaterial?skies:[null]){
    assert.equal(known(m),true)
    const state={envMap,envMapRotation:new T.Euler(.1,.2,.3)},a=list(m.type),b=list(m.type)
    Values({},{get:()=>state}).refreshMaterialUniforms(a,m,1,1,null);values(sheet(Object.keys(b),b,!!m.isMeshStandardMaterial),m,state)
    assert.deepEqual(flat(b),flat(a),m.type)
  }
  for(const m of [new T.MeshPhysicalMaterial(),new T.ShaderMaterial(),new MeshPhongMaterial(),new T.LineBasicMaterial(),new T.MeshStandardMaterial({wireframe:true}),new T.MeshStandardMaterial({envMap:new T.Texture()})])assert.equal(known(m),false,m.type)
})
// What setProgram asks and tells in r182; another three.js: look at next-paint.js again.
test('three.js asks and tells what this counts on',()=>{
  const from=three.indexOf('this.renderBufferDirect='),text=three.slice(from,from+9000)
  const told=[...text.matchAll(/setValue\(\w+,"(\w+)"/g),...text.matchAll(/setOptional\(\w+,\w+,"(\w+)"/g)].map(q=>q[1])
  assert.deepEqual([...new Set(told)].sort(),['_gl_DrawID','batchingColorTexture','batchingIdTexture','batchingTexture','bindMatrix','bindMatrixInverse','boneTexture','center',
    'directionalShadowMap','isOrthographic','logDepthBufFC','modelMatrix','modelViewMatrix','normalMatrix','pointShadowMap','projectionMatrix','receiveShadow','spotShadowMap','toneMappingExposure','viewMatrix'])
  assert.deepEqual([...text.matchAll(/\.(\w+)\.needsUpdate=\w/g)].map(q=>q[1]),LIGHTS)
  for(const word of ['__version','lightsStateVersion','outputColorSpace','batching','instancing','skinning','instancingColor','instancingMorph','envMap','fog','numClippingPlanes','vertexAlphas','vertexTangents',
    'morphTargets','morphNormals','morphColors','toneMapping','morphTargetsCount'])assert.match(text,new RegExp('\\w\\.'+word+'\\b'),word)
})
function stage(){
  const log=[],camera=new T.PerspectiveCamera(),root=new T.Scene(),kept=new Map(),word=id=>({id,setValue:(gl,v)=>log.push(id)})
  const program={program:'P'},textures={resetTextureUnits:()=>log.push('slots')};root.fog=new T.Fog(0x102030,5,50)
  let target=null,inPlace=null
  const renderer={state:{useProgram(p){if(p===inPlace)return false;inPlace=p;log.push('program '+p);return true}},properties:{get:m=>kept.get(m)},getContext:()=>({}),getRenderTarget:()=>target,
    toneMapping:T.ACESFilmicToneMapping,toneMappingExposure:1.5,outputColorSpace:T.SRGBColorSpace,clippingPlanes:[],localClippingEnabled:false}
  const add=m=>{
    const uniforms=list(m.type),list1=Object.assign([{id:'opacity',setValue:()=>log.push('values')}],{packed:true,ids:Object.keys(uniforms)})
    const own={__version:m.version,outputColorSpace:T.SRGBColorSpace,toneMapping:T.ACESFilmicToneMapping,needsLights:!!m.isMeshStandardMaterial,lightsStateVersion:4,envMap:null,fog:root.fog,uniforms,uniformsList:list1,currentProgram:program}
    kept.set(m,own);return own
  }
  const u=Object.fromEntries(['projectionMatrix','viewMatrix','cameraPosition','isOrthographic','receiveShadow','toneMappingExposure'].map(n=>[n,word(n)]))
  return {renderer,log,camera,root,add,u,given:{textures},to:t=>target=t}
}
test('it is asked whether anything three.js looks at is another than it was',()=>{
  const {renderer,camera,root,add,given}=stage(),paint=nextPaint(renderer,given),a=new T.MeshStandardMaterial(),b=new T.MeshStandardMaterial(),plain=new T.MeshBasicMaterial()
  add(a);const own=add(b);add(plain)
  assert.equal(paint.may(camera,root,b,own),false,'nothing is known of the pass yet')
  paint.told(camera,root,plain);assert.equal(paint.may(camera,root,b,own),false,'nor of its lights and sky')
  paint.told(camera,root,a);assert.equal(paint.may(camera,root,b,own),true)
  assert.equal(paint.may(new T.PerspectiveCamera(),root,b,own),false);assert.equal(paint.may(camera,null,b,own),false)
  for(const [k,v] of [['__version',9],['outputColorSpace','other'],['toneMapping',0],['lightsStateVersion',5],['envMap',{}],['fog',null],['uniformsList',null]]){
    const was=own[k];own[k]=v;assert.equal(paint.may(camera,root,b,own),false,k);own[k]=was;assert.equal(paint.may(camera,root,b,own),true)
  }
  b.needsUpdate=true;assert.equal(paint.may(camera,root,b,own),false);own.__version=b.version
  renderer.clippingPlanes.push({});assert.equal(paint.may(camera,root,b,own),false);renderer.clippingPlanes.length=0
  paint.forget();assert.equal(paint.may(camera,root,b,own),false)
  given.textures=null;paint.told(camera,root,a);assert.equal(paint.may(camera,root,b,own),false)
})
test('the camera and the lights are told with another program, the paint each time',()=>{
  const {renderer,camera,root,add,u,given,log}=stage(),paint=nextPaint(renderer,given),m=new T.MeshStandardMaterial({color:0xff0000}),own=add(m),o=new T.Mesh(new T.BufferGeometry(),m)
  o.receiveShadow=true;paint.told(camera,root,m);paint.put(camera,root,m,o,own,u)
  assert.deepEqual(log,['slots','program P','projectionMatrix','viewMatrix','cameraPosition','isOrthographic','receiveShadow','toneMappingExposure','values'])
  assert.equal(own.uniforms.directionalLights.needsUpdate,true);assert.equal(own.receiveShadow,true)
  assert.equal(own.uniforms.fogNear.value,5);assert.equal(own.uniforms.fogColor.value.getHex(T.SRGBColorSpace)>0,true);assert.equal(own.uniforms.diffuse.value.r,1)
  log.length=0;paint.put(camera,root,m,o,own,u)
  assert.deepEqual(log,['slots','receiveShadow','toneMappingExposure','values']);assert.equal(own.uniforms.directionalLights.needsUpdate,false)
})
