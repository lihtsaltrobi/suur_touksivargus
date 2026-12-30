// B1674: our GLSL material patches (onBeforeCompile) under WebGPU. renderer.js loads this file only when the game is
// drawn by WebGPURenderer, so WebGL neither downloads nor runs it. docs/webgpu-migration.md has the whole picture.
//
// WebGPURenderer turns a classic material into a node material and leaves onBeforeCompile out. Here a patched material
// gets a node material of its own (Patched below): the patches run once, in their usual order (each calls the one
// before it), on three.js's own shader text; the text between the hooks is taken out of the result, translated to
// WGSL (glsl-wgsl.js) and set in as two or three nodes: before and after the instancing in the vertex shader, and
// before the lighting (and, where a patch works on gl_FragColor, after it) in the fragment shader. The lighting and
// shadows stay three.js's. A uniform keeps its {value}: both renderers read the same object.
// The end of every material is as in WebGL too: tone curve, sRGB, then the fog, then the blending, straight onto the
// canvas. three.js's own way (all in linear light, then a pass over the whole picture) gives paler haze and glass.
import {asks,own as ownMirror,skyGlsl} from './sky-mirror-rules.js'
import {cityShader} from './mirror-rules.js'
import * as T from './kit/shaded.js'
import {top} from './cloudshade-rules.js'
import {sunShadows} from './webgpu-shadows.js'
import {commons} from './webgpu-commons.js'
import {backEdges} from './webgpu-edges.js'
import {squares} from './webgpu-points.js'
import {backLight} from './back-light-rules.js'
import {bundles} from './webgpu-bundles.js'
import {depthFirst} from './webgpu-depth.js'
import {modules} from './webgpu-modules.js'
import {slots,groups,draws,passes} from './webgpu-lean.js'
import {frames} from './webgpu-frame.js'
import {loosen} from './webgpu-loose.js'
import {holds} from './webgpu-holds.js'
import {onKeys,drawnTable} from './on-key.js'
import {before,behind} from './straight-rules.js'
import {finish} from './build-steps.js'
import {coreDraws,placesOf} from './tuum-draws.js'

// The text of the patches and the fitting of the vertex buffers have nothing of three.js's nodes in them: own/patches.js (B2298).
import {typeOf,isPatched,isWhole,isPass,picturesOf,following,patchText,wholeText,boneRoom,definesOf,wgslSteps,endWgsl,nearWgsl,fit,refit,count} from './own/patches.js'
export * from './own/patches.js'

// three.js asks at every drawing of a scene (some twenty in a picture) whether the lights are still the ones its programs were
// made for, and goes through all of their nodes for it. Only the lights themselves can make another key of it: their ids, who
// casts, a lamp's picture (LightsNode's own part of the key), so while that part stands the whole one does.
export function quickLights(LightsNode){
  const p=LightsNode.prototype,full=p.getCacheKey
  if(full.quick)return
  p.getCacheKey=function(force,seen){
    const own=this.customCacheKey()
    if(own===this._ownKey&&this._cacheKey!==null&&this._cacheKeyVersion===this.version)return this._cacheKey
    this._ownKey=own
    return full.call(this,force,seen)
  }
  p.getCacheKey.quick=true
}

// three.js puts a running number into the names of its buffers (NodeBuffer_1234), so two programs that do the same never had
// the same text, and each was compiled anew. Counted from 0 in each text they are found again. WebGPU goes by the place of a
// binding, never by its name.
export function plainNames(code){
  if(!code)return code
  const seen=new Map()
  return code.replace(/\bNodeBuffer_(\d+)/g,(_,n)=>{let i=seen.get(n);if(i===undefined)seen.set(n,i=seen.size);return 'NodeBuffer_'+i})
}

// ---- the bridge ----
const SMALL=1024 // numbers of a uniform array that are compared with those sent last
const identity=new WeakMap();let identities=0
const idOf=o=>{let i=identity.get(o);if(!i)identity.set(o,i=++identities);return i}

