// own/gl-formats.js (B2307, docs/own-gl.md): WebGPU's words in WebGL2's numbers, as plain rules for own/gl-device.js. No context here: Node reads it too.
export const G={
  POINTS:0,LINES:1,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,
  ZERO:0,ONE:1,NEVER:512,CW:2304,CCW:2305,FRONT:1028,BACK:1029,
  CULL_FACE:2884,DEPTH_TEST:2929,BLEND:3042,POLYGON_OFFSET_FILL:32823,SAMPLE_ALPHA_TO_COVERAGE:32926,DITHER:3024,
  BYTE:5120,UNSIGNED_BYTE:5121,SHORT:5122,UNSIGNED_SHORT:5123,INT:5124,UNSIGNED_INT:5125,FLOAT:5126,HALF_FLOAT:5131,
  DEPTH_COMPONENT:6402,RED:6403,RGB:6407,RGBA:6408,RG:33319,RG_INTEGER:33320,RED_INTEGER:36244,RGBA_INTEGER:36249,DEPTH_STENCIL:34041,
  UNSIGNED_INT_24_8:34042,UNSIGNED_INT_5_9_9_9_REV:35902,UNSIGNED_INT_10F_11F_11F_REV:35899,
  NEAREST:9728,LINEAR:9729,NEAREST_MIPMAP_NEAREST:9984,LINEAR_MIPMAP_NEAREST:9985,NEAREST_MIPMAP_LINEAR:9986,LINEAR_MIPMAP_LINEAR:9987,
  TEXTURE_MAG_FILTER:10240,TEXTURE_MIN_FILTER:10241,TEXTURE_WRAP_S:10242,TEXTURE_WRAP_T:10243,TEXTURE_WRAP_R:32882,REPEAT:10497,CLAMP_TO_EDGE:33071,MIRRORED_REPEAT:33648,
  TEXTURE_COMPARE_MODE:34892,TEXTURE_COMPARE_FUNC:34893,COMPARE_REF_TO_TEXTURE:34894,TEXTURE_MIN_LOD:33082,TEXTURE_BASE_LEVEL:33084,TEXTURE_MAX_LEVEL:33085,TEXTURE_MAX_ANISOTROPY:34046,
  TEXTURE_2D:3553,TEXTURE_2D_ARRAY:35866,TEXTURE_CUBE_MAP:34067,TEXTURE_CUBE_MAP_POSITIVE_X:34069,TEXTURE0:33984,
  ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963,UNIFORM_BUFFER:35345,PIXEL_PACK_BUFFER:35051,STREAM_DRAW:35040,STREAM_READ:35041,STATIC_DRAW:35044,DYNAMIC_DRAW:35048,
  READ_FRAMEBUFFER:36008,DRAW_FRAMEBUFFER:36009,RENDERBUFFER:36161,COLOR_ATTACHMENT0:36064,DEPTH_ATTACHMENT:36096,DEPTH_STENCIL_ATTACHMENT:33306,FRAMEBUFFER_COMPLETE:36053,NONE:0,
  COLOR_BUFFER_BIT:16384,DEPTH_BUFFER_BIT:256,COLOR:6144,DEPTH:6145,SAMPLES:32937,
  VERTEX_SHADER:35633,FRAGMENT_SHADER:35632,COMPILE_STATUS:35713,LINK_STATUS:35714,COMPLETION_STATUS:37297,
  UNPACK_ALIGNMENT:3317,UNPACK_ROW_LENGTH:3314,UNPACK_IMAGE_HEIGHT:32878,UNPACK_FLIP_Y:37440,UNPACK_PREMULTIPLY_ALPHA:37441,PACK_ALIGNMENT:3333,PACK_ROW_LENGTH:3330,
  IMPLEMENTATION_COLOR_READ_TYPE:35738,IMPLEMENTATION_COLOR_READ_FORMAT:35739,
  MAX_TEXTURE_SIZE:3379,MAX_RENDERBUFFER_SIZE:34024,MAX_TEXTURE_IMAGE_UNITS:34930,MAX_VARYING_VECTORS:36348,MAX_UNIFORM_BLOCK_SIZE:35376,UNIFORM_BUFFER_OFFSET_ALIGNMENT:35380,
  SYNC_GPU_COMMANDS_COMPLETE:37143,SYNC_STATUS:37140,SIGNALED:37145
}
const no=(what,v)=>{throw new Error('own/gl: no '+what+' '+v)},known=(table,what)=>v=>table[v]??no(what,v)

