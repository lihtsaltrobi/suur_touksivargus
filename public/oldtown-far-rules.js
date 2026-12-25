// B1963: the old town far off. The skyline (skyline.js) stood for its houses with boxes and a guessed roof on each, turned and coloured by
// chance, so where the street fog ends the town changed into another one. Now the same houses stand there with their own big slopes,
// walls and colours (tools/tidy-oldtown.mjs makes them from server/oldtown.json.gz), some 20 triangles each, in one mesh. Pure: the packed file
// (public/oldtown-far.bin, gzip) and the order they are drawn in.
//   'OTF1', u32 houses, then per house: i32 x, i32 z (dm), i16 ground (dm, the game's height), u8 kind, 3 × u8 wall, 3 × u8 roof colour,
//   u16 wall triangles, u16 roof triangles, u16 flat roof triangles (the last of them), and the corners: i16 x, y, z (dm from its middle and floor)
import {slopeOf} from './oldtown-rules.js'
export const NARROW=16 // a wall tower this high stays the skyline's pointed box
// Its middle, and how far off it is still drawn.
export const FAR_TOWN={x:570,z:10,reach:14000,half:800}
const HEAD=23,MAGIC=0x4f544631
export function packFar(houses){
  let size=8,triangles=0
  for(const h of houses){const n=h.walls.length+h.roofs.length;triangles+=n;size+=HEAD+n*18}
  const v=new DataView(new ArrayBuffer(size));v.setUint32(0,MAGIC);v.setUint32(4,houses.length,true)
  let o=8;const rgb=c=>{v.setUint8(o++,c>>16);v.setUint8(o++,c>>8&255);v.setUint8(o++,c&255)}
  for(const h of houses){
    const roofs=[...h.roofs].sort((a,b)=>a[1]-b[1])
    v.setInt32(o,Math.round(h.x*10),true);v.setInt32(o+4,Math.round(h.z*10),true);v.setInt16(o+8,Math.round(h.y*10),true);v.setUint8(o+10,h.kind);o+=11;rgb(h.wall);rgb(h.roof)
    v.setUint16(o,h.walls.length,true);v.setUint16(o+2,roofs.length,true);v.setUint16(o+4,roofs.filter(r=>r[1]).length,true);o+=6
    for(const t of [...h.walls,...roofs.map(r=>r[0])])for(const p of t)for(const c of p){v.setInt16(o,Math.round(c*10),true);o+=2}
  }
  return {bytes:new Uint8Array(v.buffer),triangles}
}
// Into the attributes of one mesh, three corners a triangle: position; normal and tint (bytes, four each: that is what the GPU reads); middle: the house's middle and floor (it takes over from its
// real house as a whole); wall: metres along the wall and up from the floor (on the edge of Toompea from the top of the rock wall, below
// it negative: stone, no windows; the castle's in steps as wide as the others', B1998), what it is (1 a house's wall with windows, 0 a wall without,
// -1 a tiled or metal roof, -2 a flat one). houses: {x, z, first, count} in corners.
export function unpackFar(bytes){
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  if(bytes.byteLength<8||v.getUint32(0)!==MAGIC)throw Error('not the far old town')
  const count=v.getUint32(4,true),houses=[];let o=8,n=0
  for(let k=0;k<count;k++){const t=v.getUint16(o+17,true)+v.getUint16(o+19,true);n+=t*3;o+=HEAD+t*18}
  const position=new Float32Array(n*3),normal=new Int8Array(n*4),tint=new Uint8Array(n*4),middle=new Float32Array(n*3),wall=new Float32Array(n*3)
  const paler=[1,.62].map(k=>Uint8Array.from({length:256},(_,c)=>Math.round(255*k*(c<11?c/3294.6:((c/255+.055)/1.055)**2.4)))) // linear; a tiled roof is darker than its tiles: the shade between them
  o=8;let i=0
  for(let k=0;k<count;k++){
    const x=v.getInt32(o,true)/10,z=v.getInt32(o+4,true)/10,y=v.getInt16(o+8,true)/10,kind=v.getUint8(o+10),paint=[11,14].map(a=>[0,1,2].map(c=>v.getUint8(o+a+c)))
    const walls=v.getUint16(o+17,true),roofs=v.getUint16(o+19,true),flat=v.getUint16(o+21,true);o+=HEAD
    houses.push({x,z,first:i,count:(walls+roofs)*3})
    const slope=slopeOf({x,z}),wide=slope?.tone?2.9/4.4:1,tall=slope?.tone?3.3/4.4:1
    if(slope?.tone)paint[0]=[slope.tone>>16,slope.tone>>8&255,slope.tone&255]
    for(let t=0;t<walls+roofs;t++){
      const at=i*3,roof=t>=walls,level=t>=walls+roofs-flat
      for(let c=0;c<3;c++,i++,o+=6){
        const p=[v.getInt16(o,true)/10,v.getInt16(o+2,true)/10,v.getInt16(o+4,true)/10]
        position[i*3]=x+p[0];position[i*3+1]=y+p[1];position[i*3+2]=z+p[2]
        middle[i*3]=x;middle[i*3+1]=y;middle[i*3+2]=z
        const q=level?[119,117,122]:paint[roof?1:0],light=paler[roof&&!level?1:0];tint[i*4]=light[q[0]];tint[i*4+1]=light[q[1]];tint[i*4+2]=light[q[2]];tint[i*4+3]=255
        wall[i*3+1]=(p[1]-(slope?.foot??0))*tall;wall[i*3+2]=roof?level?-2:-1:kind?0:1
      }
      const e=[0,1,2].map(c=>position[at+3+c]-position[at+c]),f=[0,1,2].map(c=>position[at+6+c]-position[at+c]),m=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=Math.hypot(...m)||1
      for(let c=0;c<3;c++)for(let q=0;q<3;q++)normal[(i-3+c)*4+q]=Math.round(m[q]/l*127)
      if(!roof){ // along the wall from one place for the whole house, so windows go on across its triangles
        const u=position[at+6]-position[at],w=position[at+8]-position[at+2],u2=position[at+3]-position[at],w2=position[at+5]-position[at+2]
        let [a,b]=u*u+w*w>u2*u2+w2*w2?[u,w]:[u2,w2];const l=Math.hypot(a,b)||1;a/=l;b/=l;if(a<0||a===0&&b<0){a=-a;b=-b}
        for(let c=0;c<3;c++)wall[at+c*3]=(position[at+c*3]-x)*a+(position[at+c*3+2]-z)*b
        if(wide!==1)for(let c=0;c<3;c++)wall[at+c*3]*=wide
      }
    }
  }
  return {position,normal,tint,middle,wall,houses,count:n}
}
// The corners in the order they are drawn from x, z into out: the farthest house first (skyline.js squeezes the depth, so two houses one
// behind the other may be a step of the depth buffer apart). Numbers are sorted, not houses.
let keys=new Float64Array(0),plain=new Uint32Array(0) // 0, 1, 2 …: a house's corners are a piece of it
export function farOrder(houses,x,z,out){
  if(keys.length!==houses.length)keys=new Float64Array(houses.length)
  if(plain.length<out.length)plain=Uint32Array.from({length:out.length},(_,i)=>i)
  houses.forEach((h,i)=>keys[i]=Math.round(Math.hypot(h.x-x,h.z-z)*16)*65536+i)
  keys.sort()
  let n=0
  for(let k=keys.length-1;k>=0;k--){const {first,count}=houses[keys[k]%65536];out.set(plain.subarray(first,first+count),n);n+=count}
  return n
}
