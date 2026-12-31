// B2358: the patches of walls, roads and grass (varNoise, slushNoise, grimeNoise, wetValue) are smooth noise with a random number at every
// whole place, and each program worked those out with four sines a call, ten to forty times a pixel: a third of the graphics card's time in
// the old town on the Xbox. Here the numbers lie ready in one picture and a call is one look into it. Their texts stay as they are for the
// WebGL fallback; the numbers differ from the sines' (as those do from card to card), the patches look alike.
import * as T from '../kit/shaded.js'

export const size=1024 // the noise comes round after so many cells; wetValue's own came round after 289
export const most=16 // pictures one stage of a program may read (WebGPU's least limit, WebGL2's too)
const names=['varNoise','slushNoise','grimeNoise','wetValue']
// An even random byte for each cell, the same on every device.
export function numbers(n=size){
  const all=new Uint8Array(n*n)
  for(let i=0,s=0x9e3779b9;i<all.length;i++){s^=s<<13;s^=s>>>17;s^=s<<5;all[i]=s>>>24}
  return all
}
let table=null
export function grains(){
  if(table)return table
  table=new T.DataTexture(numbers(),size,size,T.RedFormat,T.UnsignedByteType)
  table.name='Mustri arvud';table.minFilter=table.magFilter=T.LinearFilter;table.wrapS=table.wrapT=T.RepeatWrapping;table.generateMipmaps=false;table.needsUpdate=true
  return table
}
const heads=new RegExp(`^fn (\\w*?(?:${names.join('|')}))\\((\\w+):vec2<f32>\\)->f32\\{`,'gm')
// The text of a pixel program with its noise read from the picture. The place is brought near 0 first: far from the middle of the world a
// 32-bit number has no digits left for a thousandth of a cell. Unchanged when nothing calls the noise or the program has no picture to spare.
export function fromTable(text){
  const pictures=new Set();for(const [,id] of text.matchAll(/@t\{(\w+)\}/g))pictures.add(id)
  if(pictures.size>=most)return text
  let out='',from=0
  for(const m of text.matchAll(heads)){
    const [head,name,p]=m,end=text.indexOf('\n}',m.index)
    if(end<0||text.split(name+'(').length<3)continue
    out+=text.slice(from,m.index)+head+`let i=floor(${p});let f=${p}-i;return textureSampleLevel(@t{grains},@s{grains},(i-${size}.*floor(i/${size}.)+f*f*(3.-2.*f)+.5)/${size}.,0.).x;`
    from=end
  }
  return out+text.slice(from)
}
