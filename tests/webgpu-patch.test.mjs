// B1674: the material patches under WebGPU: their GLSL as WGSL (glsl-wgsl.js) and how they come together (webgpu-patch.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {preprocess,translate,packVaryings,tokens,wgslType,sum,SPLIT} from '../public/glsl-wgsl.js'
import {bakeShader,bakeVertex} from '../public/sky-mirror-rules.js'
import {patchText,wholeText,wgslOf,definesOf,isPatched,endWgsl,fit,refit,plainNames,boneRoom} from '../public/webgpu-patch.js'
import {T,batch,box,vehicle} from '../public/art.js'
import {fadeByInstance,fadeDepth,faded} from '../public/fade-art.js'
import {standIns} from '../public/throng-art.js'
import {arrivalFade} from '../public/arrival-fade.js'
import {rolloff} from '../public/light-rules.js'
import {varied} from '../public/material-variety.js'
import {grimy} from '../public/grime.js'
import {worn} from '../public/wear.js'
import {wetted} from '../public/wet.js'
import {skinPaint} from '../public/weld.js'
import {seaMaterial,pondMaterial} from '../public/sea.js'
import {covers} from '../public/cover.js'
import {chunks as hazeChunks,patchFog} from '../public/aerial-rules.js'
import {skyShader,bodiesShader} from '../public/sky-rules.js'
import {envShader} from '../public/skylight-rules.js'
import {roomShader} from '../public/room-mirror-rules.js'
import {glsl as wetGlsl} from '../public/wet-rules.js'
import * as streaks from '../public/wet-reflect-rules.js'
import {decal} from '../public/road-layers.js'

const public_=new URL('../public/',import.meta.url),read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const run=(src,o)=>translate(preprocess(src,o?.defines),o)
const main=(body,o)=>run(`uniform float k;uniform vec3 tint;uniform sampler2D pic;uniform float open[4];varying vec2 vAt;\nvoid main(){${body}}`,o)
const flat=s=>s.replace(/\s+/g,'')
const translated=(m,o)=>{const t=patchText(m);return {t,w:wgslOf(t,definesOf(m,o,{fog:{}}))}}
const mesh=(m,g=new T.BoxGeometry())=>new T.Mesh(g,m),many=(m,g=new T.BoxGeometry())=>{const i=new T.InstancedMesh(g,m,2);i.setColorAt(0,new T.Color());return i}

