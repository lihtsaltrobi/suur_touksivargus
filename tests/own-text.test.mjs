// B2298: a material as a whole WebGPU program without three.js's node system (own/text.js, own/places.js). That a device takes the texts,
// and that the pixels are today's, dev/shots.mjs looks at in the game (own against webgl).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {makeText,CAMERA,HEAD,fillCamera,fillHead,fillOwn,squares} from '../public/own/text.js'
import {table,read,readOne,put,sizeOf,ROOM,FIXED} from '../public/own/places.js'
import {SEED,MANY} from '../public/own/seed.js'
import {dfg} from '../public/own/dfg.js'
import {shadowWgsl} from '../public/own/shadow-text.js'
import {tiers} from '../public/shadow-rules.js'
import {T,batch,box,vehicle} from '../public/art.js'
import {MeshPhongMaterial,MeshToonMaterial} from '../public/vendor/three.core.min.js' // what the game has no use for, but the renderer can draw
import {fadeByInstance,fadeDepth,faded} from '../public/fade-art.js'
import {standIns} from '../public/throng-art.js'
import {varied} from '../public/material-variety.js'
import {grimy} from '../public/grime.js'
import {worn} from '../public/wear.js'
import {wetted} from '../public/wet.js'
import {skinPaint} from '../public/weld.js'
import {seaMaterial,pondMaterial} from '../public/sea.js'
import {chunks as haze,patchFog} from '../public/aerial-rules.js'
import {cityMirror} from '../public/city-mirror.js'
import {patchChunks} from '../public/skylight-rules.js'
import {translator} from '../public/own/gl-text.js'
import '../public/near-light.js'
import '../public/cloudshade.js'
import '../public/wall-light.js'
import '../public/mist.js'

// The light of the game: the rooms' and lamps' (near-light.js), the clouds' shadows, the light from the walls and the mist put themselves there
// when they are read; the haze (aerial.js) and the sky (skylight.js) want a page, so what they do is done here.
const C=T.ShaderChunk,v4=()=>({value:new T.Vector4()});C.fog_pars_vertex+=haze.parsVertex;C.fog_vertex+=haze.vertex;C.fog_pars_fragment+=haze.parsFragment;C.fog_fragment=patchFog(C.fog_fragment)
Object.assign(T.UniformsLib.fog,Object.fromEntries(['Zenith','Mid','Horizon','Glow','Sun','Air','Tone'].map(n=>['aerial'+n,v4()])))
for(const m of [seaMaterial,pondMaterial])Object.assign(m.uniforms,T.UniformsLib.fog)
Object.assign(C,patchChunks(C));T.UniformsLib.skylight={envMap:{value:new T.DataTexture(new Uint8Array(4),1,1)},envMapIntensity:{value:1},skyFill:{value:Array.from({length:9},()=>new T.Vector3())},...cityMirror}

