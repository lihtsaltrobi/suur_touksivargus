// B2074: node tools/skyline-homes.mjs [--out public/skyline.bin]
// The luxury homes far off (public/luxury-rules.js): the city draws them itself up to 1500 m, beyond that they are a few plain boxes of
// public/skyline.bin like every other house, in the tile that draws them. Everything else in the file stays byte for byte. Run it again
// after tools/pack-skyline.mjs (with the other tools/skyline-*.mjs) or when a home has moved; a second run changes nothing.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {encode,BOX,SPIRE,CELL,TONE,BLIND,PITCHED,RED_ROOF} from '../public/skyline-rules.js'
import {homes,toWorld,toHome} from '../public/luxury-rules.js'

// Of each: [x0, z0, x1, z1, from, to, tone] in its own frame, heights from its floor; a pitched one's height is its ridge.
const {glass,glassDark,plaster,brick,white,ochre,metal,stone}=TONE,low=-1
export const shapes={
  tormilind:[[-18,-8,-8,6,low,6.6,metal],[-8,-4,6,6,low,7.6,glass],[6,-8,19,6,low,6.6,metal]],
  pilvepiir:[[-16,-6.6,16,6.6,-2,3.2,glass],[-8,-6.6,16,6.6,3.2,6.8,glassDark]],
  katlamaja:[[-9.4,-10.3,9.4,6.3,low,10.2,brick|BLIND],[-19,-10.3,-9.4,6.3,low,6.6,brick|BLIND],[9.4,-.2,19,14.4,low,4.4,brick|BLIND],[12.6,-8.3,16.4,-4.5,low,27.5,brick|BLIND]],
  klindimaja:[[-15.7,-6,15.7,14.3,low,4.5,stone|BLIND],[-15.7,-12.3,15.7,6.3,4.5,8.4,glass],[-15.7,-12.3,15.7,.3,8.4,12,glass]],
  paadimaja:[[-14.2,-8,14.2,12.2,low,3.4,metal],[-14.2,-12,14.2,6.5,3.4,7.2,white],[-18,-12.6,18,7.1,7.2,12.6,glassDark|BLIND]],
  mannimaja:[[-17.4,-11.4,17.4,13.4,low,3.9,ochre],[-17.4,-6,8.4,4.4,3.9,7.7,glass],[-17.4,4.4,-8.3,13.4,3.9,11.2,glassDark]],
  kiviait:[[-7,-12,7,10,low,22,stone|PITCHED|RED_ROOF]]
}
const rec=(h,[x0,z0,x1,z1,y0,y1,tone])=>{const q=toWorld(h,(x0+x1)/2,(z0+z1)/2),w=x1-x0,d=z1-z0,long=w>=d,a=(-h.at.a+(long?0:Math.PI/2)+4*Math.PI)%Math.PI;return {x:q.x,z:q.z,w:long?w:d,d:long?d:w,a,h:y1-y0,ground:h.at.y+y0,tone}}
export const far=id=>shapes[id].map(s=>rec(homes[id],s))
export const tileOfHome=h=>[Math.round(h.at.x/CELL),Math.round(h.at.z/CELL)]
const list=Object.values(homes)
// A record that stands on a home's place: the penthouse's tower under it is not the home's.
export const mine=(x,z,y)=>list.find(h=>{if(Math.abs(x-h.at.x)>26||Math.abs(z-h.at.z)>26)return false;const q=toHome(h,x,z,{});return Math.abs(q.x)<h.half.w&&Math.abs(q.z)<h.half.d&&y>h.at.y-3})
export function patch(bytes){
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),n=v.getUint32(4,true),tiles=[],left=new Map(list.map(h=>[h.id,h]));let o=8,gone=0
  const own=(i,j)=>[...left.values()].filter(h=>{const t=tileOfHome(h);return t[0]===i&&t[1]===j}).flatMap(h=>{left.delete(h.id);return far(h.id)})
  const packed=(i,j,boxes)=>{const e=encode([{i,j,boxes,spires:[]}]);return boxes.map((_,k)=>e.slice(16+k*BOX,16+(k+1)*BOX))}
  for(let k=0;k<n;k++){
    const i=v.getInt16(o,true),j=v.getInt16(o+2,true),nb=v.getUint16(o+4,true),ns=v.getUint16(o+6,true),boxes=[];o+=8
    for(let m=0;m<nb;m++,o+=BOX)if(mine(i*CELL+v.getInt16(o,true)/10,j*CELL+v.getInt16(o+2,true)/10,v.getInt16(o+8,true)/10))gone++;else boxes.push(bytes.slice(o,o+BOX))
    const spires=bytes.slice(o,o+=ns*SPIRE);boxes.push(...packed(i,j,own(i,j)));if(boxes.length||ns)tiles.push({i,j,boxes,spires,ns})
  }
  while(left.size){const [i,j]=tileOfHome(left.values().next().value);tiles.push({i,j,boxes:packed(i,j,own(i,j)),spires:new Uint8Array(0),ns:0})} // where no other house stands
  tiles.sort((a,b)=>a.i-b.i||a.j-b.j)
  const first=bytes.slice(0,8);new DataView(first.buffer).setUint32(4,tiles.length,true);const parts=[first]
  for(const t of tiles){const head=new Uint8Array(8),h=new DataView(head.buffer);h.setInt16(0,t.i,true);h.setInt16(2,t.j,true);h.setUint16(4,t.boxes.length,true);h.setUint16(6,t.ns,true);parts.push(head,...t.boxes,t.spires)}
  parts.push(bytes.slice(o));return {bytes:new Uint8Array(Buffer.concat(parts)),gone}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const file=new URL('../public/skyline.bin',import.meta.url),out=process.argv.includes('--out')?process.argv[process.argv.indexOf('--out')+1]:file
  const raw=new Uint8Array(gunzipSync(readFileSync(file))),r=patch(raw);writeFileSync(out,gzipSync(r.bytes,{level:9}));console.log(`${r.gone} records out, ${raw.length} -> ${r.bytes.length} bytes`)
}