export function install(W,renderer){
  // three.js finds a light's sums by the light's class, and the game's lights are of its own (kit/scene.js).
  for(const n of ['AmbientLight','DirectionalLight','HemisphereLight','LightProbe','PointLight','SpotLight'])renderer.library.lightNodes.set(T[n],renderer.library.getLightNodeClass(W[n]))
  const {Node,UniformNode,TextureNode,UniformArrayNode,InstanceNode,NodeUpdateType,TSL}=W
  const {attribute,expression,varyingProperty,subBuild,positionLocal,normalLocal,positionView,positionGeometry,normalGeometry,normalViewGeometry,cameraViewMatrix,cameraProjectionMatrix,cameraPosition,modelWorldMatrix,modelViewMatrix,modelNormalMatrix,modelViewProjection,materialReference,materialOpacity,materialEmissive,materialRoughness,materialMetalness,materialAlphaTest,materialNormal,diffuseColor,output,mat3,vec2,vec3,vec4,renderGroup,buffer,instanceIndex,instancedBufferAttribute,instancedDynamicBufferAttribute,transformNormal,screenCoordinate,screenSize,frontFacing}=TSL
  // GLSL counts the rows of the screen from the bottom.
  const fragCoord=()=>vec4(screenCoordinate.x,screenSize.y.sub(screenCoordinate.y),0,1)

  // ---- uniforms: the patches' own {value} objects ----
  // Read when the group is written, once a render, for all the materials that share them.
  class Shared extends UniformNode{
    constructor(w,type,known){super(w.value,type);this.wrapper=w;this.known=[known];this.setGroup(renderGroup)}
    get value(){return this.wrapper?.value}
    set value(v){}
  }
  class SharedTexture extends TextureNode{
    constructor(w){super(w.value??undefined,vec2(0));this.wrapper=w;this.setGroup(renderGroup)}
    get value(){const t=this.wrapper?.value;return t&&!gone(t)?t:blank}
    set value(v){}
    // Not by the texture: two uniforms may hold the same one (or none yet).
    getUniformHash(b){return this.getHash(b)}
  }
  class SharedArray extends UniformArrayNode{
    constructor(w,type){super(w.value,type);this.wrapper=w;this.setGroup(renderGroup)}
    get array(){return this.wrapper?.value??[]}
    set array(v){}
    update(){
      const a=this.array
      if(!ArrayBuffer.isView(a)&&typeof a[0]!=='number'||this.elementType==='float')return super.update()
      const n={vec2:2,vec3:3,vec4:4}[this.elementType];for(let i=0;i*n<a.length;i++)for(let k=0;k<n;k++)this.value[4*i+k]=a[n*i+k]
    }
  }
  // A uniform with a value of the material's own, though the program is shared (fade-art.js faded): set for each object. each: the
  // object's own, though the material is shared too.
  class Own extends UniformNode{
    constructor(name,value,type){super(value,type);this.of=name;this.updateType=NodeUpdateType.OBJECT}
    update({material,object}){const u=(material._patch??patchOf(material)).uniforms[this.of];this.value=u.each?u.each(object):u.value}
  }
  class OwnTexture extends TextureNode{
    constructor(name,value){super(value,vec2(0));this.of=name}
    update({material}){this.value=(material._patch??patchOf(material)).uniforms[this.of].value??blank}
    getUniformHash(b){return this.getHash(b)}
    // TextureNode.setup() sets updateType back to none: update() never ran, and every tile's ground wore the first
    // one's picture. Once that tile was unloaded its texture was gone and the whole frame came out black.
    getUpdateType(){return NodeUpdateType.OBJECT}
  }
  // B1982: an array of the material's own (the sizes of the rooms behind a wall's windows).
  class OwnArray extends UniformArrayNode{
    constructor(name,value,type){super(value,type);this.of=name}
    update({material}){this.array=(material._patch??patchOf(material)).uniforms[this.of].value;super.update()}
    getUpdateType(){return NodeUpdateType.OBJECT}
  }
  // B1676: WebGL reads a picture that was given back as black; WebGPU refuses the whole frame.
  const gone=t=>(t.isRenderTargetTexture===true||t.isDepthTexture===true&&!t.compareFunction)&&!renderer._textures.has(t)
  const blank=new T.Texture(),sharedNodes=new WeakMap()
  const nothing={float:{value:0},vec2:{value:new T.Vector2()},vec3:{value:new T.Vector3()},vec4:{value:new T.Vector4(0,0,0,0)},sampler2D:{value:null}}
  function uniformNode(patch,name,type){
    // A ShaderMaterial may lack one its chunks read (the ponds have no heightFog, mist.js): 0, as in WebGL.
    const lacks=patch.text?.whole&&!patch.uniforms[name],w=lacks?nothing[type]:patch.uniforms[name],array=/^(\w+)\[/.exec(type)
    if(!w)throw new Error('no uniform '+name)
    const kind=w.value?.isColor?'color':type,key=lacks?w:patch.shared[name]
    if(!key)return /^sampler2D/.test(type)?new OwnTexture(name,w.value??blank):array?new OwnArray(name,w.value,array[1]):new Own(name,w.value,kind)
    let node=sharedNodes.get(key)
    if(!node)sharedNodes.set(key,node=/^sampler2D/.test(type)?new SharedTexture(w):array?new SharedArray(w,array[1]):new Shared(w,kind,name))
    else if(node.known&&!node.known.includes(name)){node.known.push(name);renderer.commons?.also(node,name)}
    return node
  }

  // ---- a material's patches, run once per version ----
  function patchOf(m){
    if(isWhole(m))return wholeOf(m)
    const run=patchText(m,renderer),again=patchText(m,renderer),uniforms=run.uniforms,shared={},ids=[]
    if(m.map!==undefined){uniforms.map={get value(){return m.map}};uniforms.mapTransform={get value(){const t=m.map;if(t?.matrixAutoUpdate)t.updateMatrix();return t?.matrix}}}
    if(run.late)Object.assign(uniforms,sceneLook)
    for(const [n,w] of Object.entries(uniforms)){
      // The same object on both runs is shared; so is one that a wrapper made anew holds. A plain number in a new
      // wrapper is the material's own.
      const k=w?.still?null:again.uniforms[n]===w||w===sceneLook[n]?w:w.value&&typeof w.value==='object'&&w.value===again.uniforms[n]?.value?w.value:null
      if(k){shared[n]=k;ids.push(idOf(k))}
    }
    const p={version:m.version,text:run,uniforms,shared,programs:new Map(),refresh:Object.keys(uniforms).some(n=>!shared[n]&&!uniforms[n].still&&n!=='map'&&n!=='mapTransform')} // still: its own, but never another once made
    // Read by RenderObject.getMaterialCacheKey(): two materials share a program only if they share these uniforms.
    m.patchedWith=ids.join()
    return m._patch=p
  }
  // B1675: a ShaderMaterial. Its {value} objects are shared; only a copy that inherits another's uniforms (sea.js: each
  // tile's own shore) has values of its own under the same program: those it holds itself. The fog and the exposure are the renderer's.
  function wholeOf(m){
    const uniforms={},shared={},ids=[],copy=Object.getPrototypeOf(m.uniforms)!==Object.prototype
    for(const n in m.uniforms){uniforms[n]=m.uniforms[n];if(!copy||!Object.hasOwn(m.uniforms,n))shared[n]=uniforms[n]}
    Object.assign(uniforms,sceneLook);Object.assign(shared,sceneLook)
    for(const n in shared)ids.push(n+idOf(shared[n]))
    const pictures=isPass(m)?picturesOf(m.uniforms,gone):null
    m.patchedWith=ids.join()+(pictures?.key??'')
    return m._patch={version:m.version,pictures,text:{...wholeText(m),uniforms,pass:!!pictures},uniforms,shared,programs:new Map(),refresh:Object.keys(uniforms).some(n=>!shared[n])}
  }
  const programs=new Map() // by the text itself: materials with one key have one text
  const program=(material,object,scene)=>finish(programSteps(material,object,scene))
  function* programSteps(material,object,scene){
    const p=material._patch??patchOf(material),defines=definesOf(material,object,scene)
    const near=Object.keys(p.uniforms).filter(n=>{const t=p.uniforms[n].value;return t?.isTexture&&!t.compareFunction&&(t.magFilter===T.NearestFilter&&t.minFilter===T.NearestFilter||(t.isDataTexture||t.isRenderTargetTexture)&&t.type===T.FloatType&&!renderer.hasFeature('float32-filterable'))})
    const look=p.text.late&&!p.pictures?lookOf(material):'',key=JSON.stringify([defines,near,look,p.pictures])+p.text.vertex+p.text.fragment
    let q=programs.get(key)
    if(!q)programs.set(key,q=yield* wgslSteps(p.text,defines,near,look,p.pictures?.of))
    return q
  }

  // ---- the nodes ----
  // (Never a field called q, r, x … on a node: those are its swizzles.)
  // three.js's names for the uniforms and textures.
  const named=(b,text,types,nodes)=>text.replace(/@([uts])\{(\w+)\}/g,(_,k,n)=>nodes[n].build(b,k==='s'?'sampler':k==='t'||types[n].includes('[')?'property':types[n]))
  // Sets the inputs, calls part of the translated main() and leaves the results in module variables.
  class Part extends Node{
    constructor(q,stage,calls,inputs,patch,nodes,before='',after=''){
      super('void');this.program=q;this.stage=stage;this.calls=calls;this.patch=patch;this.names=inputs.map(i=>i[0]);this.kinds=inputs.map(i=>i[1]);this.inputs=inputs.map(i=>i[2]);this.nodes=nodes;this.before2=before;this.after2=after
    }
    static get type(){return 'PatchPart'}
    get prefix(){return 'g'} // of the translation's names
    get part(){return 'patch'}
    generate(b){
      const t=this.program[this.stage],lines=this.inputs.map((n,i)=>`${this.prefix}_${this.names[i]} = ${n.build(b,this.kinds[i])}`)
      if(this.calls.includes(0)){
        const parts=t.parts.map((p,i)=>`fn ${this.part}_${i}(){${p}}`).join('\n')
        b.getCodeFromNode(this,'void').code=named(b,t.code+'\n'+parts,t.uniforms,this.nodes)
      }
      for(const l of lines)b.addLineFlowCode(l,this)
      if(this.before2)b.addLineFlowCode(this.before2,this)
      for(const i of this.calls)if(t.parts[i])b.addLineFlowCode(`${this.part}_${i}()`,this)
      if(this.after2)b.addLineFlowCode(this.after2,this)
    }
  }
  // The varyings over to the fragment shader, packed, and there under their names.
  function carry(b,part,q,slots){
    for(const {name,slot,at,size} of q.pack.list){
      const v=slots[slot].build(b,'vec4')
      for(let k=0;k<size;k++)b.addLineFlowCode(`${v}.${'xyzw'[at+k]} = g_${name}${size>1?'.'+'xyzw'[k]:''}`,part)
    }
  }
  const crossed=(q,slots)=>q.pack.list.map(({name,slot,at,size})=>[name,['','float','vec2','vec3','vec4'][size],slots[slot]['xyzw'.slice(at,at+size)]])
  // The end of the vertex shader: the second part, the varyings packed, and the place on the screen. GLSL's depth runs
  // -w..w and WebGPU's 0..w: what a patch adds to gl_Position.z counts half.
  class Place extends Part{
    constructor(q,inputs,patch,nodes,slots){super(q,'vertex',[1],inputs,patch,nodes);this.slots=slots;this.nodeType='vec4';this.mvp=subBuild(modelViewProjection,'VERTEX','vec4')}
    generate(b){
      const t=this.program.vertex,at=this.mvp.build(b,'vec4')
      for(const [i,n] of this.inputs.entries())b.addLineFlowCode(`g_${this.names[i]} = ${n.build(b,this.kinds[i])}`,this)
      const moves=t.written.has('gl_Position')
      if(moves)b.addLineFlowCode(`g_gl_Position = ${at}; g_gl_Position.z = g_gl_Position.z * 2. - g_gl_Position.w`,this)
      if(t.parts[1])b.addLineFlowCode('patch_1()',this)
      if(moves)b.addLineFlowCode('g_gl_Position.z = ( g_gl_Position.z + g_gl_Position.w ) * .5',this)
      carry(b,this,this.program,this.slots)
      return moves?'g_gl_Position':at
    }
  }
  // The end of every material that has no patch there: the curve, sRGB, and the fog with the haze, the mist and its patches.
  const curves={[T.CustomToneMapping]:'CustomToneMapping',[T.AgXToneMapping]:'AgXToneMapping',[T.ACESFilmicToneMapping]:'ACESFilmicToneMapping'}
  // asScreen (bloom.js): a picture that is drawn as the screen is, for the passes to finish.
  const onScreen=()=>{const to=renderer.getRenderTarget();return to===null||to.asScreen===true}
  const lookOf=m=>onScreen()?m?.toneMapped!==false&&curves[renderer.toneMapping]||'linear':''
  class End extends Node{
    constructor(fog,look){
      super('vec4');const q=this.program=endWgsl(fog,look),uniforms={...T.UniformsLib.fog,...sceneLook},shared={...uniforms};this.nodes={}
      for(const n in q.uniforms)this.nodes[n]=uniformNode({uniforms,shared},n,q.uniforms[n])
      this.inputs=pick(q,{litInput:['vec4',output],mvPosition:['vec4',vec4(positionView,1)],viewMatrix:['mat4',cameraViewMatrix],cameraPosition:['vec3',cameraPosition]});this.children=this.inputs.map(i=>i[2])
    }
    static get type(){return 'PatchEnd'}
    generate(b){
      b.getCodeFromNode(this,'void').code=named(b,this.program.code+`\nfn patch_end(){${this.program.parts[0]}}`,this.program.uniforms,this.nodes)
      for(const [n,type,node] of this.inputs)b.addLineFlowCode(`f_${n} = ${node.build(b,type)}`,this)
      b.addLineFlowCode('patch_end()',this)
      return 'f_gl_FragColor'
    }
  }
  const ends=new Map()
  const endOf=(fog,look)=>{const k=fog+look;let n=ends.get(k);if(!n)ends.set(k,n=new End(fog,look));return n}
  // The clouds' shadows on the sun's light (cloudshade.js, whose own lines sit in WebGL's light chunk): its map and
  // numbers, read from the same objects. Only the sun and its (black) cascades cast shadows.
  // B1674: the city's sun is shaded by csm.js's maps (webgpu-shadows.js), read by a text of ours that stands before the light.
  class Shade extends Part{
    static get type(){return 'ShadePart'}
    get prefix(){return 'c'}
    get part(){return 'shade'}
  }
  let shade=null,shadeNodes=null
  renderer.sunShadows=parts=>{
    shade=sunShadows(W,renderer,parts);shadeNodes={}
    const t=shade.program.fragment;for(const n in t.uniforms)shadeNodes[n]=uniformNode({uniforms:shade.uniforms,shared:shade.uniforms},n,t.uniforms[n])
    return shade
  }
  class Sun extends W.DirectionalLightNode{
    setupShadow(b){
      if(this.light!==shade?.sun)return super.setupShadow(b)
      if(!b.renderer.shadowMap.enabled)return
      b.stack.addToStack(new Shade(shade.program,'fragment',[0],pick(shade.program.fragment,{geometryPosition:['vec3',positionView],geometryNormal:['vec3',TSL.normalView],viewMatrix:['mat4',cameraViewMatrix],cameraPosition:['vec3',cameraPosition]}),null,shadeNodes))
      this.baseColorNode??=this.colorNode
      this.colorNode=this.baseColorNode.mul(expression('c_csmLit','float'))
    }
    setupDirect(b){
      const d=super.setupDirect(b),{cloudMap,cloudShade}=T.UniformsLib.lights,lightColor=T.ShaderChunk.near_lights?d.lightColor.mul(expression('n_roomIn','float').oneMinus()):d.lightColor
      if(!cloudMap||!this.light.castShadow)return {...d,lightColor}
      const s=TSL.nodeObject(uniformNode({uniforms:{cloudShade},shared:{cloudShade}},'cloudShade','vec4')),{positionWorld}=TSL
      const dark=TSL.texture(cloudMap.value,positionWorld.xz.add(s.xy).mul(s.w)).r.mul(s.z)
      return {...d,lightColor:lightColor.mul(TSL.select(positionWorld.y.lessThan(top),dark,0).oneMinus())}
    }
  }
  renderer.library.lightNodes.set(T.DirectionalLight,Sun)
  // B2002: the rooms' own light and the nearest lamps (near-light.js): its text in two parts, before three.js's lights
  // (where the point is and how far inside a room) and after them (the room's light in the sky's place, and the lamps).
  class Near extends Part{
    static get type(){return 'NearPart'}
    get prefix(){return 'n'}
    get part(){return 'near'}
  }
  // B1674: in the city the sky's part comes with it (sky-mirror-rules.js): its fill in place of the hemisphere light, and what the
  // surface mirrors of it. T.UniformsLib.skylight: its numbers and its map (skylight.js).
  const nearPrograms=new Map(),nearNodes=new Map()
  let skyText=null
  function nearOf(defines,sky){
    const text=sky?skyText??=skyGlsl(T.ShaderChunk.near_lights,T.ShaderChunk,cityShader):T.ShaderChunk.near_lights,key=sky+JSON.stringify(defines)
    let q=nearPrograms.get(key)
    if(q)return q
    nearPrograms.set(key,q={fragment:nearWgsl(text,defines),nodes:{}})
    const all={...T.UniformsLib.lights,...T.UniformsLib.skylight}
    for(const [n,type] of Object.entries(q.fragment.uniforms)){
      // three.js's own table of the sheen of rough surfaces, the one its nodes read.
      if(!nearNodes.has(n))nearNodes.set(n,n==='dfgLUT'?new TextureNode(TSL.DFGLUT.shaderNode.jsFunc({roughness:TSL.float(0),dotNV:TSL.float(0)}).node.value,vec2(0)):uniformNode({uniforms:all,shared:all},n,type))
      q.nodes[n]=nearNodes.get(n)
    }
    return q
  }
  const edges=backEdges(TSL,renderer,T.UniformsLib.lights,backLight,{Part,uniformNode,pick:(...a)=>pick(...a)}) // the light from behind, after the others
  const setLights=W.LightsNode.prototype.setupLights
  W.LightsNode.prototype.setupLights=function(b,lights){
    const {lightingModel,reflectedLight,irradiance,iblIrradiance,radiance}=b.context
    if(!T.ShaderChunk.near_lights||!reflectedLight||b.shaderStage==='vertex')return setLights.call(this,b,lights)
    const standard=lightingModel instanceof W.PhysicalLightingModel,own=b.material._patch?.text.fragment??'',hemi=T.UniformsLib.skylight&&lights.find(n=>n.light?.userData.skylight),sky=!!hemi,mirror=sky&&standard
    const defines={RE_Direct:'',...(standard?{STANDARD:''}:{}),...(/#define NEAR_OUTSIDE/.test(own)?{NEAR_OUTSIDE:''}:{}),...(/#define NO_NEAR_LAMPS/.test(own)?{NO_NEAR_LAMPS:''}:{}),...(mirror?asks(own):{}),...(sky&&b.material.defines&&'NO_WALL_LIGHT' in b.material.defines?{NO_WALL_LIGHT:''}:{})},q=nearOf(defines,sky)
    const {normalView,positionViewDirection,roughness,metalness,specularColor,specularColorBlended,specularF90,diffuseContribution}=TSL
    b.stack.addToStack(new Near(q,'fragment',[0],pick(q.fragment,{geometryPosition:['vec3',positionView],geometryNormal:['vec3',normalView],viewMatrix:['mat4',cameraViewMatrix],cameraPosition:['vec3',cameraPosition]}),null,q.nodes))
    setLights.call(this,b,sky?lights.filter(n=>n!==hemi):lights)
    b.stack.addToStack(new Near(q,'fragment',[1],pick(q.fragment,{geometryViewDir:['vec3',positionViewDirection],nearColour:['vec3',standard?diffuseContribution:diffuseColor.rgb],nearRough:['float',roughness],nearSpecular:['vec3',specularColorBlended],nearF90:['float',specularF90],
      metalnessFactor:['float',metalness],diffuseColor:['vec4',diffuseColor],...Object.fromEntries(Object.entries(ownMirror).map(([n,t])=>[n,[t,()=>expression('g_'+n,t)]]))}),null,q.nodes))
    reflectedLight.directDiffuse.addAssign(expression('n_nearLit','vec3'))
    if(standard)reflectedLight.directSpecular.addAssign(expression('n_nearShine','vec3'))
    edges(b,lights,shade)
    const fill=sky?irradiance.add(expression('n_skyLit','vec3')):irradiance
    irradiance.assign(fill.mul(TSL.mix(1,expression('n_roomDay','float'),expression('n_roomIn','float'))).add(expression('n_roomLamps','vec3')))
    if(!mirror)return
    // As in skylight-rules.js: the fill is shared between the surface's own colour and its gloss.
    iblIrradiance.addAssign(irradiance);irradiance.assign(vec3(0));radiance.addAssign(expression('n_radiance','vec3'))
    if('SKY_ENV_WET' in defines)roughness.assign(expression('n_nearRough','float'))
    if('CITY' in defines)specularColor.assign(expression('n_nearSpecular','vec3'))
  }
  // three.js does not pass on the version of matrices marked as dynamic, and above 1000 instances (a buffer of their own)
  // a mesh filled anew after a move kept old ones: the skyline at kadriorg-park lacked most of its houses. Whole buffers
  // go out, not ranges: the shadow map's copy and the picture's do not see the same frames, and nobody else empties the
  // ranges here.
  // B1982: but of those marked `ranged` (effect-view.js sendUsed) only what is in use, now that one buffer serves all: a drive sent
  // 185 kB of places in every picture, of which 12 were in use. Of others a range may tell only a part of what was changed.
  InstanceNode.prototype.update=function(){
    const {instanceMatrix:m,instanceColor:c}=this
    if(!m.ranged&&m.updateRanges.length)m.clearUpdateRanges()
    if(c&&!c.ranged&&c.updateRanges.length)c.clearUpdateRanges()
  }
  // An instanced mesh's matrices as a vertex buffer of their own. three.js does so above 1000 instances only; below, they are
  // a uniform whose length stands in the program's text (a program for every number of instances), sent whole for every draw.
  // crowded: a mesh whose geometry leaves no vertex buffer free (see room below) reads them from a storage buffer: no length
  // in the text either. As such a uniform every house's facade kits had programs of their own, half of all that a drive made.
  const crowded=new WeakSet()
  // B2002: one buffer for the matrices (or colours) of a mesh, whichever of its materials and shadows draws with them. Its version
  // is theirs, so it goes out once when they have changed, not again for every render and every material.
  const buffers=new WeakMap()
  function bufferOf(a,make){
    let b=buffers.get(a)
    if(!b){
      buffers.set(a,b=following(make(a),a,()=>stores.has(a)))
    }
    return b
  }
  const stores=new WeakMap()
  function storedOf(a){
    let b=stores.get(a)
    if(!b)stores.set(a,b=following(new W.StorageInstancedBufferAttribute(a.array,16),a,()=>buffers.has(a)))
    return b
  }
  const matricesOf=a=>bufferOf(a,a=>new T.InstancedInterleavedBuffer(a.array,16,1)),tintsOf=c=>bufferOf(c,c=>new T.InstancedBufferAttribute(c.array,3))
  const tintOf=c=>(c.usage===T.DynamicDrawUsage?instancedDynamicBufferAttribute:instancedBufferAttribute)(tintsOf(c),'vec3',3,0)
  function placed(node,a){
    if(crowded.has(a))return TSL.storage(storedOf(a),'mat4',0).toReadOnly().element(instanceIndex)
    const all=node.buffer=matricesOf(a),f=a.usage===T.DynamicDrawUsage?instancedDynamicBufferAttribute:instancedBufferAttribute
    return TSL.mat4(f(all,'vec4',16,0),f(all,'vec4',16,4),f(all,'vec4',16,8),f(all,'vec4',16,12))
  }
  const setInstances=InstanceNode.prototype.setup
  InstanceNode.prototype.setup=function(b){
    if(this.instancedMesh)this.instancedMesh=null // B1982: never read; the program is kept, and with it the first mesh that wore it
    if(this.instanceMatrixNode===null&&!this.isStorageMatrix)this.instanceMatrixNode=placed(this,this.instanceMatrix)
    if(this.instanceColor&&this.instanceColorNode===null&&!this.isStorageColor)this.instanceColorNode=TSL.vec3(tintOf(this.instanceColor))
    return setInstances.call(this,b)
  }
  // B2002: what has not changed is not sent again. three.js sends every attribute marked as dynamic anew for each render that
  // draws it (three times a frame: the city, its shadows…); the game marks each change itself (needsUpdate), as WebGL needs it.
  const attributes=renderer._attributes,sendAttribute=attributes.update
  attributes.update=function(attribute,type){
    const a=attribute.isInterleavedBufferAttribute?attribute.data:attribute,had=this.get(attribute).version
    if(had!==undefined&&had>=a.version)return
    return sendAttribute.call(this,attribute,type)
  }
  // And every array of uniforms, for each object that reads it. Matrices of instances (sources) go by their version, small
  // arrays by what is in them, larger ones go out each time.
  const sources=new WeakMap(),sent=new WeakMap(),backend=renderer.backend,sendBinding=backend.updateBinding
  backend.updateBinding=function(binding){
    if(!binding.isNodeUniformBuffer||this.get(binding).slot||binding.updateRanges.length)return sendBinding.call(this,binding)
    const array=binding.buffer,to=this.get(binding).buffer,of=sources.get(array),last=sent.get(to)
    if(of){if(last===of.version)return;sent.set(to,of.version)}
    else if(array.length<=SMALL){
      if(last?.length===array.length){let i=0;while(i<array.length&&last[i]===array[i])i++;if(i===array.length)return;last.set(array)}
      else sent.set(to,array.slice())
    }
    return sendBinding.call(this,binding)
  }
  // The programs of the shadows and of the passes over the whole picture have cameras and few numbers of their own.
  const common=commons(W,renderer,{known:n=>n instanceof Shared?n.known:null,shared:n=>n instanceof SharedArray,picture:n=>n instanceof SharedTexture,idle:n=>n instanceof InstanceNode,
    passes:b=>!b.material||b.material.isShadowPassMaterial===true||!!b.material._patch?.pictures||b.camera?.isPerspectiveCamera!==true})
  renderer.commons=common;renderer.holds=holds(renderer)
  // What three.js knows of a thing lies on the thing, not in tables beside it, which the memory's collections went over again and again.
  const tables=onKeys(renderer);renderer.onKeys=tables.stats
  // What stands still in the city is played back from recorded commands.
  renderer.modules=modules(renderer.backend)
  const depth=depthFirst(renderer.backend,{modules:renderer.modules,phone:!!globalThis.matchMedia?.('(pointer:coarse)').matches})
  renderer.setOpaqueSort?.(before);renderer.setTransparentSort?.(behind) // three.js's order, without an object for each difference
  renderer.ones=draws(renderer);renderer.loose=loosen(renderer)
  renderer.standing=(city,keep=null)=>{
    const {tuum:core=null}=renderer,places=core?placesOf(core,renderer.backend.device):slots(renderer.backend.device),lean=renderer.lean={places,groups:groups(renderer.backend,places,b=>common.owns(b.nodeUniform)||b.nodeUniform instanceof OwnArray)}
    renderer.depthFirst=depth;renderer.bundles=bundles(renderer,city,{commons:common,depth,lean,keep,core:core&&keep?inside=>coreDraws({renderer,scene:city,core,places,keep,inside}):null,plain:T.Object3D.prototype,packed:g=>g.packedAt!==count(g)?-1:refit(g)?1:0})
  }
  const makeBuilder=renderer.backend.createNodeBuilder,tidy=b=>{b.vertexShader=plainNames(b.vertexShader).replace(/(?<!@invariant )@builtin\(\s*position\s*\)/,'@invariant @builtin( position )');b.fragmentShader=plainNames(b.fragmentShader)}
  renderer.backend.createNodeBuilder=function(...of){
    const b=tables.builder(common.join(makeBuilder.apply(this,of))),build=b.build
    b.build=function(...how){const r=build.apply(this,how);tidy(this);return r}
    return b
  }
  // B1674: what the text of a program does not depend on is no reason to put it together again (10 ms each, in the frame that
  // first draws the thing): which instanced mesh it is, and whether its corners go by an index. three.js asks for both, so
  // each tile's trees had theirs built anew, over and over in a drive. The instances' own buffers are put in per mesh below.
  const builds=renderer._nodes,buildOf=builds.getForRender,keys=drawnTable(),makers=new WeakMap(),views=new WeakMap()
  const alike=o=>o.isInstancedMesh&&!o.instanceMatrix.isStorageInstancedBufferAttribute&&!o.instanceColor?.isStorageInstancedBufferAttribute&&!o.morphTexture&&!Array.isArray(o.morphTargetInfluences)
  // Nor how many bones a figure has: the walkers have 21, 23, 27..., and each number of them had programs of its own, made when the
  // first such walker came near. All have room for as many (boneRoom). Returns what puts the figure's own bones back.
  function roomy(skeleton){
    const {bones,boneMatrices:own}=skeleton,room=boneRoom(bones.length)
    if(own.length<room*16){skeleton.boneMatrices=new Float32Array(room*16);skeleton.boneMatrices.set(own)}
    skeleton.bones=Array(room)
    return ()=>{skeleton.bones=bones}
  }
  builds.getForRenderCacheKey=function(o){
    let key=keys.get(o)
    if(key===undefined){
      const {object}=o,uuid=object.uuid
      o.getGeometryCacheKey=()=>Object.getPrototypeOf(o).getGeometryCacheKey.call(o).replace(/index,$/,'')
      const lean=object.isSkinnedMesh?roomy(object.skeleton):null
      if(alike(object))object.uuid='instances'+(object.instanceColor?', coloured':'')+(crowded.has(object.instanceMatrix)?', stored':'')
      try{key=o.getCacheKey()}finally{object.uuid=uuid;delete o.getGeometryCacheKey;lean?.()}
      keys.set(o,key)
    }
    return key
  }
  // A pipeline depends on how the corners' numbers that its program reads lie in their buffers, not on the rest of the
  // geometry (an index, a uv that nothing reads).
  const pipeKey=renderer.backend.getRenderCacheKey,lie=a=>{const d=a.isInterleavedBufferAttribute?a.data:a;return [d.array.constructor.name,a.itemSize,a.normalized,a.offset??0,d.stride??0,!!(d.isInstancedBufferAttribute||d.isInstancedInterleavedBuffer)].join(':')}
  renderer.backend.getRenderCacheKey=function(o){
    o.getGeometryCacheKey=()=>o.getAttributes().map(lie).join()
    try{return pipeKey.call(this,o)}finally{delete o.getGeometryCacheKey}
  }
  // The same place in this mesh's buffer as `of` has in another's.
  function viewOf(all,of){
    let q=views.get(all);if(!q)views.set(all,q=new Map())
    let a=q.get(of.offset)
    if(!a){q.set(of.offset,a=new T.InterleavedBufferAttribute(all,of.itemSize,of.offset,of.normalized));a.isInstancedBufferAttribute=true}
    return a
  }
  builds.getForRender=function(o){
    const {object}=o,q=this.get(o),had=q.nodeBuilderState,lean=!had&&object.isSkinnedMesh?roomy(object.skeleton):null
    let state;try{state=buildOf.call(this,o)}finally{lean?.()}
    if(had||!alike(object))return state
    const {instanceMatrix,instanceColor}=object,maker=makers.get(state)
    if(!maker){makers.set(state,{instanceMatrix,instanceColor});return state}
    if(maker.instanceMatrix===instanceMatrix&&maker.instanceColor===instanceColor)return state
    const matrices=buffers.get(maker.instanceMatrix),stored=stores.get(maker.instanceMatrix),tints=maker.instanceColor&&buffers.get(maker.instanceColor)
    const own=Object.create(state,{usedTimes:{get:()=>state.usedTimes,set(n){state.usedTimes=n}}})
    own.nodeAttributes=state.nodeAttributes.map(n=>{
      const a=n.node?.attribute;if(!a)return n
      const attribute=a.data&&a.data===matrices?viewOf(matricesOf(instanceMatrix),a):a===tints?tintsOf(instanceColor):null
      return attribute?{...n,node:{attribute}}:n
    })
    if(stored)own.createBindings=()=>{
      const all=state.createBindings()
      for(const group of all)for(const b of group.bindings)if(b.isStorageBuffer&&b.attribute===stored)b.attribute=storedOf(instanceMatrix)
      return all
    }
    return q.nodeBuilderState=own
  }
  // B1982: three.js's NodeBuilder.build() in parts, for a thing that can wait for its program (gpu-patient.js): whole it takes 10 to 40 ms
  // of the picture that first draws the thing. What a part leaves is all in the builder, so other programs may be made in between.
  // The two long ones (a material's whole surface: StackNode.build() and flowNode() of three.js) by what they consist of.
  // The light of a surface is one thing of its stack, with a stack of its own inside (LightsNode.setup(): i.start(), then r.bypass()): half of all
  // the time, 5 to 12 ms in each stage. So its things are built one by one as well. Which stack that is, is seen in the first stage: it
  // is passed over there and built after the rest, where the order is no matter; in the last one, which writes the text, before it.
  function outerLight(n,build){
    const kind=n.constructor.prototype,was=kind.build;let found=null
    kind.build=function(q,...a){
      const up=q.chaining,by=up.at(-1),lights=up.at(-2)
      if(found||this===n||!by?.isBypassNode||by.callNode!==this||lights?.constructor.type!=='LightsNode')return was.call(this,q,...a)
      found={stack:this,lights,around:up.filter(c=>c.isContextNode).map(c=>c.value)};return ''
    }
    try{build()}finally{kind.build=was}
    return found
  }
  const lightOf=new WeakMap() // by the thing in the outer stack: {of: the builder, stack, lights, around: the values of the contexts about it}
  // Each of a stack's things, as StackNode.build() does it.
  function step(b,n,c,stage){
    n._currentNode=c
    try{
      if(stage==='setup')return c.build(b)
      if(stage!=='generate')return c.build(b,n)
      const made=b.getDataFromNode(c,'any').stages?.[b.shaderStage]
      if(!(c.isVarNode&&made?.length===1&&made[0]?.isStackNode))c.build(b,'void')
    }finally{n._currentNode=null}
  }
  const passed=(b,c)=>!c||c.isVarNode&&c.isIntent(b)&&c.isAssign(b)!==true
  function* lit(b,{stack:n,lights,around},stage,loose){
    // All that a part needs around it, put there for that part only.
    const within=f=>{
      const context=b.context,outer=TSL.getCurrentStack()
      for(const v of around)b.addContext(v)
      TSL.setCurrentStack(n);b.setActiveStack(n)
      try{return f()}finally{b.removeActiveStack(n);TSL.setCurrentStack(outer);b.setContext(context)}
    }
    for(const c of loose){within(()=>c.build(b));yield}
    const list=[...n.nodes],first=list.length
    for(let i=0;i<=list.length;i++){
      if(i===first)for(const q of n.nodes)if(!list.includes(q))list.push(q)
      const c=list[i];if(passed(b,c))continue
      within(()=>step(b,n,c,stage));yield
    }
  }
  // Its own end, once its things are built: three.js's, with nothing to go through.
  function ended(n,build){const all=n.nodes;n.nodes=[];try{return build()}finally{n.nodes=all}}
  function* stack(b,n,stage){
    const text=stage==='generate',type=text?n.getNodeType(b):null,flow=b.flow,own={code:''}
    if(text)b.flow=own
    let outer=TSL.getCurrentStack()
    const enter=()=>{outer=TSL.getCurrentStack();TSL.setCurrentStack(n)},leave=()=>TSL.setCurrentStack(outer)
    // One of its things, and if the light is in it, that piece by piece.
    function* deep(c,build){
      const at=lightOf.get(c),light=at?.of===b?at:null
      if(!light&&stage!=='setup'){enter();try{build()}finally{leave()}return}
      if(text){
        yield* lit(b,light,stage,[])
        enter();try{ended(light.stack,build)}finally{leave()}
        return
      }
      // (The lights go through these by themselves, in the second stage.)
      const loose=light?b.getNodeProperties(light.lights):null,all=loose?.nodes;let found
      enter();if(loose)loose.nodes=[]
      try{found=outerLight(n,build)}finally{if(loose)loose.nodes=all;leave()}
      if(!found)return
      found.of=b;lightOf.set(c,found);yield
      yield* lit(b,found,stage,all??[])
      const {stack:q}=found,context=b.context
      enter();for(const v of found.around)b.addContext(v)
      try{ended(q,()=>stage==='setup'?q.build(b):q.build(b,null))}finally{b.setContext(context);leave()}
    }
    b.setActiveStack(n)
    const list=[...n.nodes],first=list.length
    for(let i=0;i<=list.length;i++){
      // What came into it meanwhile comes after the rest, as there; what comes with that is left.
      if(i===first)for(const q of n.nodes)if(!list.includes(q))list.push(q)
      const c=list[i];if(passed(b,c))continue
      yield* deep(c,()=>step(b,n,c,stage))
      yield
    }
    // (A material of three.js's own has its light in what comes out.)
    yield* deep(n.outputNode,()=>{const r=text?n.outputNode.build(b,type):n.outputNode.build(b);if(text)own.result=r})
    b.removeActiveStack(n)
    if(text){b.flow=flow;b.flowsData.set(n,own)}
  }
  function* parts(b){
    const m=b.material;if(!m.isNodeMaterial&&(isWhole(m)||isPatched(m))){yield* programSteps(m,b.object,b.scene);yield} // it finds it there
    renderer.library.fromMaterial(b.material).build(b);yield
    for(const stage of ['setup','analyze','generate']){
      b.setBuildStage(stage)
      if(b.context.vertex?.isNode)b.flowNodeFromShaderStage('vertex',b.context.vertex)
      for(const shade of ['fragment','vertex','compute'])for(const n of b.flowNodes[shade]){
        b.setBuildStage(stage);b.setShaderStage(shade)
        if(n.isStackNode&&n.hasOutput)yield* stack(b,n,stage)
        else if(stage==='generate')b.flowNode(n);else n.build(b)
        yield
      }
    }
    b.setBuildStage(null);b.setShaderStage(null);b.buildCode();b.buildUpdateNodes();tidy(b)
  }
  builds.inParts=o=>{const {b,run}=start(o);let longest=0,n=0,where='';for(;;){const at=b.buildStage,t=performance.now(),{done}=run.next(),d=performance.now()-t;n++;if(d>longest){longest=d;where=at+' > '+b.buildStage+' '+b.shaderStage+' '+n}if(done)return {b,longest,n,where}}} // for a comparison with three.js's own
  const begun=new Map(),whole=new Set(),JOBS=48,STALE=10e3 // programs in the making, by key; those that failed in parts and are left to three.js
  // As getForRender() of three.js makes one.
  function start(o){
    const {object,scene}=o,b=renderer.backend.createNodeBuilder(object,renderer)
    Object.assign(b,{scene,material:o.material,camera:o.camera,lightsNode:o.lightsNode,environmentNode:builds.getEnvironmentNode(scene),fogNode:builds.getFogNode(scene),clippingContext:o.clippingContext})
    b.context.material=o.material
    return {b,object,geometry:object.geometry,material:object.material,takes:object.receiveShadow,matrices:object.instanceMatrix,tints:object.instanceColor,run:parts(b)}
  }
  // The thing as it was when its text was begun, for one step: another that shares the text may go on with it, while this one wears
  // something else (what is about to turn see-through does so only while it is made ready). It was begun anew then, and made whole in the end.
  function lent(j){
    const {object:o}=j,{material,geometry,receiveShadow,instanceMatrix,instanceColor}=o
    if(material===j.material&&geometry===j.geometry&&receiveShadow===j.takes&&instanceMatrix===j.matrices&&instanceColor===j.tints)return null
    const put=(m,g,r,p,c)=>{o.material=m;o.geometry=g;o.receiveShadow=r;if(o.isInstancedMesh){o.instanceMatrix=p;o.instanceColor=c}}
    put(j.material,j.geometry,j.takes,j.matrices,j.tints)
    return ()=>put(material,geometry,receiveShadow,instanceMatrix,instanceColor)
  }
  // Goes on with the text of this thing's program until the clock says `until`. True: it is there, or three.js has to make it.
  builds.advance=function(o,until){
    const key=this.getForRenderCacheKey(o)
    if(this.get(o).nodeBuilderState!==undefined||this.nodeBuilderCache.has(key)||whole.has(key)||renderer.getOutputRenderTarget()?.multiview)return true
    let j=begun.get(key);const at=performance.now()
    for(const [k,q] of begun){if(q===j||at-q.asked<STALE)break;begun.delete(k)} // nobody waits for it any more: its thing went with its tile, which it would keep
    if(j)begun.delete(key) // the one not asked for the longest goes first
    else{if(begun.size>=JOBS)begun.delete(begun.keys().next().value);j=start(o)}
    j.asked=at;begun.set(key,j)
    const back=lent(j)
    const lean=j.object.isSkinnedMesh?roomy(j.object.skeleton):null
    try{
      while(!j.run.next().done)if(performance.now()>=until)return false
      const state=this._createNodeBuilderState(j.b)
      this.nodeBuilderCache.set(key,state)
      if(alike(j.object))makers.set(state,{instanceMatrix:j.matrices,instanceColor:j.tints})
    }catch(e){whole.add(key);console.warn('B1982 a program in parts:',e)}finally{lean?.();back?.()}
    begun.delete(key)
    return true
  }
  // three.js's instancing with the matrix within reach and without its colour (the patches' vColor has that).
  class Instances extends InstanceNode{
    constructor(o){
      super(o.instanceMatrix.count,o.instanceMatrix,o.instanceColor)
      this.instanceMatrixNode=placed(this,o.instanceMatrix)
      if(o.instanceColor)this.tint=tintOf(o.instanceColor)
    }
    static get type(){return 'PatchInstances'}
    setup(b){
      positionLocal.assign(this.instanceMatrixNode.mul(vec4(positionLocal,1)).xyz)
      if(b.hasGeometryAttribute('normal'))normalLocal.assign(transformNormal(normalLocal,this.instanceMatrixNode))
    }
  }
  const pick=(t,all)=>Object.entries(all).filter(([n])=>t.used.has(n)).map(([n,[type,node]])=>[n,type,typeof node==='function'?node():node]).filter(i=>i[2])

  // The patches count in GLSL's depth (Place turns it back), so their projection has to as well: z' = 2z - w.
  const glDepth=TSL.mat4(vec4(1,0,0,0),vec4(0,1,0,0),vec4(0,0,2,0),vec4(0,0,-1,1))
  // What a material of ours starts from: its program, its uniforms and all that its vertex shader may read.
  function begin(own,b){
    const {object,geometry,scene}=b,m=b.material,patch=own.patch=m._patch??patchOf(m),q=own.q=program(m,object,scene)
    const nodes=own.uniformNodes={}
    for(const [n,type] of Object.entries({...q.vertex.uniforms,...q.fragment.uniforms}))nodes[n]=uniformNode(patch,n,type)
    own.slots=Array.from({length:q.pack.slots},(_,i)=>varyingProperty('vec4','vPatch'+i))
    own.instances=object.isInstancedMesh?new Instances(object):null
    const attributes={}
    // What a mesh does not have reads as 0, as in WebGL.
    for(const [n,type] of Object.entries({...q.vertex.attributes,uv:'vec2',...(m.vertexColors?{color:'USE_COLOR_ALPHA' in definesOf(m,object,scene)?'vec4':'vec3'}:{})})){
      const at=geometry.packed?.[n]
      if(at)attributes[n]=[type,()=>attribute('pack'+at.slot,'vec4')[at.fields]]
      else if(geometry.hasAttribute(n))attributes[n]=[type,()=>attribute(n,type)]
    }
    own.vertexInputs={...attributes,position:['vec3',positionGeometry],normal:['vec3',()=>geometry.hasAttribute('normal')&&normalGeometry],
      instanceMatrix:['mat4',()=>own.instances?.instanceMatrixNode],instanceColor:['vec3',()=>own.instances?.tint],
      modelMatrix:['mat4',modelWorldMatrix],modelViewMatrix:['mat4',modelViewMatrix],viewMatrix:['mat4',cameraViewMatrix],projectionMatrix:['mat4',()=>glDepth.mul(cameraProjectionMatrix)],
      normalMatrix:['mat3',()=>mat3(cameraViewMatrix).mul(modelNormalMatrix)],cameraPosition:['vec3',cameraPosition]}
  }
  const patchedClass=new Map()
  function classFor(type,Base){
    let C=patchedClass.get(type)
    if(!C)patchedClass.set(type,C=class extends Base{
      static get type(){return Base.type}
      setup(b){begin(this,b);super.setup(b)}
      setupPosition(b){
        const q=this.q,t=q.vertex
        b.stack.addToStack(new Part(q,'vertex',[0],pick(t,this.vertexInputs),this.patch,this.uniformNodes))
        positionLocal.assign(expression('g_transformed','vec3'))
        if(t.written.has('objectNormal')&&b.geometry.hasAttribute('normal'))normalLocal.assign(expression('g_objectNormal','vec3'))
        if(this.instances)b.stack.addToStack(this.instances)
        else super.setupPosition(b)
        return positionLocal
      }
      setupVertex(b){
        const mvp=super.setupVertex(b)
        this.vertexNode=TSL.nodeObject(new Place(this.q,this.q.vertex.used.has('mvPosition')?[['mvPosition','vec4',vec4(positionView,1)]]:[],this.patch,this.uniformNodes,this.slots))
        return mvp
      }
      setupDiffuseColor(b){
        const q=this.q,t=q.fragment,m=b.material,depth=typeOf(m)==='MeshDepthMaterial'
        // The plain colour: materialColor has the map in it already, and the patches' text multiplies by the map itself.
        const inputs=pick(t,{diffuse:['vec3',()=>m.color?materialReference('color','color'):vec3(1)],opacity:['float',()=>materialOpacity],emissive:['vec3',()=>materialEmissive],roughness:['float',()=>materialRoughness],metalness:['float',()=>materialMetalness],
          alphaTest:['float',()=>materialAlphaTest],normalInput:['vec3',()=>subBuild(materialNormal,'NORMAL','vec3')],vNormal:['vec3',()=>normalViewGeometry],vViewPosition:['vec3',()=>positionView.negate()],mvPosition:['vec4',()=>vec4(positionView,1)],
          viewMatrix:['mat4',cameraViewMatrix],cameraPosition:['vec3',cameraPosition],gl_FragCoord:['vec4',fragCoord],gl_FrontFacing:['bool',()=>frontFacing]})
        b.stack.addToStack(new Part(q,'fragment',[0],[...inputs,...crossed(q,this.slots)],this.patch,this.uniformNodes))
        const code=t.parts.join('')
        if(depth){super.setupDiffuseColor(b);return}
        diffuseColor.assign(expression('g_diffuseColor','vec4'))
        if(b.isOpaque())diffuseColor.a.assign(1)
        if(code.includes('g_roughnessFactor'))this.roughnessNode=expression('g_roughnessFactor','float')
        if(code.includes('g_metalnessFactor'))this.metalnessNode=expression('g_metalnessFactor','float')
        if(code.includes('g_totalEmissiveRadiance')&&m.emissive)this.emissiveNode=expression('g_totalEmissiveRadiance','vec3')
        if(t.written.has('normal'))this.normalNode=expression('g_normal','vec3')
      }
      // In place of End, where a patch works on the lit colour.
      finish(b,out){
        const lit=vec4(out).toVar(),q=this.q
        b.stack.addToStack(new Part(q,'fragment',[1],[['outgoingInput','vec3',lit.rgb]],this.patch,this.uniformNodes))
        return expression('g_gl_FragColor','vec4')
      }
      // Our nodes alone are no reason to send an object's numbers anew each frame; uniforms of its own are.
      setupObserver(b){const o=super.setupObserver(b);o.hasNode=this.patch.refresh;return o}
    })
    return C
  }

  // ---- a ShaderMaterial, whole (B1675) ----
  // The vertex shader's main(), then its varyings packed and its GLSL depth (-w..w) turned into WebGPU's (0..w).
  class WholeVertex extends Part{
    constructor(q,inputs,patch,nodes,slots){super(q,'vertex',[0],inputs,patch,nodes);this.slots=slots;this.nodeType='vec4'}
    generate(b){
      super.generate(b)
      carry(b,this,this.program,this.slots)
      b.addLineFlowCode('g_gl_Position.z = ( g_gl_Position.z + g_gl_Position.w ) * .5',this)
      return 'g_gl_Position'
    }
  }
  class WholeFragment extends Part{
    constructor(q,inputs,patch,nodes){super(q,'fragment',[0],inputs,patch,nodes);this.nodeType='vec4'}
    generate(b){super.generate(b);return 'g_gl_FragColor'}
  }
  class Whole extends W.NodeMaterial{
    setup(b){
      begin(this,b);const {q,patch,uniformNodes:nodes,slots}=this
      this.vertexNode=TSL.nodeObject(new WholeVertex(q,pick(q.vertex,this.vertexInputs),patch,nodes,slots))
      this.fragmentNode=TSL.nodeObject(new WholeFragment(q,[...pick(q.fragment,{viewMatrix:['mat4',cameraViewMatrix],cameraPosition:['vec3',cameraPosition],gl_FragCoord:['vec4',fragCoord],gl_FrontFacing:['bool',()=>frontFacing]}),...crossed(q,slots)],patch,nodes))
      super.setup(b)
    }
    setupVertex(){return this.vertexNode}
    // Its text ends as the game wrote it: curve, sRGB and fog are in it.
    finish(b,out){return out}
    setupObserver(b){const o=super.setupObserver(b);o.hasNode=this.patch.refresh;return o}
  }

  // ---- the renderer's side ----
  let fogOf=null
  // The fog's colour is in the picture's own colours, as WebGLRenderer hands it over.
  const encoded=new T.Color(),sceneLook={toneMappingExposure:{get value(){return renderer.toneMappingExposure}},fogColor:{get value(){const c=fogOf?.color??black;return onScreen()?encoded.copy(c).convertLinearToSRGB():c}},fogNear:{get value(){return fogOf?.near??0}},fogFar:{get value(){return fogOf?.far??1}},fogDensity:{get value(){return fogOf?.density??0}}}
  const black=new T.Color(0),told=new Set()
  // three.js sends an object's buffers only when it sees a change, and does not look at the matrices and colours of an
  // instanced mesh (far figures and cars, trees): so they are looked at here.
  const versions=({object:{instanceMatrix:m,instanceColor:c}})=>m.version+(c?.version??0)
  function counted(o){
    const needs=o.needsRefresh,seen=new WeakMap()
    o.needsRefresh=function(r,frame){
      const version=versions(r),refresh=needs.call(this,r,frame)
      if(seen.get(r)===version)return refresh
      seen.set(r,version);return true
    }
    o.counted=r=>{seen.set(r,versions(r))} // sent without asking (webgpu-bundles.js told)
    return o
  }
  // three.js's own shadow material has a node for its colour, a constant, and for that it went over every thing in the
  // shadow maps in every picture. One with a picture to cut holes by keeps to it.
  const observeShade=W.NodeMaterial.prototype.setupObserver
  W.NodeMaterial.prototype.setupObserver=function(b){
    const o=observeShade.call(this,b),m=b.material
    if(!m.isShadowPassMaterial||m._patch||m.map||m.alphaMap||m.alphaTest||b.object.material?.isNodeMaterial||b.object.isSkinnedMesh||b.object.morphTargetInfluences)return o
    o.hasNode=false
    return b.object.isInstancedMesh?counted(o):o
  }
  function watched(n){
    const observe=n.setupObserver
    n.setupObserver=function(b){
      return b.object.isInstancedMesh?counted(observe.call(this,b)):observe.call(this,b)
    }
    n.setupOutput=function(b,out){
      if(this.patch?.text.late)out=this.finish(b,out)
      else{
        const fog=this.fog===true&&!!b.scene?.fog,look=lookOf(b.material)
        if(fog||look){output.assign(out);out=vec4(endOf(fog,look).toVar())}
      }
      return this.premultipliedAlpha===true?this.setupPremultipliedAlpha(b,out):out
    }
    return n
  }
  // So nothing is left for three.js's pass over the whole picture, nor for the half-float picture it reads.
  renderer._getFrameBufferTarget=()=>null
  Object.defineProperty(renderer,'needsFrameBufferTarget',{get:()=>false})
  quickLights(W.LightsNode)
  // Another curve, or a render target in the canvas's place, is another program.
  const nodes=renderer._nodes,cacheKey=nodes.getCacheKey
  nodes.getCacheKey=function(scene,lights){return cacheKey.call(this,scene,lights)+(onScreen()?1+renderer.toneMapping:0)}
  // The background colour is cleared, not drawn.
  const back=renderer._background,update=back.update,painted=new T.Color()
  back.update=function(scene,list,context){
    const colour=scene.background
    if(!colour?.isColor||!onScreen())return update.call(this,scene,list,context)
    scene.background=painted.copy(colour).convertLinearToSRGB()
    try{return update.call(this,scene,list,context)}finally{scene.background=colour}
  }
  const plain=renderer.library.fromMaterial.bind(renderer.library),fromMaterial=m=>{const n=plain(m);return n&&!m.isNodeMaterial?watched(n):n}
  renderer.library.fromMaterial=material=>{
    const whole=isWhole(material)
    if(material.isNodeMaterial||!whole&&!isPatched(material))return fromMaterial(material)
    const Base=whole?null:renderer.library.getMaterialNodeClass(material.type);if(!whole&&!Base)return fromMaterial(material)
    const n=new (whole?Whole:classFor(material.type,Base))
    for(const key in material)if(key!=='_patch')n[key]=material[key]
    const setup=n.setup
    n.setup=b=>{
      try{return setup.call(n,b)}catch(e){
        const key=material.customProgramCacheKey();if(!told.has(key)){told.add(key);console.error('[webgpu-patch] '+(material.name||material.type)+' '+key.slice(0,60)+': '+e.message)}
        throw e
      }
    }
    return watched(n)
  }
  const most=renderer.backend.device?.limits?.maxVertexBuffers??8
  // An instanced mesh needs one or two of them for itself; a mesh may be given its normals later, so it is counted again.
  const room=o=>o.isInstancedMesh?most-(o.instanceColor?1:0)-1:most
  // Shadows of a mesh with a depth material of its own (customDepthMaterial, which WebGPURenderer does not know).
  const shades=new WeakMap()
  function shadeOf(depth,like){
    let s=shades.get(depth)
    if(!s){
      s=new (classFor('shadow',W.NodeMaterial));s.patchType='MeshDepthMaterial';s.colorNode=vec4(0,0,0,1);s.isShadowPassMaterial=true;s.name='ShadowMaterial';s.blending=T.NoBlending;s.fog=false
      s.onBeforeCompile=depth.onBeforeCompile.bind(depth);s.customProgramCacheKey=()=>'shade'+depth.customProgramCacheKey();s.map=depth.map
      shades.set(depth,s);patchOf(s)
    }
    return s
  }
  // B1982: a shadow reads its thing's picture only for where that cuts holes. three.js has it read for the alpha alone too, which goes
  // nowhere, by a node of each material's own: every house had a program for its shadow put together, 2 to 12 ms, and a picture bound.
  const shadowNodes=renderer._getShadowNodes
  renderer._getShadowNodes=function(m){
    const q=shadowNodes.call(this,m)
    if(q.colorNode!==null&&!(m.alphaTest>0)&&!m.colorNode&&!m.castShadowNode)q.colorNode=null
    return q
  }
  // WebGLRenderer draws the far sides of a one-sided mesh into the shadow map, so its lit sides do not shade themselves;
  // WebGPURenderer draws the near ones unless the material says otherwise. Said once per material, before its program.
  const cast={[T.FrontSide]:T.BackSide,[T.BackSide]:T.FrontSide,[T.DoubleSide]:T.DoubleSide}
  const renderObject=renderer.renderObject,canvasSize=new T.Vector2(),square=squares(()=>renderer.getRenderTarget()?.height??renderer.getDrawingBufferSize(canvasSize).y,()=>renderer.getPixelRatio())
  renderer.square=o=>o.material.isPointsMaterial?square(o):o // webgpu-bundles.js
  let lookNow=null,endNow=null // no key to build for every object
  renderer.renderObject=function(object,scene,camera,geometry,material,group,lights,clipping,pass){
    if(object.isPoints&&material.isPointsMaterial){object=square(object);geometry=object.geometry;material=object.material}
    if(scene.fog)fogOf=scene.fog
    const look=lookOf(null);if(look!==lookNow){lookNow=look;endNow=endOf(true,look)}
    // The fog's node is ours as well, else three.js makes one of its own for every scene.
    const end=scene.fog?endNow:null;if(scene.fogNode!==end)scene.fogNode=end
    if(material.shadowSide===null)material.shadowSide=cast[material.side]
    // B1982: a new thing's corners and texts are made here, before three.js's part: both count in the picture's time for first drawings.
    if(renderer.firsts?.skips(object,scene,camera,material,geometry))return
    const free=room(object)
    if(geometry.packed===undefined||geometry.packedAt!==count(geometry)||free<geometry.packedFor){const t=performance.now();fit(geometry,free);renderer.firsts?.spend(performance.now()-t)}else if(geometry.packed)refit(geometry)
    if(object.isInstancedMesh&&geometry.packedAt>free&&!crowded.has(object.instanceMatrix))crowded.add(object.instanceMatrix)
    const over=scene.overrideMaterial
    if(over!==null&&over!==undefined){
      const depth=object.customDepthMaterial
      if(depth&&over.isShadowPassMaterial&&isPatched(depth)){
        scene.overrideMaterial=shadeOf(depth,over)
        try{return renderObject.call(this,object,scene,camera,geometry,material,group,lights,clipping,pass)}finally{scene.overrideMaterial=over}
      }
    }else{
      const p=material._patch
      // A pass that reads another kind of picture than before (multisampled, sharp) is another program.
      if(p?.pictures&&p.pictures.key!==picturesOf(material.uniforms,gone).key)material.needsUpdate=true
      if(p===undefined?isPatched(material)||isWhole(material):p!==null&&p.version!==material.version){
        const t=performance.now()
        try{patchOf(material)}catch(e){material._patch=null;console.error('[webgpu-patch] '+(material.name||material.type)+': '+e.message)}
        renderer.firsts?.spend(performance.now()-t)
      }
    }
    return renderObject.call(this,object,scene,camera,geometry,material,group,lights,clipping,pass)
  }
  // B1676: the canvas smoothed (4×) and with a depth, for a scene drawn straight to it, or plain, for a last pass that only
  // fills it (bloom.js, plain.js). three.js makes the canvas's buffers anew when this changes.
  renderer.smoothCanvas=on=>{renderer._samples=on?4:0;renderer.depth=on}
  // GLSL's depth for the passes that go from the picture back into the world (taa.js, speed-blur.js): z -w..w.
  renderer.frames=frames(renderer)
  renderer.passes=passes(renderer,m=>!m._patch?.pictures||m._patch.pictures.key===picturesOf(m.uniforms,gone).key)
  renderer.glDepth=new T.Matrix4().set(1,0,0,0,0,1,0,0,0,0,2,-1,0,0,0,1)
  return {programs}
}
