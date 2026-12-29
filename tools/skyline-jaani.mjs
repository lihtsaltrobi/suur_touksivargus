// B2201: node tools/skyline-jaani.mjs [--out public/skyline.bin]
// Jaani kirik far off: takes the blocks and the spire the packer made of its mapped outline out of public/skyline.bin and puts its own steps
// in, from the numbers it is drawn by near by (public/jaani-kirik-rules.js): yellow walls, green roofs that look out of them, the slender tower and its
// dark spire. All in the tile that draws the church, so one stands exactly when the other does not. Everything else in the file stays byte for byte. Run it
// again after tools/pack-skyline.mjs (with tools/skyline-linnahall.mjs and tools/skyline-landmarks.mjs); a second run changes nothing.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {encode,BOX,SPIRE,CELL,TONE,BLIND,PITCHED} from '../public/skyline-rules.js'
import * as R from '../public/jaani-kirik-rules.js'

const LOW=17,I=R.tile.x/CELL,J=R.tile.z/CELL,angle=Math.atan2(R.turn(1,0)[1],R.turn(1,0)[0])
const mine=(x,z)=>{const [u,w]=R.own(x,z);return u>-4&&u<63&&Math.abs(w)<26}
export function far(){
  const A=R.aisle,N=R.nave,T=R.tower,X=R.annex,boxes=[]
  // From u0 to u1, half as wide as `half`, up to `top`; a roof stands in its walls and is seen from the eaves on.
  const box=(u0,u1,half,top,tone,in_=0)=>{const [x,z]=R.at((u0+u1)/2,0),w=u1-u0-in_,d=(half-in_/2)*2,long=w>=d;boxes.push({x,z,w:long?w:d,d:long?d:w,a:long?angle:angle+Math.PI/2,h:top-LOW,ground:LOW-R.datum,tone})}
  const wall=TONE.ochre|BLIND,roof=TONE.copper|BLIND|PITCHED
  box(A.u0,A.u1,A.half,A.eaves,wall);box(A.u0,A.u1,A.half,36.1,roof,.5)
  box(N.u0,N.u1,N.half,N.eaves-.2,wall);box(N.u0,N.u1,N.half,N.ridge+.2,roof,.5)
  box(X.u-X.half,X.u+X.half,X.out,X.eaves,wall);box(X.u-X.half,X.u+X.half,X.out,X.ridge,roof,.5)
  box(R.porch.u0,R.porch.u1,R.porch.half,R.porch.top-.8,wall);box(52,57.6,4.9,R.chancel.eaves+1,wall)
  box(T.u-T.half,T.u+T.half,T.half,T.capped-.4,wall)
  const [x,z]=R.at(T.u,0);return {boxes,spires:[{x,z,ground:LOW-R.datum,base:T.top-LOW,top:R.lantern.cross-.6-LOW,r:2.05,tone:TONE.metal}]}
}
export function patch(bytes){
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),n=v.getUint32(4,true),parts=[bytes.slice(0,8)];let o=8,gone=0
  for(let k=0;k<n;k++){
    const i=v.getInt16(o,true),j=v.getInt16(o+2,true),nb=v.getUint16(o+4,true),ns=v.getUint16(o+6,true),head=bytes.slice(o,o+8);o+=8
    const kept=(count,size)=>{const list=[];for(let m=0;m<count;m++,o+=size)if(mine(i*CELL+v.getInt16(o,true)/10,j*CELL+v.getInt16(o+2,true)/10))gone++;else list.push(bytes.slice(o,o+size));return list}
    const boxes=kept(nb,BOX),spires=kept(ns,SPIRE)
    if(i===I&&j===J){const f=far(),e=encode([{i,j,...f}]);let q=16;for(const _ of f.boxes)boxes.push(e.slice(q,q+=BOX));for(const _ of f.spires)spires.push(e.slice(q,q+=SPIRE))}
    const h=new DataView(head.buffer);h.setUint16(4,boxes.length,true);h.setUint16(6,spires.length,true);parts.push(head,...boxes,...spires)
  }
  parts.push(bytes.slice(o));return {bytes:new Uint8Array(Buffer.concat(parts)),gone}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const file=new URL('../public/skyline.bin',import.meta.url),out=process.argv.includes('--out')?process.argv[process.argv.indexOf('--out')+1]:file
  const raw=new Uint8Array(gunzipSync(readFileSync(file))),r=patch(raw);writeFileSync(out,gzipSync(r.bytes,{level:9}));console.log(`${r.gone} records out, ${raw.length} -> ${r.bytes.length} bytes`)
}
