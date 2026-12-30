// B2297: a thing's numbers laid out for WebGPU's eight vertex buffers; both renderers use it (webgpu-patch.js, own/frame.js).
import * as T from './vendor/three.module.min.js'
import {packVaryings} from './glsl-wgsl.js'

// ---- the vertex buffers ----
// A WebGPU device takes 8 vertex buffers, one per attribute; the roads have more. Theirs with one or two numbers go
// together, four numbers to a buffer (geometry.packed says where); the arrays the game keeps stay as they are. So does
// one whose step is not a multiple of 4 bytes (grove.js treeFade, the colours of phone-hand.js), which WebGPU cannot read at all. B1675: where that is not enough (the
// streaks on the wet road: seven of four numbers for each), those of four numbers per instance share one buffer, side by side.
export const count=g=>{let n=0;for(const _ in g.attributes)n++;return n}
const odd=a=>!a.isInterleavedBufferAttribute&&a.itemSize<4&&a.array.BYTES_PER_ELEMENT*a.itemSize%4!==0
// B1982: straight from array to array: asked of three.js one by one (getComponent) the corners of one tile's roads were half a million calls
// in one picture, and those of the crowds and cars ten thousand in each.
const whole=new Map([[Float32Array,[1]],[Uint32Array,[4294967295]],[Uint16Array,[65535]],[Uint8Array,[255]],[Int32Array,[2147483647,1]],[Int16Array,[32767,1]],[Int8Array,[127,1]]])
function copyInto(to,at,step,a,size){
  const n=a.count,data=a.isInterleavedBufferAttribute?a.data:null,from=data?data.array:a.array,by=data?data.stride:a.itemSize,most=a.normalized?whole.get(from.constructor):null
  if(a.normalized&&!most){for(let i=0;i<n;i++)for(let k=0;k<size;k++)to[at+step*i+k]=a.getComponent(i,k);return}
  let s=data?a.offset:0,t=at
  if(most&&most[0]!==1){const [div,signed]=most;for(let i=0;i<n;i++,s+=by,t+=step)for(let k=0;k<size;k++){const v=from[s+k]/div;to[t+k]=signed&&v<-1?-1:v}}
  else for(let i=0;i<n;i++,s+=by,t+=step)for(let k=0;k<size;k++)to[t+k]=from[s+k]
}
export function fit(g,room){
  for(const n in g.attributes)if(n.startsWith('pack'))delete g.attributes[n]
  g.packed=null;g.packedAt=count(g);g.packedFor=room
  const tight=g.packedAt>room
  // Per corner and per instance apart: a buffer steps by the one or the other.
  const p={};let first=0
  for(const each of [false,true]){
    const small=Object.keys(g.attributes).filter(n=>{const a=g.attributes[n];return (tight||odd(a))&&!!a.isInstancedBufferAttribute===each&&!a.isInterleavedBufferAttribute&&(a.itemSize<3||odd(a))&&!['uv','position','normal'].includes(n)&&!n.startsWith('pack')}).sort((a,b)=>g.attributes[b].itemSize-g.attributes[a].itemSize||(a<b?-1:1))
    if(small.length<2&&!small.some(n=>odd(g.attributes[n])))continue
    const {slots,list}=packVaryings(small.map(n=>[n,['float','vec2','vec3'][g.attributes[n].itemSize-1]])),points=g.attributes[small[0]].count
    const arrays=Array.from({length:slots},()=>new Float32Array(points*4))
    for(const {name,slot,at,size} of list){
      const a=g.attributes[name];copyInto(arrays[slot],at,4,a,size)
      p[name]={slot:first+slot,at,size,fields:'xyzw'.slice(at,at+size),of:a,version:a.version}
    }
    arrays.forEach((a,i)=>g.setAttribute('pack'+(first+i),each?new T.InstancedBufferAttribute(a,4):new T.BufferAttribute(a,4)))
    first+=slots
  }
  // Still too many: those with four numbers per instance side by side in one buffer.
  const wide=Object.keys(g.attributes).filter(n=>{const a=g.attributes[n];return a.isInstancedBufferAttribute&&a.itemSize===4&&a.array instanceof Float32Array&&!n.startsWith('pack')})
  if(g.packedAt-Object.keys(p).length+first>room&&wide.length>1){
    const all=new T.InstancedInterleavedBuffer(new Float32Array(g.attributes[wide[0]].count*4*wide.length),4*wide.length,1)
    wide.forEach((n,i)=>{
      p[n]={slot:first+i,at:0,size:4,fields:'xyzw',of:null,version:-1}
      g.setAttribute('pack'+(first+i),new T.InterleavedBufferAttribute(all,4,4*i))
    })
    first+=wide.length
  }
  if(first){g.packed=p;g.packedAt=count(g);refit(g)}
}
// Whether something had changed.
export function refit(g){
  let any=false
  for(const n in g.packed){
    const p=g.packed[n],a=g.attributes[n];if(!a||a===p.of&&a.version===p.version)continue
    const to=g.attributes['pack'+p.slot],step=to.data?.stride??4,from=(to.offset??0)+p.at;p.of=a;p.version=a.version
    copyInto(to.array,from,step,a,p.size)
    to.needsUpdate=any=true
  }
  return any
}