// ---- pictures ----
// [the card's own format, as it is sent, the kind of number, the array its numbers go in]
const texels={r8:[33321,G.RED,G.UNSIGNED_BYTE],rg8:[33323,G.RG,G.UNSIGNED_BYTE],rgba8:[32856,G.RGBA,G.UNSIGNED_BYTE],srgb8:[35907,G.RGBA,G.UNSIGNED_BYTE],
  r8s:[36756,G.RED,G.BYTE],rg8s:[36757,G.RG,G.BYTE],rgba8s:[36759,G.RGBA,G.BYTE],
  r16f:[33325,G.RED,G.HALF_FLOAT],rg16f:[33327,G.RG,G.HALF_FLOAT],rgba16f:[34842,G.RGBA,G.HALF_FLOAT],r32f:[33326,G.RED,G.FLOAT],rg32f:[33328,G.RG,G.FLOAT],rgba32f:[34836,G.RGBA,G.FLOAT]}
const FORMATS={r8unorm:texels.r8,rg8unorm:texels.rg8,rgba8unorm:texels.rgba8,'rgba8unorm-srgb':texels.srgb8,r8snorm:texels.r8s,rg8snorm:texels.rg8s,rgba8snorm:texels.rgba8s,
  r16float:texels.r16f,rg16float:texels.rg16f,rgba16float:texels.rgba16f,r32float:texels.r32f,rg32float:texels.rg32f,rgba32float:texels.rgba32f,
  rgba8uint:[36220,G.RGBA_INTEGER,G.UNSIGNED_BYTE],rgba8sint:[36238,G.RGBA_INTEGER,G.BYTE],
  r16sint:[33331,G.RED_INTEGER,G.SHORT],rg16sint:[33337,G.RG_INTEGER,G.SHORT],rgba16sint:[36232,G.RGBA_INTEGER,G.SHORT],r16uint:[33332,G.RED_INTEGER,G.UNSIGNED_SHORT],rg16uint:[33338,G.RG_INTEGER,G.UNSIGNED_SHORT],rgba16uint:[36214,G.RGBA_INTEGER,G.UNSIGNED_SHORT],
  r32sint:[33333,G.RED_INTEGER,G.INT],rg32sint:[33339,G.RG_INTEGER,G.INT],rgba32sint:[36226,G.RGBA_INTEGER,G.INT],r32uint:[33334,G.RED_INTEGER,G.UNSIGNED_INT],rg32uint:[33340,G.RG_INTEGER,G.UNSIGNED_INT],rgba32uint:[36208,G.RGBA_INTEGER,G.UNSIGNED_INT],
  rgb9e5ufloat:[35901,G.RGB,G.UNSIGNED_INT_5_9_9_9_REV],rg11b10ufloat:[35898,G.RGB,G.UNSIGNED_INT_10F_11F_11F_REV],
  depth16unorm:[33189,G.DEPTH_COMPONENT,G.UNSIGNED_SHORT],depth24plus:[33190,G.DEPTH_COMPONENT,G.UNSIGNED_INT],depth32float:[36012,G.DEPTH_COMPONENT,G.FLOAT],'depth24plus-stencil8':[35056,G.DEPTH_STENCIL,G.UNSIGNED_INT_24_8]}
export const textureFormat=known(FORMATS,'picture of format')
export const channels=f=>f===G.RGBA||f===G.RGBA_INTEGER?4:f===G.RGB?3:f===G.RG||f===G.RG_INTEGER?2:1
const arrays={[G.UNSIGNED_BYTE]:Uint8Array,[G.BYTE]:Int8Array,[G.UNSIGNED_SHORT]:Uint16Array,[G.SHORT]:Int16Array,[G.HALF_FLOAT]:Uint16Array,[G.UNSIGNED_INT]:Uint32Array,[G.INT]:Int32Array,[G.FLOAT]:Float32Array,[G.UNSIGNED_INT_5_9_9_9_REV]:Uint32Array,[G.UNSIGNED_INT_10F_11F_11F_REV]:Uint32Array,[G.UNSIGNED_INT_24_8]:Uint32Array}
const packed=t=>t===G.UNSIGNED_INT_5_9_9_9_REV||t===G.UNSIGNED_INT_10F_11F_11F_REV||t===G.UNSIGNED_INT_24_8
export const texelBytes=([,format,type])=>packed(type)?4:channels(format)*arrays[type].BYTES_PER_ELEMENT
// The bytes as the array WebGL asks for with this kind of number. (One that does not begin at a whole number is copied.)
export function numbersOf(type,data){
  const Kind=arrays[type],u=ArrayBuffer.isView(data)?new Uint8Array(data.buffer,data.byteOffset,data.byteLength):new Uint8Array(data),n=Kind.BYTES_PER_ELEMENT
  if(u.byteOffset%n===0)return new Kind(u.buffer,u.byteOffset,Math.floor(u.byteLength/n))
  return new Kind(u.slice().buffer,0,Math.floor(u.byteLength/n))
}
// A number as a half float's bits.
const f32=new Float32Array(1),bits=new Uint32Array(f32.buffer)
export function halfOf(v){
  f32[0]=v;const b=bits[0],s=b>>>16&0x8000,e=(b>>>23&255)-112,m=b&0x7fffff
  if(e>=31)return s|0x7c00|((b>>>23&255)===255&&m?0x200:0)
  if(e<=0)return e<-10?s:s|(((m|0x800000)>>>(14-e))+1>>>1)
  return s+((e<<10|m>>>13)+(m>>>12&1))
}

