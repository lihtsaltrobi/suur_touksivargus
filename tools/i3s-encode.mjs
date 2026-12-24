// The packing side of public/i3s-rules.js decodeTile(), for the tools only: it needs Node's Buffer (B1985: it stood in
// the page's module, where Buffer does not exist).
// B1534: for bridges the high bit selects successive differences modulo 65536.
// Repeated pickets and posts then gzip well without losing a single centimetre.
export function encodeTile(x0,z0,pieces,delta=false){
  const chunks=[],head=Buffer.alloc(4);head.writeUInt32LE(pieces.length+(delta?2**31:0));chunks.push(head)
  for(const {verts,tris} of pieces){
    const xs=verts.map(v=>v[0]),zs=verts.map(v=>v[2]),cx=(Math.min(...xs)+Math.max(...xs))/2,cz=(Math.min(...zs)+Math.max(...zs))/2
    const base=Math.min(...verts.map(v=>v[1])),wide=verts.length>65535
    const h=Buffer.alloc(20);h.writeFloatLE(cx,0);h.writeFloatLE(cz,4);h.writeFloatLE(base,8);h.writeUInt32LE(verts.length,12);h.writeUInt32LE(tris.length,16)
    const p=Buffer.alloc(verts.length*6),c=Buffer.alloc(verts.length*3),ix=Buffer.alloc(tris.length*(wide?4:2))
    const cm=v=>Math.round(v*100)
    verts.forEach((v,i)=>{p.writeInt16LE(cm(v[0]-cx),i*6);p.writeInt16LE(cm(v[1]-base),i*6+2);p.writeInt16LE(cm(v[2]-cz),i*6+4);c[i*3]=v[3];c[i*3+1]=v[4];c[i*3+2]=v[5]})
    tris.forEach((t,i)=>wide?ix.writeUInt32LE(t,i*4):ix.writeUInt16LE(t,i*2))
    if(delta){
      for(let i=p.length-2;i>=6;i-=2)p.writeUInt16LE((p.readUInt16LE(i)-p.readUInt16LE(i-6))&65535,i)
      if(!wide)for(let i=ix.length-2;i>=2;i-=2)ix.writeUInt16LE((ix.readUInt16LE(i)-ix.readUInt16LE(i-2))&65535,i)
    }
    const body=Buffer.concat([p,c,ix]),pad=Buffer.alloc((4-body.length%4)%4)
    chunks.push(h,body,pad)
  }
  return Buffer.concat(chunks)
}
