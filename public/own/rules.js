// own/rules.js (B2297, docs/own-renderer.md): what the renderer decides without a graphics card: how a material is laid on the picture, what is drawn first,
// which part of a mesh. After three.js r182 (WebGPUPipelineUtils, RenderList), so the picture is the same.
import * as T from '../vendor/three.core.min.js'

const FACTORS={[T.ZeroFactor]:'zero',[T.OneFactor]:'one',[T.SrcColorFactor]:'src',[T.OneMinusSrcColorFactor]:'one-minus-src',[T.SrcAlphaFactor]:'src-alpha',[T.OneMinusSrcAlphaFactor]:'one-minus-src-alpha',
  [T.DstAlphaFactor]:'dst-alpha',[T.OneMinusDstAlphaFactor]:'one-minus-dst-alpha',[T.DstColorFactor]:'dst',[T.OneMinusDstColorFactor]:'one-minus-dst',[T.SrcAlphaSaturateFactor]:'src-alpha-saturated'}
const SUMS={[T.AddEquation]:'add',[T.SubtractEquation]:'subtract',[T.ReverseSubtractEquation]:'reverse-subtract',[T.MinEquation]:'min',[T.MaxEquation]:'max'}
const NEARER={[T.NeverDepth]:'never',[T.AlwaysDepth]:'always',[T.LessDepth]:'less',[T.LessEqualDepth]:'less-equal',[T.EqualDepth]:'equal',[T.GreaterEqualDepth]:'greater-equal',[T.GreaterDepth]:'greater',[T.NotEqualDepth]:'not-equal'}
const part=(srcFactor,dstFactor,operation='add')=>({srcFactor,dstFactor,operation}),known=(table,n,what)=>table[n]??(()=>{throw new Error('own renderer: no '+what+' '+n)})()

