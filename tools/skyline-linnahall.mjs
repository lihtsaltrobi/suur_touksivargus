// B2001: node tools/skyline-linnahall.mjs [--out public/skyline.bin]
// Linnahall far off: takes the boxes the packer made of its LoD2 blocks (houses with rows of windows, in plaster and
// brick colours) out of public/skyline.bin and puts plain stone ones of the building's own steps (linnahall-rules.js
// far) in, all in the tile that draws the building near by, so one stands exactly when the other does not. Everything
// else in the file stays byte for byte. Run it again after tools/pack-skyline.mjs; a second run changes nothing.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {encode,BOX,SPIRE,CELL,DATUM,TONE,BLIND,LONGEST} from '../public/skyline-rules.js'
import {far,local,world,angle,outline} from '../public/linnahall-rules.js'
import {boxOf,owner} from '../public/landmark-rules.js'

const file=new URL('../public/skyline.bin',import.meta.url),out=process.argv.includes('--out')?process.argv[process.argv.indexOf('--out')+1]:file
export function boxes(){
  const list=[]
  for(const [w0,w1,v0,v1,lo,hi] of far){
    const n=Math.ceil((w1-w0)/LONGEST),m=Math.ceil((v1-v0)/LONGEST),w=(w1-w0)/n,d=(v1-v0)/m
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){const [x,z]=world(w0+(i+.5)*w,v0+(j+.5)*d);list.push({x,z,w,d,a:Math.PI-angle,h:hi-lo,ground:lo-DATUM,tone:TONE.concrete|BLIND})}
  }
  return list
}
const inside=(x,z)=>{const [w,v]=local(x,z);return Math.abs(w)<=80&&v>=0&&v<=409&&(v>=160&&v<=287||Math.abs(w)<=32)}
export function patch(bytes){
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),n=v.getUint32(4,true),line=outline(),[ox,oz]=owner((b=>[(b.minX+b.maxX)/2,(b.minZ+b.maxZ)/2])(boxOf(line)))
  const parts=[bytes.slice(0,8)];let o=8,gone=0,put=0
  for(let k=0;k<n;k++){
    const i=v.getInt16(o,true),j=v.getInt16(o+2,true),nb=v.getUint16(o+4,true),ns=v.getUint16(o+6,true),head=bytes.slice(o,o+8);o+=8
    const keep=[]
    for(let m=0;m<nb;m++,o+=BOX){const x=i*CELL+v.getInt16(o,true)/10,z=j*CELL+v.getInt16(o+2,true)/10;if(inside(x,z))gone++;else keep.push(bytes.slice(o,o+BOX))}
    if(i*CELL===ox&&j*CELL===oz){
      const own=encode([{i,j,boxes:boxes(),spires:[]}]);put=boxes().length
      for(let m=0;m<put;m++)keep.push(own.slice(16+m*BOX,16+(m+1)*BOX))
    }
    new DataView(head.buffer).setUint16(4,keep.length,true)
    parts.push(head,...keep,bytes.slice(o,o+ns*SPIRE));o+=ns*SPIRE
  }
  parts.push(bytes.slice(o))
  if(!put)throw Error('the skyline has no tile '+ox+','+oz)
  return {bytes:new Uint8Array(Buffer.concat(parts)),gone,put}
}
if(process.argv[1]?.endsWith('skyline-linnahall.mjs')){
  const raw=new Uint8Array(gunzipSync(readFileSync(file))),r=patch(raw)
  writeFileSync(out,gzipSync(r.bytes,{level:9}))
  console.log(`${r.gone} boxes out, ${r.put} in, ${raw.length} -> ${r.bytes.length} bytes`)
}
