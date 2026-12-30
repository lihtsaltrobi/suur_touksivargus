// B2297: how the game's things lie on the graphics card, as plain rules (docs/own-renderer.md, part 2): which format a picture has, how
// it is read, how an attribute's numbers are laid out. No device here, so the texts (own/text.js) and the pipelines (own/frame.js)
// can ask the same as the store (own/store.js).
import {
  SRGBColorSpace,RGBAFormat,RGBFormat,RGFormat,RedFormat,RedIntegerFormat,RGIntegerFormat,RGBAIntegerFormat,DepthFormat,DepthStencilFormat,
  UnsignedByteType,ByteType,ShortType,UnsignedShortType,IntType,UnsignedIntType,HalfFloatType,FloatType,UnsignedInt248Type,UnsignedInt5999Type,UnsignedInt101111Type,
  NearestFilter,NearestMipmapNearestFilter,NearestMipmapLinearFilter,LinearMipmapNearestFilter,RepeatWrapping,MirroredRepeatWrapping,
  NeverCompare,LessCompare,EqualCompare,LessEqualCompare,GreaterCompare,NotEqualCompare,GreaterEqualCompare,AlwaysCompare
} from '../vendor/three.core.min.js'

// (three.js's classes have no names of their own once they are packed: what each says it is.)
export const nameOf=t=>(t.name||t.uuid||'')+' ('+(Object.keys(t).filter(k=>/^is[A-Z]/.test(k)&&t[k]===true).at(-1)?.slice(2)||t.constructor.name)+')'
const refuse=(t,what)=>{throw new Error('own/store: '+what+': '+nameOf(t))}

// ---- pictures ----
const numbers=(r,g,a)=>new Map([[RedFormat,r],[RGFormat,g],[RGBAFormat,a]])
const FORMATS=new Map([
  [UnsignedByteType,numbers('r8unorm','rg8unorm','rgba8unorm')],[ByteType,numbers('r8snorm','rg8snorm','rgba8snorm')],
  [HalfFloatType,numbers('r16float','rg16float','rgba16float')],[FloatType,numbers('r32float','rg32float','rgba32float')],
  [ShortType,numbers('r16sint','rg16sint','rgba16sint')],[UnsignedShortType,numbers('r16uint','rg16uint','rgba16uint')],
  [IntType,numbers('r32sint','rg32sint','rgba32sint')],[UnsignedIntType,numbers('r32uint','rg32uint','rgba32uint')]
])
FORMATS.set(UnsignedInt5999Type,new Map([[RGBFormat,'rgb9e5ufloat']]))
FORMATS.set(UnsignedInt101111Type,new Map([[RGBFormat,'rg11b10ufloat']]))
for(const [type,sign] of [[IntType,'sint'],[UnsignedIntType,'uint']]){
  const m=FORMATS.get(type);m.set(RedIntegerFormat,'r32'+sign);m.set(RGIntegerFormat,'rg32'+sign);m.set(RGBAIntegerFormat,'rgba32'+sign)
}
const DEPTHS=new Map([[UnsignedShortType,'depth16unorm'],[UnsignedIntType,'depth24plus'],[FloatType,'depth32float']])
// The format of a texture, or an error with its name.
export function formatOf(t){
  let f
  if(t.isCompressedTexture)refuse(t,'a compressed picture')
  if(t.format===DepthFormat)f=DEPTHS.get(t.type)
  // (With a float depth the stencil needs a feature that a device may lack: not offered.)
  else if(t.format===DepthStencilFormat)f=t.type===UnsignedInt248Type?'depth24plus-stencil8':undefined
  else f=FORMATS.get(t.type)?.get(t.format)
  if(!f)refuse(t,'a picture of format '+t.format+' and type '+t.type)
  return f==='rgba8unorm'&&t.colorSpace===SRGBColorSpace?'rgba8unorm-srgb':f
}
const parts=f=>f.startsWith('rgba')||f.startsWith('bgra')?4:f.startsWith('rg')?2:1
// Bytes of one texel, as they are sent and as they are counted (of depth24plus only the count means anything).
export function bytesOf(f){
  if(f==='depth16unorm')return 2
  if(f==='rgb9e5ufloat'||f==='rg11b10ufloat'||f.startsWith('depth'))return 4
  return parts(f)*(/8/.test(f)?1:/16/.test(f)?2:4)
}
// Can be drawn into, by every device: what mipmaps are made with, and what a canvas is copied into.
export const drawable=f=>!/snorm|rgb9e5|rg11b10|depth/.test(f)
// The numbers of a format as they come back from the card.
export function arrayOf(f){
  if(f==='depth16unorm')return Uint16Array
  if(f==='depth32float'||/32float/.test(f))return Float32Array
  if(/16float|16uint/.test(f))return Uint16Array
  if(/16sint/.test(f))return Int16Array
  if(/32uint|rgb9e5|rg11b10/.test(f))return Uint32Array
  if(/32sint/.test(f))return Int32Array
  return /snorm|8sint/.test(f)?Int8Array:Uint8Array
}
// How a texture is read, as a bind group layout wants it. smooth: the device can mix neighbours of 32 bit floats (float32-filterable);
// without that such a picture is read with the 'near' sampler. A depth picture of a target with several samples is read with several.
export function howOf(t,smooth=false){
  if(t.isData3DTexture)refuse(t,'a picture with depth')
  const viewDimension=t.isCubeTexture?'cube':t.isDataArrayTexture||t.isArrayTexture?'2d-array':'2d'
  if(t.isDepthTexture)return {sampleType:'depth',viewDimension,multisampled:samplesOf(t.renderTarget)>1}
  const f=formatOf(t)
  return {sampleType:/uint/.test(f)?'uint':/sint/.test(f)?'sint':/32float/.test(f)&&!smooth?'unfilterable-float':'float',viewDimension,multisampled:false}
}
// The same in the words of own/text.js.
export const kindOf=({sampleType:s,viewDimension:v,multisampled:m})=>s==='depth'?m?'depth-ms':'depth':v
// WebGPU knows one sample and four.
export const samplesOf=target=>target?.samples>=4?4:1
export const levelsOf=(t,w,h)=>t.generateMipmaps?Math.floor(Math.log2(Math.max(w,h)))+1:1

