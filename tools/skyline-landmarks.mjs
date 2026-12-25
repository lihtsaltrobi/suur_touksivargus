// B2004: node tools/skyline-landmarks.mjs [--out public/skyline.bin]
// The famous big buildings of Tallinn far off: takes the boxes the packer made of their mapped blocks out of
// public/skyline.bin and puts their own steps in (landmark-models-rules.js boxesOf, read off the same roofs that are
// drawn near by), all in the tile that draws the building, so one stands exactly when the other does not. Everything
// else in the file stays byte for byte. Run it again after tools/pack-skyline.mjs (and tools/skyline-linnahall.mjs) or
// tools/bake-landmark-shapes.mjs; a second run changes nothing.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {encode,BOX,SPIRE,CELL,DATUM,TONE,BLIND,PITCHED,LONGEST} from '../public/skyline-rules.js'
import {parse,owner,distance} from '../public/landmark-rules.js'
import {within} from '../public/roadway.js'
import {shapeOf,roofs,boxesOf,hangar,hangarRoof} from '../public/landmark-models-rules.js'

const file=new URL('../public/skyline.bin',import.meta.url),out=process.argv.includes('--out')?process.argv[process.argv.indexOf('--out')+1]:file
const read=name=>new URL('../server/'+name,import.meta.url)
// The colour of a box by its height over the base; how fine the steps are.
const far={
  lennusadam:{tone:()=>TONE.concrete|BLIND,step:3.5,most:16},
  estonia:{tone:(h,b)=>h>19&&Math.min(b.w,b.d)<=32?TONE.copper|BLIND|PITCHED:TONE.plaster,step:5,most:14},
  kumu:{tone:h=>h>20?TONE.copper|BLIND:TONE.stone|BLIND,step:6,most:12},
  airport:{tone:h=>h>10?TONE.metal|BLIND:TONE.glass,step:5,cell:9,most:14},
  viru:{tone:h=>h>30?TONE.glass:TONE.stone,step:5,most:14},
  viruhotell:{tone:h=>h>40?TONE.panelDark:TONE.concrete,step:6,most:10},
  solaris:{tone:()=>TONE.stone,step:5,most:12},
  t1:{tone:()=>TONE.metal|BLIND,step:5,cell:9,most:14},
  ulemiste:{tone:h=>h>14?TONE.concrete|BLIND:TONE.ochre|BLIND,step:4,cell:12,most:14},
  rocca:{tone:()=>TONE.white|BLIND,step:4,cell:12,most:16}
}
export function boxes(e,raw){
  const L=far[e.model],shape=raw&&shapeOf(raw),at=raw?.at||hangar.at,base=raw?.base??hangar.base
  let roof,line,angle
  if(shape){
    // Without what was measured of T1's wheel.
    const f=roofs(shape);line=shape.foot[0][0];for(const r of shape.foot)if(r[0].length>line.length)line=r[0]
    roof=(x,z)=>{const y=f(x,z);return y>42&&e.model==='t1'?35:y}
    let long=0;for(let i=1;i<line.length;i++){const dx=line[i][0]-line[i-1][0],dz=line[i][1]-line[i-1][1],l=Math.hypot(dx,dz);if(l>long){long=l;angle=Math.atan2(dz,dx)}}
  }else{
    angle=hangar.angle;const c=Math.cos(angle),s=Math.sin(angle);roof=(x,z)=>hangarRoof(x*c+z*s,-x*s+z*c)
    line=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[u*hangar.W/2*c-v*hangar.L/2*s,u*hangar.W/2*s+v*hangar.L/2*c])
  }
  const c=Math.cos(angle),s=Math.sin(angle),U=line.map(([x,z])=>x*c+z*s),V=line.map(([x,z])=>-x*s+z*c)
  return boxesOf(roof,{u0:Math.min(...U),u1:Math.max(...U),v0:Math.min(...V),v1:Math.max(...V)},angle,L).flatMap(b=>{
    const n=Math.ceil(b.w/LONGEST),m=Math.ceil(b.d/LONGEST),out=[]
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){const u=((i+.5)/n-.5)*b.w,v=((j+.5)/m-.5)*b.d;let a=angle;while(a<0)a+=Math.PI;while(a>=Math.PI)a-=Math.PI
      out.push({x:at[0]+b.x+u*c-v*s,z:at[1]+b.z+u*s+v*c,w:b.w/n,d:b.d/m,a,h:b.hi-b.lo,ground:base-DATUM+b.lo,tone:L.tone(b.hi,b)})}
    return out
  })
}
export function patch(bytes){
  const list=parse(JSON.parse(readFileSync(read('landmarks.json')))).filter(e=>far[e.model]),shapes=JSON.parse(gunzipSync(readFileSync(read('landmark-shapes.json.gz'))))
  const own=new Map();for(const e of list){const k=owner(e.middle).join();own.set(k,[...own.get(k)||[],...boxes(e,shapes[e.id])])}
  const inside=(x,z)=>list.some(e=>x>e.box.minX-2&&x<e.box.maxX+2&&z>e.box.minZ-2&&z<e.box.maxZ+2&&(within(e.outline,x,z)||distance(e.outline,x,z)<2))
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),n=v.getUint32(4,true),parts=[bytes.slice(0,8)];let o=8,gone=0,put=0
  for(let k=0;k<n;k++){
    const i=v.getInt16(o,true),j=v.getInt16(o+2,true),nb=v.getUint16(o+4,true),ns=v.getUint16(o+6,true),head=bytes.slice(o,o+8);o+=8
    const keep=[]
    for(let m=0;m<nb;m++,o+=BOX){const x=i*CELL+v.getInt16(o,true)/10,z=j*CELL+v.getInt16(o+2,true)/10;if(inside(x,z))gone++;else keep.push(bytes.slice(o,o+BOX))}
    const mine=own.get(i*CELL+','+j*CELL)
    if(mine){const e=encode([{i,j,boxes:mine,spires:[]}]);for(let m=0;m<mine.length;m++)keep.push(e.slice(16+m*BOX,16+(m+1)*BOX));put+=mine.length;own.delete(i*CELL+','+j*CELL)}
    new DataView(head.buffer).setUint16(4,keep.length,true)
    parts.push(head,...keep,bytes.slice(o,o+ns*SPIRE));o+=ns*SPIRE
  }
  // A tile that had nothing to show yet (the airfield's).
  let more=0
  for(const [key,mine] of own){const [i,j]=key.split(',').map(v=>v/CELL),e=encode([{i,j,boxes:mine,spires:[]}]);parts.push(e.slice(8,16+mine.length*BOX));put+=mine.length;more++}
  new DataView(parts[0].buffer).setUint32(4,n+more,true)
  parts.push(bytes.slice(o))
  return {bytes:new Uint8Array(Buffer.concat(parts)),gone,put}
}
if(process.argv[1]?.endsWith('skyline-landmarks.mjs')){
  const raw=new Uint8Array(gunzipSync(readFileSync(file))),r=patch(raw)
  writeFileSync(out,gzipSync(r.bytes,{level:9}))
  console.log(`${r.gone} boxes out, ${r.put} in, ${raw.length} -> ${r.bytes.length} bytes`)
}