test('GLSL text: comments and marks, and the defines',()=>{
  assert.deepEqual(tokens('a+=.5; // x\n').map(t=>t.v),['a','+=','.5',';'])
  assert.throws(()=>tokens('a # b'),/GLSL text/)
  const s='#define A 2\n#ifdef USE_MAP\nmap;\n#elif defined(B)&&A>1\nb A;\n#else\nnone;\n#endif'
  assert.equal(preprocess(s,{USE_MAP:''}).trim(),'map;');assert.equal(preprocess(s,{B:''}).trim(),'b 2;');assert.equal(preprocess(s).trim(),'none;')
  assert.throws(()=>preprocess('#include <common>'),/unresolved/)
})
test('types, uniforms and the outermost variables of main',()=>{
  assert.equal(wgslType('vec3'),'vec3<f32>');assert.equal(wgslType('uvec2'),'vec2<u32>');assert.equal(wgslType('mat3'),'mat3x3<f32>');assert.equal(wgslType('float[3]'),'array<f32,3>')
  const t=main('vec3 c=tint*k+open[2]+texture2D(pic,vAt).rgb;{float deep=c.x;c.r=deep;}')
  assert.match(t.code,/var<private> g_c:vec3<f32>;/,'the parts of main share it')
  assert.match(flat(t.parts[0]),/g_c=\(\(\(@u\{tint\}\*@u\{k\}\)\+@u\{open\}\[2\]\.x\)\+textureSample\(@t\{pic\},@s\{pic\},g_vAt\)\.xyz\);/)
  assert.match(t.parts[0],/var g_deep:f32=g_c\.x;/)
  assert.deepEqual(t.uniforms,{k:'float',tint:'vec3',pic:'sampler2D',open:'float[4]'});assert.ok(t.used.has('vAt'));assert.ok(!t.written.has('vAt'))
  // Without smooth sampling the texture has no sampler in the shader; in the vertex shader no screen-space changes.
  assert.match(main('vec4 a=texture2D(pic,vAt);',{near:['pic']}).parts[0],/gl_near\(@t\{pic\},g_vAt\)/)
  assert.match(main('vec4 a=texture2D(pic,vAt);',{stage:'vertex'}).parts[0],/textureSampleLevel/)
  assert.throws(()=>main('float a=fwidth(k);',{stage:'vertex'}),/fwidth/)
  // What the mesh brings (attributes) and what crosses to the fragment shader (varyings) are told apart.
  const v=run('attribute float slush;attribute vec4 meet;varying float vSlush;void main(){vSlush=slush+meet.x;}',{stage:'vertex'})
  assert.deepEqual(v.attributes,{slush:'float',meet:'vec4'});assert.deepEqual(v.varyings,{vSlush:'float'})
})
test('what GLSL allows and WGSL does not',()=>{
  const p=s=>flat(main(s).parts[0])
  assert.match(p('vec4 c=vec4(1.);c.rgb*=k;'),/\{lets_1=\(g_c\.xyz\*@u\{k\}\);g_c\.x=s_1\.x;g_c\.y=s_1\.y;g_c\.z=s_1\.z;\}/)
  assert.match(p('float a=k>.5?1.:2.;'),/g_a=select\(2\.,1\.,\(@u\{k\}>\.?0?\.5\)\);/)
  assert.match(p('vec3 a=max(tint,0.);'),/max\(@u\{tint\},vec3<f32>\(0\.\)\)/)
  assert.match(p('bool same=tint==vec3(0.);'),/all\(@u\{tint\}==/)
  const t=run('void both(float a,out float b){a+=1.;b=a;}\nvoid main(){float x;both(2.,x);for(int i=0;i<3;i++){if(i==1)continue;x+=float(i);}}')
  assert.match(t.code,/fn g_both\(i_a:f32,g_b:ptr<function,f32>\)\{var g_a=i_a;/);assert.match(t.code,/\(\*g_b\)=g_a;/)
  assert.match(t.parts[0],/var o_1:f32=g_x;g_both\(2\.,&o_1\);g_x=o_1;/);assert.match(t.parts[0],/for\(;\(g_i<3\);g_i\+\+\)/)
  // Falling edges are fine in every GLSL driver, but not in WGSL's own smoothstep.
  assert.match(main('float a=smoothstep(1.,0.,k);').parts[0],/gl_smoothstep_float\(1\.,0\.,/)
  assert.throws(()=>main('float a=tint;'),/float a = vec3/);assert.throws(()=>main('float a=nothing;'),/unknown name nothing/)
  assert.deepEqual(run(`void main(){float a=1.;${SPLIT};a=2.;}`).parts.map(flat),['g_a=1.;','g_a=2.;'])
})
test('varyings share vec4 slots',()=>{
  const {slots,list}=packVaryings([['a','float'],['b','vec3'],['c','vec2'],['d','vec2'],['e','vec4']])
  assert.equal(slots,3);for(const v of list)assert.ok(v.at+v.size<=4)
  const seen=new Set();for(const v of list)for(let k=0;k<v.size;k++){const at=v.slot+','+(v.at+k);assert.ok(!seen.has(at));seen.add(at)}
})
test('B1982: the packed numbers are what three.js reads, of every kind of array, and it is not asked for each',()=>{
  const kinds=[[Float32Array,0],[Uint8Array,1],[Int8Array,1],[Uint16Array,1],[Int16Array,1],[Uint32Array,1],[Int32Array,1],[Uint16Array,0],[Int16Array,0],[Uint8ClampedArray,0]]
  for(const [Kind,normalized] of kinds)for(const each of [false,true]){
    const n=7,g=new T.BufferGeometry(),A=each?T.InstancedBufferAttribute:T.BufferAttribute,top=Kind===Float32Array?3.7:2**(Kind.BYTES_PER_ELEMENT*8-(Kind.name[0]==='I'?1:0))-1
    const some=k=>Kind.from({length:n*k},(_,i)=>i===0&&Kind.name[0]==='I'?-top-1:i%3===1?top:i*top/(n*k))
    for(const [name,k] of [['a',1],['b',2],['c',2],['d',1]])g.setAttribute(name,new A(some(k),k,!!normalized))
    let asked=0;for(const a of Object.values(g.attributes)){const get=a.getComponent;a.getComponent=function(...q){asked++;return get.apply(this,q)}}
    fit(g,2);assert.equal(asked,0,Kind.name);const p=g.packed;assert.deepEqual(Object.keys(p).sort(),['a','b','c','d'])
    const same=()=>{for(const [k,{slot,at,size}] of Object.entries(p))for(let i=0;i<n;i++)for(let c=0;c<size;c++)assert.equal(g.attributes['pack'+slot].getComponent(i,at+c),Math.fround(g.attributes[k].getComponent(i,c)),Kind.name+' '+k)}
    same();g.attributes.b.array[3]=1;g.attributes.b.needsUpdate=true;asked=0;refit(g);assert.equal(asked,0);same()
  }
  // Of a buffer that several share.
  const g=new T.BufferGeometry(),all=new T.InterleavedBuffer(Float32Array.from({length:40},(_,i)=>i/3),8);for(const [name,k,at] of [['a',2,1],['b',1,5]])g.setAttribute(name,new T.InterleavedBufferAttribute(all,k,at))
  g.setAttribute('e',new T.BufferAttribute(new Uint8Array(5).fill(9),1));fit(g,1);const of=g.packed?.e;assert.ok(of);for(let i=0;i<5;i++)assert.equal(g.attributes['pack'+of.slot].getComponent(i,of.at),9)
})
test('a mesh with more attributes than the device has buffers gets its small ones packed',()=>{
  const g=new T.PlaneGeometry(),set=(n,size,each)=>g.setAttribute(n,new (each?T.InstancedBufferAttribute:T.BufferAttribute)(Float32Array.from({length:4*size},(_,i)=>i+n.length/10),size))
  set('meet',4);set('reach',2);set('rank',1);set('along',1);set('grime',2,true);set('far',1,true);set('seed',1,true)
  fit(g,10);assert.equal(g.packed,null,'all of them fit');assert.equal(g.attributes.pack0,undefined)
  fit(g,8);const p=g.packed;assert.deepEqual(Object.keys(p).sort(),['along','far','grime','rank','reach','seed'])
  assert.equal(g.attributes.pack0.isInstancedBufferAttribute,undefined);assert.equal(g.attributes.pack1.isInstancedBufferAttribute,true)
  const same=()=>{for(const [n,{slot,at,size}] of Object.entries(p))for(let i=0;i<4;i++)for(let k=0;k<size;k++)assert.equal(g.attributes['pack'+slot].getComponent(i,at+k),g.attributes[n].getComponent(i,k),n)}
  same();const v=g.attributes.pack1.version
  refit(g);assert.equal(g.attributes.pack1.version,v,'nothing new, nothing sent')
  g.attributes.far.setX(2,99);g.attributes.far.needsUpdate=true;refit(g);same();assert.equal(g.attributes.pack1.version,v+1);assert.equal(g.attributes.pack0.version,0)
  // A step of 1 byte cannot be read: always packed, as the number it stands for.
  const tree=new T.PlaneGeometry();tree.setAttribute('treeFade',new T.Int8BufferAttribute([127,-127,0,127],1,true));fit(tree,8)
  assert.deepEqual([0,1,2].map(i=>tree.attributes.pack0.getX(i)),[1,-1,0]);assert.deepEqual(Object.keys(tree.packed),['treeFade'])
  // B1676: nor one of 3 bytes: the colours of the hand with the phone.
  const hand=new T.PlaneGeometry();hand.setAttribute('color',new T.Uint8BufferAttribute([255,0,51,0,255,0,0,0,255,255,255,255],3,true));fit(hand,8)
  assert.deepEqual(Object.keys(hand.packed),['color']);assert.equal(hand.packed.color.size,3);assert.deepEqual([0,1,2].map(k=>+hand.attributes.pack0.getComponent(0,k).toFixed(2)),[1,0,.2])
})
test('patches on one material keep their order and their uniforms',()=>{
  const level={value:1},m=new T.MeshStandardMaterial()
  const add=(name,line)=>{const before=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{before.call(m,s,r);s.uniforms[name]=level;s.fragmentShader=`uniform float ${name};\n`+s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+line)}}
  assert.equal(isPatched(m),false)
  // As in WebGL: a later patch at the same hook goes right after the hook, before the earlier one's lines.
  add('one','roughnessFactor*=one;');add('two','roughnessFactor+=two;')
  assert.equal(isPatched(m),true)
  const {t,w}=translated(m,mesh(m)),s=w.fragment.parts[0]
  assert.ok(s.indexOf('@u{two}')<s.indexOf('@u{one}'));assert.ok(s.indexOf('g_roughnessFactor=g_roughness')<s.indexOf('@u{two}'))
  assert.equal(t.uniforms.one,level,'the same object as in WebGL');assert.equal(t.late,false);assert.equal(w.fragment.parts.length,1)
})
test('a patch of the lit colour runs after the light, with the fog',()=>{
  const m=new T.MeshBasicMaterial();m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <fog_fragment>','gl_FragColor.rgb*=.5;\n#include <fog_fragment>')}
  const {t,w}=translated(m,mesh(m));assert.equal(t.late,true);assert.equal(w.fragment.parts.length,2)
  assert.ok(w.fragment.parts[1].indexOf('g_outgoingLight')<w.fragment.parts[1].indexOf('*0.5'));assert.match(w.fragment.parts[1],/g_fogFactor/)
})
test('no line of a patch gets lost',()=>{
  // The clouds (view.js) set the colour right before the opaque chunk.
  const patch=(M,at,line)=>{const m=new M();m.onBeforeCompile=s=>{assert.ok(s.fragmentShader.includes(at));s.fragmentShader=s.fragmentShader.replace(at,line+'\n'+at)};return m}
  for(const M of [T.MeshBasicMaterial,T.MeshLambertMaterial,T.MeshStandardMaterial]){
    const m=patch(M,'#include <opaque_fragment>','outgoingLight=vec3(.25);'),{t,w}=translated(m,mesh(m))
    assert.equal(t.late,true);const s=flat(w.fragment.parts[1]);assert.ok(s.indexOf('g_outgoingLight=vec3<f32>(0.25)')<s.indexOf('g_gl_FragColor='),M.name+s)
    assert.throws(()=>patchText(patch(M,'#include <aomap_fragment>','outgoing=1.;')),/within the lighting/)
  }
})
test('the ported materials translate whole, with every uniform and few varyings',()=>{
  const g=new T.Group();box(g,0xff0000,0,0,0,1,1,1);batch(g,0,()=>0)
  const thing=g.children.find(o=>o.isInstancedMesh),walkers=standIns(4).mesh,car=vehicle(new T.Group(),'Car').children[0]
  const wall=wetted(worn(varied(grimy(new T.MeshStandardMaterial({vertexColors:true})),'building'),'wall'),'building')
  const painted=new T.BoxGeometry();painted.setAttribute('color',new T.BufferAttribute(new Float32Array(72),3))
  const list={thing,walkers,car,person:mesh(skinPaint,painted),copy:mesh(faded(car.material,.5),car.geometry),arriving:arrivalFade(50,5).apply(vehicle(new T.Group(),'Car').children[0]),wall:mesh(wall,painted),shade:many(fadeDepth()),single:many(fadeByInstance(new T.MeshLambertMaterial()))}
  assert.ok(translated(skinPaint,list.person).w.fragment.uniforms.carFigure,'B1716: the walkers\' own light at night')
  for(const [n,o] of Object.entries(list)){
    const {t,w}=translated(o.material,o)
    for(const a of w.vertex.used)if(!(a in w.vertex.varyings)&&a in o.geometry.attributes)assert.ok(a in w.vertex.attributes||['position','normal','uv','color'].includes(a),n+' '+a)
    for(const u of Object.keys({...w.vertex.uniforms,...w.fragment.uniforms}))assert.ok(u in t.uniforms||u==='map'||u==='mapTransform',n+' '+u)
    assert.ok(w.pack.slots<=8,n+' '+w.pack.slots);assert.ok(!/undefined|NaN/.test(w.vertex.code+w.fragment.code+w.vertex.parts+w.fragment.parts),n)
  }
})
test('the end of a material is WebGL\'s: the curve, sRGB, then the fog',()=>{
  const before=T.ShaderChunk.tonemapping_pars_fragment
  T.ShaderChunk.tonemapping_pars_fragment=before.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',rolloff)
  const order=(s,...all)=>{const at=all.map(a=>s.indexOf(a));assert.ok(at.every((v,i)=>v>=0&&(!i||v>at[i-1])),all+' '+at)}
  try{
    const t=endWgsl(true,'CustomToneMapping');assert.match(t.code,/f_peak<0\.76/);assert.equal(t.uniforms.toneMappingExposure,'float')
    assert.ok(!/AgX|ACES/.test(t.code),'only the curve in use')
    order(t.parts[0],'f_toneMapping(','f_linearToOutputTexel(','f_fogFactor')
    const plain=endWgsl(false,'linear');assert.ok(!/toneMapping|fog/i.test(plain.code+plain.parts[0]));assert.match(plain.parts[0],/f_linearToOutputTexel\(/)
    // Into a render target: linear, as in WebGL.
    assert.ok(!/linearToOutputTexel|toneMapping/.test(endWgsl(true,'').parts[0]))
    for(const c of ['AgXToneMapping','ACESFilmicToneMapping'])endWgsl(true,c)
    // The same where a patch works on the lit colour, before or after the curve.
    const m=new T.MeshBasicMaterial();m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <fog_fragment>','gl_FragColor.rgb*=.5;\n#include <fog_fragment>')}
    const o=mesh(m),w=wgslOf(patchText(m),definesOf(m,o,{fog:{}}),[],'CustomToneMapping')
    order(w.fragment.parts[1],'g_toneMapping(','g_linearToOutputTexel(','*0.5','g_fogFactor')
  }finally{T.ShaderChunk.tonemapping_pars_fragment=before}
})
test('every file with a patch is in the table of docs/webgpu-migration.md',()=>{
  const doc=read('../docs/webgpu-migration.md'),files=readdirSync(public_).filter(f=>f.endsWith('.js')&&!/^(webgpu-patch|glsl-wgsl|renderer-rules)\.js$/.test(f)&&/onBeforeCompile/.test(readFileSync(new URL(f,public_),'utf8')))
  for(const f of files)assert.match(doc,new RegExp('^\\| `'+f.replace('.','\\.')+'` \\|.*\\| (ported|drawn, not checked|left)[^|]*\\|$','m'),f)
})
// B1675: the ShaderMaterials. Those of files that need a page (view.js, skylight.js, wet-reflect.js) are made here from the files' own text.
const madeIn=(file,names)=>{
  const s=read('../public/'+file),out=[]
  for(let at=s.indexOf('new T.ShaderMaterial({');at>=0;at=s.indexOf('new T.ShaderMaterial({',at+9)){
    let end=at,open=0,quoted=false
    do{const c=s[end++];if(c==='`')quoted=!quoted;else if(!quoted&&c==='(')open++;else if(!quoted&&c===')')open--;if(end>s.length)throw Error(file)}while(quoted||open||s[end-1]!==')')
    out.push(Function(...Object.keys(names),'return '+s.slice(at,end))(...Object.values(names)))
  }
  return out
}
const shieldOf=()=>{const o=new T.Object3D();covers({p:{},net:{send(){},now:()=>0},toast(){},w:{},resumed:true}).draw(o,{room:'city',safe:9000});return o.bubble}
function worldShaders(){
  const [dome]=madeIn('view.js',{T,skyShader,bodiesShader,skyUniforms:{},bodyUniforms:{}})
  const envScene={children:[{material:{vertexShader:'varying vec3 vWay;void main(){vWay=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'}}]}
  const [sky,room,baked]=madeIn('skylight.js',{T,skyShader,envShader,roomShader,envScene,u:{},r:{},bakeShader,bakeVertex,uniforms:{},text:skyShader+'\n'+envShader,looks:64})
  const {glsl,ROWS}=streaks,[streak]=madeIn('wet-reflect.js',{T,uniforms:{},decal,wetGlsl,glsl,ROWS})
  const plane=new T.PlaneGeometry(),road=many(streak,plane.clone())
  for(const n of ['shape','form','street','nearer','farther','rise0','rise1'])road.geometry.setAttribute(n,new T.InstancedBufferAttribute(new Float32Array(8),4))
  return {sea:mesh(seaMaterial,plane),pond:mesh(pondMaterial,plane),dome:mesh(dome,plane),shield:shieldOf(),streak:road,skyMap:mesh(sky,plane),roomMap:mesh(room,plane),bakedMap:mesh(baked,plane)}
}
function hazy(run){
  const C=T.ShaderChunk,names=['fog_pars_vertex','fog_vertex','fog_pars_fragment','fog_fragment'],before=names.map(n=>C[n])
  C.fog_pars_vertex+=hazeChunks.parsVertex;C.fog_vertex+=hazeChunks.vertex;C.fog_pars_fragment+=hazeChunks.parsFragment;C.fog_fragment=patchFog(C.fog_fragment)
  try{return run()}finally{names.forEach((n,i)=>C[n]=before[i])}
}
test('B1675: every ShaderMaterial of the world translates whole, on the screen and into a render target',()=>hazy(()=>{
  for(const [n,o] of Object.entries(worldShaders()))for(const look of ['','linear','ACESFilmicToneMapping']){
    const m=o.material,w=wgslOf(wholeText(m),definesOf(m,o,{fog:{}}),[],look)
    assert.equal(w.vertex.parts.length,1);assert.ok(w.vertex.written.has('gl_Position'),n);assert.ok(w.fragment.written.has('gl_FragColor'),n)
    assert.ok(w.pack.slots<=8,n+' '+w.pack.slots);assert.ok(!/undefined|NaN/.test(w.vertex.code+w.fragment.code+w.vertex.parts+w.fragment.parts),n)
    const encodes=/linearToOutputTexel\(/.test(w.fragment.parts[0]);assert.equal(encodes,look!==''&&/colorspace_fragment/.test(m.fragmentShader),n+' '+look)
  }
}))
test('B1675: every file with a ShaderMaterial is in the table, and the world\'s are ported',()=>{
  const doc=read('../docs/webgpu-migration.md'),files=readdirSync(public_).filter(f=>f.endsWith('.js')&&/new T\.ShaderMaterial\(/.test(readFileSync(new URL(f,public_),'utf8')))
  for(const f of files)assert.ok(new RegExp('^\\| `'+f.replace('.','\\.')+'` \\|.*\\| (ported|left)[^|]*\\|$','m').test(doc),f)
  assert.throws(()=>wholeText(new T.ShaderMaterial({fragmentShader:'#include <no_such_chunk>'})),/no chunk no_such_chunk/)
})
test('B1675: seven attributes of four numbers for each instance share one buffer (the streaks on the wet road)',()=>{
  const {streak}=worldShaders(),g=streak.geometry,names=['shape','form','street','nearer','farther','rise0','rise1']
  names.forEach((n,k)=>{for(let i=0;i<8;i++)g.attributes[n].array[i]=100*k+i})
  fit(g,7);assert.deepEqual(Object.keys(g.packed).sort(),[...names].sort())
  const buffers=new Set(names.map(n=>g.attributes['pack'+g.packed[n].slot].data));assert.equal(buffers.size,1);assert.equal([...buffers][0].isInstancedInterleavedBuffer,true)
  const same=()=>names.forEach(n=>{for(let i=0;i<2;i++)for(let k=0;k<4;k++)assert.equal(g.attributes['pack'+g.packed[n].slot].getComponent(i,k),g.attributes[n].getComponent(i,k),n)})
  same();const [data]=buffers,v=data.version;refit(g);assert.equal(data.version,v)
  g.attributes.nearer.setX(1,77);g.attributes.nearer.needsUpdate=true;refit(g);same();assert.equal(data.version,v+1)
})
test('WebGL never loads the bridge',()=>{
  const all=readdirSync(public_).filter(f=>f.endsWith('.js'))
  for(const f of all){const s=readFileSync(new URL(f,public_),'utf8');if(f!=='webgpu-patch.js'&&f!=='vertex-fit.js')assert.ok(!(['webgpu-shadows.js','webgpu-edges.js'].includes(f)?/from\s*['"]\.\/(webgpu-patch|webgpu-queue)\.js/:/from\s*['"]\.\/(webgpu-patch|webgpu-shadows|webgpu-edges|webgpu-points|glsl-wgsl|webgpu-queue|vertex-fit)\.js/).test(s),f)}
  const r=read('../public/renderer.js');assert.match(r,/if\(out\.renderer\)\{\s*if\(wanted\(\)\)renderer\.tuum=await load\(\)[^\n]*\s*;?\(await import\('\.\/webgpu-patch\.js'\)\)\.install\(W,renderer\)\s*renderer\.oneSubmit=\(await import\('\.\/webgpu-queue\.js'\)\)/)
})

test("a texture of the material's own is set for each object: three.js's setup() resets updateType, getUpdateType() stands",async()=>{
  const W=await import('../public/vendor/three.webgpu.min.js')
  class Plain extends W.TextureNode{constructor(){super(new T.Texture(),W.TSL.vec2(0));this.updateType=W.NodeUpdateType.OBJECT}}
  assert.equal(new Plain().getUpdateType(),W.NodeUpdateType.OBJECT)
  const own=/class OwnTexture extends TextureNode\{([\s\S]*?)\n  \}/.exec(read('../public/webgpu-patch.js'))[1]
  assert.match(own,/getUpdateType\(\)\{return NodeUpdateType\.OBJECT\}/)
})
test('B1879: the far skyline\'s own lines are WGSL too',async()=>{
  const {glsl}=await import('../public/skyline-rules.js')
  for(const stage of ['vertex','fragment']){
    const t=run(`${glsl}\nvarying vec2 vAt;void main(){float a=skyStands(vAt)*skyHaze(1.,2.,3.,0.,0.);}`,{stage})
    assert.match(t.code,/fn g_skyStands/);assert.equal(t.uniforms.skyRowsA,'vec4')
  }
})
test('B1674: two programs that differ only in the running numbers of their buffers have one text',()=>{
  const text=(a,b)=>`struct NodeBuffer_${a}Struct { value : array< vec4<f32>, 8 > };\nvar<uniform> NodeBuffer_${a} : NodeBuffer_${a}Struct;\nvar<uniform> NodeBuffer_${b} : X; let q = NodeBuffer_${a}.value[0] + nodeUniform12;`
  assert.equal(plainNames(text(812,9)),plainNames(text(5,1044)))
  assert.match(plainNames(text(812,9)),/^struct NodeBuffer_0Struct .*\nvar<uniform> NodeBuffer_0 : NodeBuffer_0Struct;\nvar<uniform> NodeBuffer_1 : X; let q = NodeBuffer_0\.value\[0\] \+ nodeUniform12;$/)
  assert.equal(plainNames(null),null)
})
test('B2002: the rooms and lamps of near-light.js are WGSL too, from the text WebGL has',async()=>{
  const {nearGlsl,roomGlsl,patchChunks}=await import('../public/near-light-rules.js'),{nearWgsl}=await import('../public/webgpu-patch.js')
  const head='uniform vec4 nearLights[29];\n'+roomGlsl(1),text=nearGlsl(head,13,'SECTION_SPLIT')
  for(const defines of [{RE_Direct:'',STANDARD:'on'},{RE_Direct:''},{RE_Direct:'',STANDARD:'on',NEAR_OUTSIDE:''}]){
    const t=nearWgsl(text,defines),all=t.code+t.parts.join('')
    assert.equal(t.parts.length,2);assert.match(t.parts[0],/n_nearRooms\(/);assert.match(t.parts[1],/n_nearLit/)
    for(const n of ['roomIn','roomDay','roomLamps','nearLit','nearShine'])assert.match(t.code,new RegExp(`var<private> n_${n}:`),n)
    assert.equal(!!t.uniforms.dfgLUT,'STANDARD' in defines,'only a surface with a sheen reads the table')
    assert.doesNotMatch(all,/material|reflectedLight|directLight|RE_Direct/)
  }
  // WebGL's own chunk still holds the same lines and asks nobody for the split.
  const begin=patchChunks(T.ShaderChunk,head,13).lights_fragment_begin
  assert.match(begin,/RE_Direct\( directLight, geometryPosition/);assert.doesNotMatch(begin,/SECTION_SPLIT|nearLit/)
  const near=read('../public/near-light.js'),view=read('../public/view.js')
  assert.doesNotMatch(near+view.split('\n').filter(l=>/G\.indoor/.test(l)).join(),/isWebGPU/)
})
test('B1674: what the bridge changes to share a program between instanced meshes is still so in three.js',()=>{
  const three=readFileSync(new URL('../public/vendor/three.webgpu.min.js',import.meta.url),'utf8')
  // The key it caches by has the mesh's uuid for instances, and ends the geometry's part with "index,".
  assert.match(three,/getForRenderCacheKey\(e\)\{return e\.initialCacheKey\}/)
  assert.match(three,/\(e\.isInstancedMesh\|\|e\.count>1\|\|Array\.isArray\(e\.morphTargetInfluences\)\)&&\(s\+=e\.uuid\+","\)/)
  assert.match(three,/return e\.index&&\(t\+="index,"\),t\}getMaterialCacheKey/)
  // A state is counted by usedTimes, and a mesh's buffers are read from its nodeAttributes.
  assert.match(three,/r\.usedTimes\+\+,t\.nodeBuilderState=r/);assert.match(three,/t\.usedTimes--,0===t\.usedTimes/)
  assert.match(three,/n\.node&&n\.node\.attribute\?e=n\.node\.attribute/)
  // The storage buffer of a crowded mesh's matrices: known by .attribute on a copy of the binding, its length not in the text.
  assert.match(three,/for\(const e of t\.bindings\)r\.bindings\.push\(e\.clone\(\)\)/)
  assert.match(three,/this\.attribute=t,this\.isStorageBuffer=!0/);assert.match(three,/n>0&&"buffer"===i\.type\?", "\+n:""/)
  // The pipeline's key asks the object for its geometry's part.
  assert.match(three,/getPrimitiveTopology\(t,r\),e\.getGeometryCacheKey\(\),e\.clippingContextCacheKey\]\.join\(\)/)
})
test('constants are worked out without running code made from text, which the live page forbids',()=>{
  for(const [t,v] of [['1',1],['1&&0',0],['0||(3>=2)',1],['!0',1],['!(1&&1)||0',0],['2+3*4',14],['(2+3)*4',20],['-1<0',1],['7%4==3',1],['1 - 1',0],['.5+.5',1],['4!=4',0],['8/2-1',3]])assert.equal(sum(t),v,t)
  for(const t of ['','a','1+','(1','1 2','alert(1)'])assert.throws(()=>sum(t),/not a constant/,t)
  const own=(dir,at='')=>readdirSync(new URL(at,dir),{withFileTypes:true}).flatMap(f=>f.isDirectory()?f.name==='vendor'?[]:own(dir,at+f.name+'/'):f.name.endsWith('.js')?[at+f.name]:[])
  for(const f of own(public_)){
    const s=readFileSync(new URL(f,public_),'utf8').replace(/\/\*[^]*?\*\/|^\s*\/\/.*$/gm,'')
    assert.ok(!/(?<![\w.$'"`])(?:new\s+Function|Function|eval)\s*\(/.test(s.replace(/ \/\/ .*$/gm,'')),f+' runs code made from text')
  }
})
test('figures with other numbers of bones share their programs',()=>{
  assert.deepEqual([0,4,21,27,32,33].map(boneRoom),[32,32,32,32,32,64])
  const src=readFileSync(new URL('../public/webgpu-patch.js',import.meta.url),'utf8'),three=readFileSync(new URL('../public/vendor/three.webgpu.min.js',import.meta.url),'utf8')
  assert.equal(src.match(/roomy\(object\.skeleton\)/g).length,2,'when its key is made and when its program is')
  assert.match(three,/"skeleton\.boneMatrices","mat4",\w+\.skeleton\.bones\.length/)
})
test('the ground is not sent anew in every picture for a number of its own that never changes',()=>{
  const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  assert.match(read('winter.js'),/uStone=\{value:[^}]*,still:true\}/)
  assert.match(read('webgpu-patch.js'),/refresh:Object\.keys\(uniforms\)\.some\(n=>!shared\[n\]&&!uniforms\[n\]\.still/)
})
test('B1982: the squares of the middle distance share their programs: their level and picture are marked as their own',()=>{
  const src=readFileSync(new URL('../public/middle.js',import.meta.url),'utf8'),own=/const own=\{(.*)\};/.exec(src)[1].split(/,(?=mid)/)
  assert.equal(own.length,2);for(const n of own)assert.match(n,/^mid(Level|Picture):\{value:\w+,still:true\}$/)
})
test('B1982: every house wall with the same text shares its program, in the picture and in the maps of the sun',async()=>{
  const {glowing}=await import('../public/lit-windows.js'),look={live:true,margin:0}
  const row=[1,0,0,1],room=k=>({room:[k,1,1.4,1.2],glass:[0,1,.2,.7]})
  const wall=k=>glowing(new T.MeshStandardMaterial({map:new T.Texture()}),new T.Texture(),[row],[room(k)],-1,look),run=m=>{const s={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};m.onBeforeCompile(s);return s}
  const a=run(wall(1)),b=run(wall(2));assert.equal(a.fragmentShader,b.fragmentShader);assert.equal(a.vertexShader,b.vertexShader)
  // What differs between them, and only that, is marked as the material's own: all else must be the same object for both.
  for(const n in a.uniforms){const same=a.uniforms[n]===b.uniforms[n];assert.equal(!!a.uniforms[n].still,!same,n)}
  assert.ok(a.uniforms.uPanes.still&&a.uniforms.uRoomA.still&&a.uniforms.uRoomB.still);assert.equal(b.uniforms.uRoomA.value[0].x,2)
  const src=readFileSync(new URL('../public/webgpu-patch.js',import.meta.url),'utf8'),three=readFileSync(new URL('../public/vendor/three.webgpu.min.js',import.meta.url),'utf8')
  // An array of a material's own is read for each thing from its material, as a number and a picture are.
  assert.match(src,/class OwnArray extends UniformArrayNode\{[^]*?update\(\{material\}\)[^]*?getUpdateType\(\)\{return NodeUpdateType\.OBJECT\}/)
  assert.match(three,/class \w+ extends \w+\{static get type\(\)\{return"UniformArrayNode"\}[^]*?update\(\)\{const\{array:e,value:t\}=this/)
  // three.js gives the shadow of all that has a picture a node of its own, whether its alpha cuts holes or not.
  assert.match(three,/_getShadowNodes\(e\)\{const t=e\.version;[^]*?s&&\(r=r\.mul\(\w+\("map","texture",e\)\.a\)\)[^]*?r=\{version:t,colorNode:o,depthNode:u,positionNode:a\}/)
  assert.match(src,/if\(q\.colorNode!==null&&!\(m\.alphaTest>0\)&&!m\.colorNode&&!m\.castShadowNode\)q\.colorNode=null/)
})
test('B1982: of places written with their ranges only those go to the card, of others the whole',async()=>{
  const {following}=await import('../public/webgpu-patch.js'),{sendUsed}=await import('../public/effect-view.js')
  const a=new T.InstancedBufferAttribute(new Float32Array(16*8),16),b=following(new T.InstancedInterleavedBuffer(a.array,16,1),a)
  sendUsed(3,a);sendUsed(2,a)
  assert.equal(b.version,a.version);assert.deepEqual(b.updateRanges.map(({start,count})=>[start,count]),[[0,32]])
  b.clearUpdateRanges();assert.equal(a.updateRanges.length,0) // as three.js does once it is sent
  const c=new T.InstancedBufferAttribute(new Float32Array(16*8),16),d=following(new T.InstancedInterleavedBuffer(c.array,16,1),c)
  c.addUpdateRange(16,16);c.needsUpdate=true;assert.equal(d.updateRanges.length,0)
  let two=false;const e=following(new T.InstancedInterleavedBuffer(a.array,16,1),a,()=>two)
  sendUsed(2,a);assert.equal(e.updateRanges.length,1);two=true;assert.equal(e.updateRanges.length,0)
})
test('B1982: the translation of a wall pauses between its statements and comes out the same',async()=>{
  const {translate,translating,preprocess}=await import('../public/glsl-wgsl.js'),{wgslSteps,wgslOf}=await import('../public/webgpu-patch.js')
  const src='uniform vec3 a;float f(in vec3 q,out float r){r=q.x;return r;}\nvoid main(){float z;vec3 k=a;z=f(k,z);\nSECTION_SPLIT;\nk.z=z;if(z>1.)k=vec3(0.);}'
  let n=0,r;for(const s=translating(src);;){r=s.next();if(r.done)break;n++}
  assert.ok(n>=7,'steps '+n);assert.deepEqual(r.value,translate(src));assert.equal(r.value.parts.length,2)
  const text={vertex:'varying vec2 at;void main(){at=vec2(1.);}',fragment:'varying vec2 at;void main(){vec2 q=at;q.x+=1.;}'},all=[...wgslSteps(text,{})]
  assert.ok(all.length>4);assert.match(wgslOf(text,{}).fragment.parts[0],/g_q=g_at;/)
})
test('B1982: three.js still has the light of a surface where its text is cut (webgpu-patch.js outerLight)',()=>{
  const three=readFileSync(new URL('../public/vendor/three.webgpu.min.js',import.meta.url),'utf8'),src=readFileSync(new URL('../public/webgpu-patch.js',import.meta.url),'utf8')
  // The light's stack hangs in a bypass of LightsNode's outcome; its things are gone through once more in the second stage.
  assert.match(three,/static get type\(\)\{return"LightsNode"\}/);assert.match(three,/const o=e\.addStack\(\);n\.nodes=o\.nodes,i\.start\(e\)/);assert.match(three,/i\.finish\(e\),r=r\.bypass\(e\.removeStack\(\)\)/)
  assert.match(three,/analyze\(e\)\{const t=e\.getNodeProperties\(this\);for\(const r of t\.nodes\)r\.build\(e\);t\.outputNode\.build\(e\)\}/)
  assert.match(three,/this\.isBypassNode=!0,this\.outputNode=e,this\.callNode=t/);assert.match(three,/addChain\(e\)\{this\.chaining\.push\(e\)\}/)
  assert.match(three,/addContext\(e\)\{const t=this\.getContext\(\);return this\.setContext\(\{\.\.\.this\.context,\.\.\.e\}\),t\}/)
  assert.match(three,/build\(e,\.\.\.t\)\{const r=\w+\(\),s=e\.buildStage;\w+\(this\),e\.setActiveStack\(this\)/)
  // Another thing goes on with a text while the first wears something else: it is lent what it had, not begun anew.
  assert.match(src,/const back=lent\(j\)[^]*?lean\?\.\(\);back\?\.\(\)/);assert.doesNotMatch(src,/j\.again/)
})