// ---- samplers ----
const wrap=v=>v===RepeatWrapping?'repeat':v===MirroredRepeatWrapping?'mirror-repeat':'clamp-to-edge'
const COMPARE=new Map([[NeverCompare,'never'],[LessCompare,'less'],[EqualCompare,'equal'],[LessEqualCompare,'less-equal'],[GreaterCompare,'greater'],[NotEqualCompare,'not-equal'],[GreaterEqualCompare,'greater-equal'],[AlwaysCompare,'always']])
const near=v=>v===NearestFilter||v===NearestMipmapNearestFilter||v===NearestMipmapLinearFilter?'nearest':'linear'
// t: a texture or null; kind: 'smooth' | 'near' | 'compare' as own/text.js says it, or none: as the texture itself has it.
export function samplerOf(t,kind){
  const u=wrap(t?.wrapS),v=wrap(t?.wrapT),w=wrap(t?.wrapR)
  const d={addressModeU:u,addressModeV:v,addressModeW:w,magFilter:'linear',minFilter:'linear',mipmapFilter:'linear',maxAnisotropy:1}
  if(t){
    d.magFilter=near(t.magFilter);d.minFilter=near(t.minFilter)
    d.mipmapFilter=t.minFilter===NearestFilter||t.minFilter===NearestMipmapNearestFilter||t.minFilter===LinearMipmapNearestFilter?'nearest':'linear'
  }
  if(kind==='near')d.magFilter=d.minFilter=d.mipmapFilter='nearest'
  if(kind==='compare'||kind===undefined&&t?.compareFunction)d.compare=COMPARE.get(t?.compareFunction||LessEqualCompare)
  // Only where all three are smooth: anything else is refused.
  if(t&&d.magFilter==='linear'&&d.minFilter==='linear'&&d.mipmapFilter==='linear')d.maxAnisotropy=Math.max(1,Math.min(16,Math.floor(t.anisotropy||1)))
  return d
}