const sun=new T.DirectionalLight(),hemi=new T.HemisphereLight(),lamp=new T.PointLight(0xffffff,3,20),cone=new T.SpotLight();sun.castShadow=true
const none={hemi:[],sun:[],point:[],spot:[],probe:[]},lights={...none,sun:[sun],hemi:[hemi]}
const n=tiers[0].length,shade={sun,n,program:{fragment:shadowWgsl(tiers[0])},uniforms:{csmMatrix:{value:tiers[0].map(()=>new T.Matrix4())},csmSet:{value:tiers[0].map(()=>new T.Vector4())},csmWay:{value:new T.Vector3()},...Object.fromEntries(tiers[0].map((_,i)=>['csmMap'+i,{value:Object.assign(new T.DepthTexture(4,4),{compareFunction:T.LessEqualCompare})}]))}}
const scene=new T.Scene(),fog=new T.Fog(0xffffff,1,100)
const screen={kind:'colour',screen:true,tone:T.ACESFilmicToneMapping,srgb:true,fog,lights,shade},room={...screen,screen:false,tone:0,srgb:false},shadow={kind:'shadow',lights:none}
const mesh=(m,g=new T.BoxGeometry())=>Object.assign(new T.Mesh(g,m),{receiveShadow:true})
const many=(m,g=new T.BoxGeometry(),tint=true)=>{const i=new T.InstancedMesh(g,m,2);if(tint)i.setColorAt(0,new T.Color());return i}
const painted=()=>{const g=new T.BoxGeometry();g.setAttribute('color',new T.BufferAttribute(new Float32Array(72),3));return g}
const figure=(m,bones=3)=>{const g=new T.BoxGeometry(),n=g.attributes.position.count;g.setAttribute('skinIndex',new T.Uint16BufferAttribute(new Uint16Array(4*n),4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(new Float32Array(4*n),4))
  const o=new T.SkinnedMesh(g,m);o.bind(new T.Skeleton(Array.from({length:bones},()=>new T.Bone())),new T.Matrix4());return o}
const map=()=>new T.DataTexture(new Uint8Array(4),1,1)
// Every kind of thing the game draws.
function things(){
  const g=new T.Group();box(g,0xff0000,0,0,0,1,1,1);batch(g,0,()=>0)
  const thing=g.children.find(o=>o.isInstancedMesh),car=vehicle(new T.Group(),'Car').children[0]
  const wall=wetted(worn(varied(grimy(new T.MeshStandardMaterial({vertexColors:true})),'building'),'wall',12),'building')
  const fading=mesh(new T.MeshBasicMaterial());fading.customDepthMaterial=fadeDepth()
  const all={basic:mesh(new T.MeshBasicMaterial({map:map(),transparent:true})),cut:mesh(new T.MeshBasicMaterial({map:map(),alphaTest:.5})),basicMany:many(new T.MeshBasicMaterial()),
    standard:mesh(new T.MeshStandardMaterial()),glowing:mesh(new T.MeshStandardMaterial({map:map(),emissiveMap:map(),side:T.DoubleSide})),flat:mesh(new T.MeshStandardMaterial({flatShading:true})),painted:mesh(new T.MeshStandardMaterial({vertexColors:true}),painted()),standardMany:many(new T.MeshStandardMaterial()),
    thing,walkers:standIns(4).mesh,car,wall:mesh(wall,painted()),person:mesh(skinPaint,painted()),copy:mesh(faded(car.material,.5),car.geometry),single:many(fadeByInstance(new T.MeshLambertMaterial())),
    figure:figure(new T.MeshStandardMaterial()),lambert:mesh(new T.MeshLambertMaterial()),phong:mesh(new MeshPhongMaterial()),physical:mesh(new T.MeshPhysicalMaterial()),matcap:mesh(new T.MeshMatcapMaterial({matcap:map()})),
    sprite:new T.Sprite(new T.SpriteMaterial({map:map()})),line:new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(1,0,0)]),new T.LineBasicMaterial()),sea:mesh(seaMaterial,new T.PlaneGeometry()),pond:mesh(pondMaterial,new T.PlaneGeometry()),fading}
  for(const o of Object.values(all))o.receiveShadow=true
  return all
}
const ways=[...new Set([screen,room])]
// What the text says must be what the lists say.
function whole(p,name){
  const all=p.vertex+p.fragment
  assert.doesNotMatch(all,/@[a-z]\{|undefined|NaN|\[object/,name)
  assert.match(p.vertex,/@vertex fn main\(/,name);if(p.fragment)assert.match(p.fragment,/@fragment fn main\(/,name)
  assert.ok(p.attributes.length<=8,name);assert.ok(p.own.size%4===0&&p.own.size>=HEAD,name)
  const places=p.attributes.flatMap(a=>a.parts.map(q=>q.location));assert.deepEqual([...places].sort((a,b)=>a-b),places.map((_,i)=>i),name)
  for(const x of p.textures){assert.ok(all.includes(`@binding(${x.binding}) var t_`),name);assert.equal(all.includes(`@binding(${x.binding+1}) var s_`),x.sampler!==null,name+' '+x.name)}
  for(const e of p.commons)assert.ok('value' in e.wrapper&&e.at%4===0&&e.at<4*ROOM,name)
  const taken=new Set();for(const f of p.own.fields.slice(2)){assert.equal(typeof f.read,'function');assert.ok(f.at>=HEAD&&f.at<p.own.size,name);assert.ok(!taken.has(f.at),name);taken.add(f.at)}
}

test('every kind of thing has a whole program, on the screen, in a picture of a room and in the sun\'s maps',()=>{
  const x=makeText()
  for(const [name,o] of Object.entries(things())){
    for(const pass of ways){const p=x.programOf(o.material,o,scene,pass);whole(p,name);assert.ok(p.fragment);assert.equal(x.programOf(o.material,o,scene,pass),p,name)}
    if(o.isMesh&&!o.material.isShaderMaterial)whole(x.programOf(o.material,o,scene,shadow),name+' in the shadow')
  }
})
test('the texts and keys are the same in another run, whoever came first',()=>{
  const all=things(),names=Object.keys(all),keys=(x,list)=>Object.fromEntries(list.map(n=>[n,x.programOf(all[n].material,all[n],scene,screen).key]))
  // The first visit learns which names stand for several things (`time` of the sea and of the pond); from then on nothing moves.
  const one=makeText();keys(one,names);const kept=one.kept(),two=makeText({kept}),a=keys(two,names)
  for(const list of [names,[...names].reverse(),names.filter((_,i)=>i%3)]){const b=keys(makeText({kept}),list);for(const n of list)assert.equal(b[n],a[n],n)}
  assert.deepEqual(two.kept(),kept)
})
test('materials that differ only in their numbers and pictures share a program; what the text depends on parts them',()=>{
  const x=makeText(),of=(o,pass=screen)=>x.programOf(o.material,o,scene,pass),S=o=>mesh(new T.MeshStandardMaterial(o))
  assert.equal(of(S({color:1,map:map()})),of(S({color:2,roughness:.3,map:map()})))
  assert.equal(of(figure(new T.MeshStandardMaterial(),3)),of(figure(new T.MeshStandardMaterial(),30)))
  for(const other of [S({map:map()}),S({side:T.DoubleSide}),S({flatShading:true}),S({transparent:true}),many(new T.MeshStandardMaterial()),figure(new T.MeshStandardMaterial())])assert.notEqual(of(other),of(S()))
  assert.notEqual(of(S()),of(S(),{...screen,lights:{...lights,point:[lamp]}}));assert.notEqual(of(S()),of(S(),{...screen,fog:null}))
  const p=of(figure(new T.MeshStandardMaterial()));assert.equal(p.bones,32);assert.match(p.vertex,/@group\(3\) @binding\(0\) var<uniform> bones:array<mat4x4<f32>,32>/)
})
test('a shadow has pixels only where holes are cut',()=>{
  const x=makeText(),of=o=>x.programOf(o.material,o,scene,shadow),{cut,standard,fading,basic}=things()
  assert.equal(of(standard).fragment,'');assert.equal(of(basic).fragment,'','a picture alone cuts nothing');assert.match(of(cut).fragment,/discard/);assert.match(of(fading).fragment,/discard/)
})
test('what is not written is said by name',()=>{
  const x=makeText(),of=(o,pass=screen)=>()=>x.programOf(o.material,o,scene,pass)
  assert.throws(of(mesh(new T.MeshStandardMaterial({normalMap:map()}))),/normalMap/);assert.throws(of(mesh(new MeshToonMaterial())),/MeshToonMaterial/)
  assert.throws(of(mesh(new T.MeshPhysicalMaterial({transmission:1}))),/transmission/);assert.throws(of(new T.Points(new T.BoxGeometry(),new T.PointsMaterial())),/squares/)
  const other=new T.SpotLight();other.castShadow=true;assert.throws(of(mesh(new T.MeshStandardMaterial()),{...screen,lights:{...lights,spot:[other]}}),/shadows/)
})
test('a thing\'s own block and the camera\'s are filled as the text reads them',()=>{
  const x=makeText(),o=mesh(new T.MeshStandardMaterial({color:new T.Color(.25,.5,.75),roughness:.375,opacity:.5}));o.position.set(1,2,3);o.scale.set(2,1,1);o.updateMatrixWorld()
  const p=x.programOf(o.material,o,scene,screen),data=new Float32Array(p.own.size);fillHead(data,0,o.matrixWorld);fillOwn(p,data,0,o,o.material,{})
  assert.deepEqual([...data.slice(12,15)],[1,2,3]);assert.equal(data[16],.5);const at=n=>p.own.fields.find(f=>f.name===n).at
  assert.deepEqual([...data.slice(at('color'),at('color')+3)],[.25,.5,.75]);assert.equal(data[at('roughness')],.375);assert.equal(data[at('opacity')],.5)
  const c=new T.PerspectiveCamera();c.position.set(4,5,6);c.updateMatrixWorld();const d=fillCamera(new Float32Array(CAMERA.size),c,640,360);assert.deepEqual([...d.slice(48,56)],[4,5,6,1,0,0,640,360])
})
test('the lights of a pass stand in the common block as its camera sees them',()=>{
  const x=makeText(),camera=new T.PerspectiveCamera();camera.position.set(0,0,10);camera.updateMatrixWorld();lamp.position.set(0,0,0);lamp.updateMatrixWorld()
  const data=new Float32Array(4*ROOM);x.enter({...screen,lights:{...none,point:[lamp]}},{camera,scene,renderer:{toneMappingExposure:1}});const [from,to]=x.write(data)
  assert.ok(from<=4*FIXED.lights[0]&&to>from);assert.deepEqual([...data.slice(4*FIXED.lights[0],4*FIXED.lights[0]+16)],[3,3,3,20,0,0,0,2,0,0,-10,0,0,0,0,0]);assert.equal(x.write(data),null,'nothing new')
})
test('places: by name, one for one object, the same with what was kept; every type reads what was put',()=>{
  const a={value:1},b={value:new T.Matrix4()},c={value:2},t=table({seed:{},many:[]}),at=t.place('one','float',a)
  assert.equal(t.place('one','float',a),at);assert.equal(t.place('one','float',c),-1,'another object is the draw\'s own');const m=t.place('turn','mat4',b);assert.ok(m>=0&&m+4<=ROOM)
  const next=table({seed:{},many:[],kept:t.kept()});assert.equal(next.place('turn','mat4',b),m);assert.equal(next.place('one','float',a),-1,'and from the first on the next time')
  const names=Array.from({length:60},(_,i)=>'n'+i),u=table({seed:{},many:[]}),v=table({seed:{},many:[],kept:null});for(const n of names)u.place(n,'vec4',a)
  const kept=table({seed:{},many:[],kept:u.kept()});for(const n of [...names].reverse())assert.equal(kept.place(n,'vec4',a),u.names.get(n).at);assert.ok(v)
  assert.equal(read('own',30,'vec2'),'own[7].zw');assert.equal(read('own',28,'mat3'),'mat3x3<f32>(own[7].xyz,own[8].xyz,own[9].xyz)');assert.equal(readOne('own',8,'vec4[3]','i'),'own[2+i]');assert.equal(sizeOf('mat4[4]'),16)
  const d=new Float32Array(32);assert.ok(put(d,0,'vec3',new T.Color(.5,1,0)));assert.ok(!put(d,0,'vec3',new T.Color(.5,1,0)));put(d,4,'mat3',new T.Matrix3().set(1,2,3,4,5,6,7,8,9));assert.deepEqual([...d.slice(4,15)],[1,4,7,0,2,5,8,0,3,6,9])
  put(d,16,'vec4[2]',[new T.Vector4(1,2,3,4),new T.Vector4(5,6,7,8)]);assert.deepEqual([...d.slice(16,24)],[1,2,3,4,5,6,7,8])
  const taken=new Uint8Array(ROOM);for(const [n,[at,size]] of Object.entries(SEED)){assert.ok(!MANY.includes(n));for(let i=at;i<at+size;i++){assert.ok(!taken[i],n);taken[i]=1}}
})
test('the table of the sheen is three.js\'s',()=>{
  const {image}=dfg();assert.equal(image.width,16);assert.equal(image.height,16);assert.equal(image.data.length,512)
})
test('nothing here loads three.js\'s WebGPU build or a device',()=>{
  const dir=new URL('../public/own/',import.meta.url)
  for(const f of ['text','places','seed','dfg','light-text','patches'])assert.doesNotMatch(readFileSync(new URL(f+'.js',dir),'utf8').replace(/^\s*\/\/.*$/gm,''),/three\.webgpu|navigator|requestDevice/,f)
  assert.equal(typeof squares,'function')
})
test('every set of lights the game has gives every kind of surface a whole program',()=>{
  const x=makeText(),sky=new T.HemisphereLight();sky.userData.skylight=true;scene.userData.skylight=true
  try{for(const [name,o] of Object.entries(things()))for(const l of [{...lights,hemi:[sky]},{...lights,hemi:[sky],spot:[cone],point:[lamp]},{...none,ambient:[new T.AmbientLight()],point:[lamp]},none]){
    const p=x.programOf(o.material,o,scene,{...screen,lights:l});whole(p,name)
    if(l.hemi[0]&&name==='standard')assert.match(p.fragment,/mirrorLight\(/,'it mirrors the sky')
  }}finally{delete scene.userData.skylight}
})
test('B2307: WebGL2 has a text for each of them too, with no more pictures than every card takes',async()=>{
  const translate=await translator(await WebAssembly.compile(readFileSync(new URL('../public/tuum/tuum-gl.wasm',import.meta.url)))),x=makeText(),seen=new Set()
  for(const [name,o] of Object.entries(things()))for(const way of [...ways,shadow]){
    const p=x.programOf(o.material,o,scene,way);if(seen.has(p.key))continue
    seen.add(p.key);const v=translate(p.vertex,true,'main',true),f=p.fragment?translate(p.fragment,false,'main',true):{pictures:[],blocks:[]}
    assert.ok(v.pictures.length<=16&&f.pictures.length<=16,name+': pictures '+f.pictures.length);assert.ok(v.blocks.length<=12&&f.blocks.length<=12,name)
  }
  assert.ok(seen.size>20,'programs: '+seen.size)
})
