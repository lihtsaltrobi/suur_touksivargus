// B1534: the city model tiles (tools/pack-i3s.mjs) as bytes, shared by the tool, the browser and the tests.
// A tile: Uint32 piece count, then per piece: Float32 cx, cz (the piece's middle), Float32 base (its lowest
// height in the model), Uint32 vertex count, Uint32 index count; then Int16 x,y,z per vertex in decimetres
// from (cx, base, cz), Uint8 r,g,b per vertex, Uint16 or Uint32 indices (Uint32 when over 65535 vertices),
// each piece's data padded to 4 bytes. The browser stands each piece on the game's ground at (cx, cz).
export function encodeTile(x0,z0,pieces){
  const chunks=[],head=Buffer.alloc(4);head.writeUInt32LE(pieces.length);chunks.push(head)
  for(const {verts,tris} of pieces){
    const xs=verts.map(v=>v[0]),zs=verts.map(v=>v[2]),cx=(Math.min(...xs)+Math.max(...xs))/2,cz=(Math.min(...zs)+Math.max(...zs))/2
    const base=Math.min(...verts.map(v=>v[1])),wide=verts.length>65535
    const h=Buffer.alloc(20);h.writeFloatLE(cx,0);h.writeFloatLE(cz,4);h.writeFloatLE(base,8);h.writeUInt32LE(verts.length,12);h.writeUInt32LE(tris.length,16)
    const p=Buffer.alloc(verts.length*6),c=Buffer.alloc(verts.length*3),ix=Buffer.alloc(tris.length*(wide?4:2))
    const dm=v=>Math.max(-32768,Math.min(32767,Math.round(v*10)))
    verts.forEach((v,i)=>{p.writeInt16LE(dm(v[0]-cx),i*6);p.writeInt16LE(dm(v[1]-base),i*6+2);p.writeInt16LE(dm(v[2]-cz),i*6+4);c[i*3]=v[3];c[i*3+1]=v[4];c[i*3+2]=v[5]})
    tris.forEach((t,i)=>wide?ix.writeUInt32LE(t,i*4):ix.writeUInt16LE(t,i*2))
    const body=Buffer.concat([p,c,ix]),pad=Buffer.alloc((4-body.length%4)%4)
    chunks.push(h,body,pad)
  }
  return Buffer.concat(chunks)
}
// The browser side: an ArrayBuffer to pieces {cx,cz,base,positions Float32Array (metres from cx,0,cz),
// colors Uint8Array, index Uint16Array|Uint32Array}.
export function decodeTile(buffer){
  const d=new DataView(buffer),out=[]
  let o=4
  for(let n=d.getUint32(0,true);n>0;n--){
    const cx=d.getFloat32(o,true),cz=d.getFloat32(o+4,true),base=d.getFloat32(o+8,true),vc=d.getUint32(o+12,true),ic=d.getUint32(o+16,true),wide=vc>65535
    o+=20
    const positions=new Float32Array(vc*3)
    for(let i=0;i<vc*3;i++)positions[i]=d.getInt16(o+i*2,true)/10
    o+=vc*6
    const colors=new Uint8Array(buffer.slice(o,o+vc*3));o+=vc*3
    const index=wide?new Uint32Array(buffer.slice(o,o+ic*4)):new Uint16Array(buffer.slice(o,o+ic*2));o+=ic*(wide?4:2)
    o+=(4-(vc*9+ic*(wide?4:2))%4)%4
    out.push({cx,cz,base,positions,colors,index})
  }
  return out
}