// ---- samplers ----
const wraps=known({repeat:G.REPEAT,'mirror-repeat':G.MIRRORED_REPEAT,'clamp-to-edge':G.CLAMP_TO_EDGE},'way over the edge'),compares=known({never:512,less:513,equal:514,'less-equal':515,greater:516,'not-equal':517,'greater-equal':518,always:519},'comparison')
export {compares}
// [[name, value]…] of a sampler; most: how much slant the card can smooth (0: none).
export function samplerNumbers(d,most=0){
  const near=v=>v!=='linear',min=near(d.minFilter)?near(d.mipmapFilter)?G.NEAREST_MIPMAP_NEAREST:G.NEAREST_MIPMAP_LINEAR:near(d.mipmapFilter)?G.LINEAR_MIPMAP_NEAREST:G.LINEAR_MIPMAP_LINEAR
  const out=[[G.TEXTURE_MAG_FILTER,near(d.magFilter)?G.NEAREST:G.LINEAR],[G.TEXTURE_MIN_FILTER,min],[G.TEXTURE_WRAP_S,wraps(d.addressModeU??'clamp-to-edge')],[G.TEXTURE_WRAP_T,wraps(d.addressModeV??'clamp-to-edge')],[G.TEXTURE_WRAP_R,wraps(d.addressModeW??'clamp-to-edge')]]
  if(d.lodMinClamp)out.push([G.TEXTURE_MIN_LOD,d.lodMinClamp])
  if(d.compare)out.push([G.TEXTURE_COMPARE_MODE,G.COMPARE_REF_TO_TEXTURE],[G.TEXTURE_COMPARE_FUNC,compares(d.compare)])
  if(d.maxAnisotropy>1&&most>1)out.push([G.TEXTURE_MAX_ANISOTROPY,Math.min(most,d.maxAnisotropy)])
  return out
}

// ---- corners ----
const kinds={float32:G.FLOAT,float16:G.HALF_FLOAT,uint32:G.UNSIGNED_INT,sint32:G.INT,uint16:G.UNSIGNED_SHORT,sint16:G.SHORT,unorm16:G.UNSIGNED_SHORT,snorm16:G.SHORT,uint8:G.UNSIGNED_BYTE,sint8:G.BYTE,unorm8:G.UNSIGNED_BYTE,snorm8:G.BYTE}
// {size, type, normalized, whole}: whole: the shader reads it as whole numbers.
export function cornerFormat(format){
  const [,kind,n]=/^(\w+?)(?:x(\d))?$/.exec(format)??[],type=kinds[kind];if(type===undefined)no('attribute',format)
  return {size:+(n??1),type,normalized:kind.includes('norm'),whole:/^[us]int/.test(kind)}
}

// ---- how it is laid on the picture ----
const factors=known({zero:0,one:1,src:768,'one-minus-src':769,'src-alpha':770,'one-minus-src-alpha':771,'dst-alpha':772,'one-minus-dst-alpha':773,dst:774,'one-minus-dst':775,'src-alpha-saturated':776},'blend factor')
const sums=known({add:32774,min:32775,max:32776,subtract:32778,'reverse-subtract':32779},'blend operation')
export function blendNumbers(b){
  if(!b)return null
  const of=({srcFactor:s='one',dstFactor:d='zero',operation:o='add'})=>[sums(o),factors(s),factors(d)],[ce,cs,cd]=of(b.color),[ae,as,ad]=of(b.alpha)
  return [ce,ae,cs,cd,as,ad]
}
const modes=known({'triangle-list':G.TRIANGLES,'triangle-strip':G.TRIANGLE_STRIP,'line-list':G.LINES,'line-strip':G.LINE_STRIP,'point-list':G.POINTS},'shape')
// The state of a pipeline that is not its program's. Rows lie from the top down here, so what goes round one way for WebGPU goes round the other way for WebGL.
export function pipelineNumbers({primitive:p={},depthStencil:z,multisample:m,fragment:f}){
  const compare=z?compares(z.depthCompare??'always'):519,write=!!z?.depthWriteEnabled,targets=f?.targets??[],blends=targets.map(t=>blendNumbers(t.blend))
  for(const b of blends)if(b?.join()!==blends[0]?.join())no('blending of its own for each of several pictures','')
  if(z?.stencilFront||z?.stencilBack)no('stencil','')
  return {mode:modes(p.topology??'triangle-list'),front:p.frontFace==='cw'?G.CCW:G.CW,cull:p.cullMode==='front'?G.FRONT:p.cullMode==='back'?G.BACK:0,
    test:!!z&&(compare!==519||write),compare,write,bias:z?.depthBias??0,slope:z?.depthBiasSlopeScale??0,blend:blends[0]??null,mask:targets[0]?.writeMask??15,through:!!m?.alphaToCoverageEnabled}
}