// How the colour goes over what is there; null: it takes its place.
export function blendOf(m){
  const {blending:b}=m
  if(b===T.NoBlending||b===T.NormalBlending&&m.transparent===false)return null
  if(b===T.CustomBlending){
    const src=known(FACTORS,m.blendSrc,'blend factor'),dst=known(FACTORS,m.blendDst,'blend factor'),sum=known(SUMS,m.blendEquation,'blend equation')
    return {color:part(src,dst,sum),alpha:part(m.blendSrcAlpha===null?src:known(FACTORS,m.blendSrcAlpha,'blend factor'),m.blendDstAlpha===null?dst:known(FACTORS,m.blendDstAlpha,'blend factor'),m.blendEquationAlpha===null?sum:known(SUMS,m.blendEquationAlpha,'blend equation'))}
  }
  const pre=m.premultipliedAlpha,over=part('one','one-minus-src-alpha')
  if(b===T.NormalBlending)return {color:pre?over:part('src-alpha','one-minus-src-alpha'),alpha:over}
  if(b===T.AdditiveBlending)return {color:part(pre?'one':'src-alpha','one'),alpha:part('one','one')}
  if(b===T.SubtractiveBlending&&pre)return {color:part('zero','one-minus-src'),alpha:part('zero','one')}
  if(b===T.MultiplyBlending&&pre)return {color:part('dst','one-minus-src-alpha'),alpha:part('zero','one')}
  throw new Error('own renderer: no blending '+b+(pre?' premultiplied':''))
}
// What is not drawn. turned: the thing is mirrored (its matrix turns it inside out). side: the material's, or the one drawn now.
export const cullOf=side=>side===T.DoubleSide?'none':side===T.BackSide?'front':'back'
// WebGL draws the far sides of a one-sided thing into the shadow maps, so its lit sides do not shade themselves.
export const castSide=m=>m.shadowSide??(m.side===T.FrontSide?T.BackSide:m.side===T.BackSide?T.FrontSide:T.DoubleSide)
export const topologyOf=o=>o.isLineSegments?'line-list':o.isLine?'line-strip':'triangle-list'
export function depthOf(m,format){
  if(!format)return undefined
  return {format,depthWriteEnabled:!!m.depthWrite,depthCompare:m.depthTest===false?'always':known(NEARER,m.depthFunc,'depth test'),
    ...(m.polygonOffset?{depthBias:Math.trunc(m.polygonOffsetUnits),depthBiasSlopeScale:m.polygonOffsetFactor,depthBiasClamp:0}:{})}
}
// All of it as one key: things with the same key and the same program share a pipeline. (Numbers only: it is asked for each new thing.)
export function stateKey(m,side,turned,object,to){
  return [m.blending,+m.transparent,+m.premultipliedAlpha,m.blending===T.CustomBlending?[m.blendSrc,m.blendDst,m.blendEquation,m.blendSrcAlpha,m.blendDstAlpha,m.blendEquationAlpha].join('_'):'',+m.colorWrite,+m.depthWrite,+m.depthTest,m.depthFunc,
    m.polygonOffset?m.polygonOffsetUnits+'_'+m.polygonOffsetFactor:'',+(m.alphaToCoverage&&to.samples>1),side,+turned,topologyOf(object),object.geometry?.index&&object.isLine&&!object.isLineSegments?object.geometry.index.array.BYTES_PER_ELEMENT:0,to.key].join()
}
// The parts of a pipeline that are not its program's. to: {formats:[…], depth, samples}.
export function fixedOf(m,side,turned,object,to){
  const topology=topologyOf(object),index=object.geometry?.index,mesh=topology==='triangle-list'
  const blend=blendOf(m),depthStencil=depthOf(m,to.depth);if(!mesh&&depthStencil){delete depthStencil.depthBias;delete depthStencil.depthBiasSlopeScale;delete depthStencil.depthBiasClamp}
  return {
    primitive:{topology,frontFace:turned?'cw':'ccw',cullMode:mesh?cullOf(side):'none',...(topology==='line-strip'&&index?{stripIndexFormat:index.array.BYTES_PER_ELEMENT===4?'uint32':'uint16'}:{})},
    targets:to.formats.map(format=>({format,...(blend?{blend}:{}),writeMask:m.colorWrite===false?0:15})),
    ...(depthStencil?{depthStencil}:{}),
    multisample:{count:to.samples,...(m.alphaToCoverage&&to.samples>1?{alphaToCoverageEnabled:true}:{})}
  }
}
// The part of a mesh that is drawn: {count, first, instances, base} or null when nothing is.
export function partOf(object,geometry,group,out={}){
  const {index,drawRange}=geometry,points=geometry.attributes.position,all=index?index.count:points?points.count:0
  let from=drawRange.start,to=drawRange.start+drawRange.count
  if(group){from=Math.max(from,group.start);to=Math.min(to,group.start+group.count)}
  from=Math.max(from,0);to=Math.min(to,all)
  const count=to-from;if(!(count>0)||count===Infinity)return null
  let instances=1
  if(object.isInstancedMesh)instances=object.count
  else if(geometry.isInstancedBufferGeometry){
    // (three.js notes how many there are the first time it draws one; here the least its own arrays have.)
    let most=Infinity;for(const n in geometry.attributes){const a=geometry.attributes[n];if(a.isInstancedBufferAttribute)most=Math.min(most,a.count*a.meshPerAttribute);else if(a.data?.isInstancedInterleavedBuffer)most=Math.min(most,a.data.count*a.data.meshPerAttribute)}
    instances=Math.min(geometry.instanceCount,most);if(instances===Infinity)instances=1
  }
  if(!(instances>0))return null
  out.count=count;out.first=from;out.instances=instances;return out
}
// Solid things nearest first, what is seen through farthest first; before that the game's own orders.
export const solidFirst=(a,b)=>a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||a.z-b.z||a.id-b.id
export const farFirst=(a,b)=>a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||b.z-a.z||a.id-b.id
// The lights of a scene in its order, by kind. key: how many of each there are, by which programs differ.
export function lightsOf(list){
  const out={hemi:[],sun:[],point:[],spot:[],probe:[],ambient:[],key:''}
  for(const l of list){
    const to=l.isDirectionalLight?out.sun:l.isHemisphereLight?out.hemi:l.isPointLight?out.point:l.isSpotLight?out.spot:l.isLightProbe?out.probe:l.isAmbientLight?out.ambient:null
    if(!to)throw new Error('own renderer: no light '+l.type)
    to.push(l)
  }
  out.key=[out.hemi.length,out.sun.length,out.sun.filter(l=>l.castShadow).length,out.point.length,out.spot.length,out.probe.length,out.ambient.length].join()
  return out
}
// One value into a block of numbers, as WGSL lays it out.
export function lay(view,at,type,v){
  if(v===null||v===undefined){const n=sizes[type]??0;for(let i=0;i<n;i++)view[at+i]=0;return}
  if(typeof v==='number'){view[at]=v;return}
  if(typeof v==='boolean'){view[at]=+v;return}
  if(v.isMatrix3){const e=v.elements;for(let c=0;c<3;c++){view[at+c*4]=e[c*3];view[at+c*4+1]=e[c*3+1];view[at+c*4+2]=e[c*3+2];view[at+c*4+3]=0}return}
  const e=v.isMatrix4?v.elements:typeof v.length==='number'?v:null // (a vector's length is a function)
  if(e){
    if(typeof e[0]==='object'){const step=stepOf(type);for(let i=0;i<e.length;i++)lay(view,at+i*step,innerOf(type),e[i]);return}
    const inner=innerOf(type),wide=type.includes('[')&&inner!=='mat4'&&inner!=='mat3'?sizes[inner]??1:0
    if(wide&&wide<4){for(let i=0,k=0;k<e.length;i++,k+=wide)for(let j=0;j<wide;j++)view[at+i*4+j]=e[k+j];return}
    view.set(e,at);return
  }
  if(v.isColor){view[at]=v.r;view[at+1]=v.g;view[at+2]=v.b;return}
  view[at]=v.x;view[at+1]=v.y
  if(v.z!==undefined)view[at+2]=v.z
  if(v.w!==undefined)view[at+3]=v.w
}
const sizes={float:1,int:1,uint:1,bool:1,vec2:2,vec3:3,color:3,vec4:4,mat3:12,mat4:16}
const innerOf=t=>{const k=t.indexOf('[');return k<0?t:t.slice(0,k)},stepOf=t=>Math.ceil((sizes[innerOf(t)]??4)/4)*4