// ---- attributes ----
const KINDS=new Map([[Float32Array,['float32',0]],[Uint32Array,['uint32',4294967295]],[Int32Array,['sint32',2147483647]],
  [Uint16Array,['uint16',65535]],[Int16Array,['sint16',32767]],[Uint8Array,['uint8',255]],[Uint8ClampedArray,['uint8',255]],[Int8Array,['sint8',127]]])
if(typeof Float16Array!=='undefined')KINDS.set(Float16Array,['float16',0])
const many=(kind,n)=>n===1?kind:kind+'x'+n
// How an attribute lies in its buffer: {format, stride, offset, each, wide}: format, stride and offset as a pipeline wants them, each: 1 when it
// goes on once per instance. A step that is no multiple of 4 bytes cannot be read by WebGPU: such an array goes to the card as 32 bit
// numbers (wide: {to: the array they become, div: what a normalized one is divided by, signed}); a normalized one as floats between
// -1 and 1. The game keeps its own array as it is. columns: 4 for a matrix (an instance's place): as many of these, 16 bytes apart; else 1.
export function layoutOf(a){
  const data=a.isInterleavedBufferAttribute?a.data:null,array=(data??a).array,matrix=a.itemSize===16&&array instanceof Float32Array&&!data,n=matrix?4:a.itemSize
  if(a.isGLBufferAttribute||!ArrayBuffer.isView(array))refuse(a,'numbers that are no typed array')
  let [kind,most]=KINDS.get(array.constructor)??refuse(a,'an attribute of '+array.constructor.name)
  if(a.isFloat16BufferAttribute)kind='float16'
  if(n<1||n>4)refuse(a,'an attribute of '+n+' numbers')
  if((data?data.meshPerAttribute:a.meshPerAttribute)>1)refuse(a,'numbers for several instances at once')
  const each=(data?data.isInstancedInterleavedBuffer:a.isInstancedBufferAttribute)?1:0,size=array.BYTES_PER_ELEMENT
  const at=data?a.offset*size:0,step=data?data.stride*size:a.itemSize*size,shrunk=!!a.normalized&&most>0
  // As it is: 32 bit numbers, or two or four smaller ones (three are never read).
  if(step%4===0&&at%4===0&&(size===4&&!shrunk||size<4&&(n===2||n===4)))return {format:many(shrunk?kind.replace(/^(u|s)int/,(_,s)=>s==='u'?'unorm':'snorm'):kind,n),stride:step,offset:at,each,columns:matrix?4:1,wide:null}
  if(data)refuse(a,'numbers side by side with others that WebGPU cannot read')
  if(kind==='float16')refuse(a,'one or three half floats')
  const to=shrunk?Float32Array:kind[0]==='u'?Uint32Array:Int32Array
  return {format:many(shrunk?'float32':to===Uint32Array?'uint32':'sint32',n),stride:4*n,offset:0,each,columns:1,wide:{to,div:shrunk?most:0,signed:shrunk&&kind[0]==='s'}}
}
// The numbers of the corners' order: two bytes stay two; single bytes, which WebGPU cannot read, become two.
export function indexFormat(a){
  const {array}=a
  if(array instanceof Uint32Array)return 'uint32'
  if(array instanceof Uint16Array||array instanceof Uint8Array)return 'uint16'
  return refuse(a,'an index of '+array?.constructor.name)
}
const bytes={to:Uint16Array,div:0,signed:false}
export const indexLayout=a=>(indexFormat(a),a.array instanceof Uint8Array?bytes:null)
export function widened(array,from,to,{to:Kind,div,signed}){
  if(!div)return new Kind(array.subarray(from,to))
  const out=new Kind(to-from)
  for(let i=from,k=0;i<to;i++,k++){const v=array[i]/div;out[k]=signed&&v<-1?-1:v}
  return out
}
