// B1534: the city model tiles (tools/pack-i3s.mjs) as bytes, shared by the tool, the browser and the tests.
// A tile: Uint32 piece count, then per piece: Float32 cx, cz (the piece's middle), Float32 base (its lowest
// height in the model), Uint32 vertex count, Uint32 index count; then Int16 x,y,z per vertex in centimetres
// from (cx, base, cz), Uint8 r,g,b per vertex, Uint16 or Uint32 indices (Uint32 when over 65535 vertices),
// each piece's data padded to 4 bytes. Bridge coordinates are local to the deck (along, up, across).
import {project} from './projection.js'
import {matches} from './bridge-fits.js'

// B1534: uncompressed 4326 positions are offsets in degrees and metres. The OBB quaternion
// describes the bounds only. Rotate the projected metres into the bridge's own axes.
export function bridgeFrame(origin,angle){
  const [x,z]=project(origin),c=Math.cos(angle*Math.PI/180),s=Math.sin(angle*Math.PI/180)
  return ([lon,lat,h],dx,dy,dz)=>{
    const [u,v]=project([lon+dx,lat+dy])
    return [(u-x)*c+(v-z)*s,h+dz,(v-z)*c-(u-x)*s]
  }
}

// B1534: one piece per way in pack order [x0,z0,x1,z1,width]. Match both ends
// so a changed road gets the regular bridge. Each Pirita way has its own slope.
export const spans={
  ...matches,
  '18,-10':[[5464,-3066.4,5540.2,-3143.1,7],[5454.8,-3075.2,5530.4,-3153,7],
    [5468,-3061.9,5544.2,-3138.7,2],[5450.8,-3079.6,5526.4,-3156.3,2.9]],
  '23,-8':[[6810.5,-2548.5,6854.4,-2532.3,8]],
  '23,-9':[[6832.7,-2586.6,6865.2,-2574.8,2.9]],
  '22,-1':[[6599.9,-328.7,6627.4,-264.4,7]],
  '13,2':[[3949.1,547.4,4018.6,570,2]]
}
// B1534: the Lükati ski trail still passes through the terrain on the west bank.
export const wanted=(key,quality,preview=false)=>quality<2&&Object.hasOwn(spans,key)&&(key!=='23,-9'||preview)
export function matchSpan(ways,[x,z,u,v,width]){
  const near=([a,b],x,z)=>Math.hypot(a-x,b-z)<.6
  return ways.find(w=>{
    if(!w.bridge||w.width!==width)return false
    const a=w.line[0],b=w.line.at(-1)
    return near(a,x,z)&&near(b,u,v)||near(b,x,z)&&near(a,u,v)
  })
}

// B1534: sample the same deck as the road strips, once per metre. This also follows
// water lift and the LiDAR profile of a measured deck. A missing deck keeps the fallback.
export function fitSpan([x,z,u,v],height){
  const length=Math.hypot(u-x,v-z),dx=(u-x)/length,dz=(v-z)/length,n=Math.ceil(length)
  const h=Array.from({length:n+1},(_,i)=>height(x+(u-x)*i/n,z+(v-z)*i/n))
  if(!h.every(Number.isFinite))return null
  return (along,up,across,out=[],offset=0)=>{
    const d=along+length/2,k=Math.max(0,Math.min(n,d*n/length)),i=Math.min(n-1,Math.floor(k))
    out[offset]=x+dx*d-dz*across
    out[offset+1]=h[i]+(h[i+1]-h[i])*(k-i)+up
    out[offset+2]=z+dz*d+dx*across
    return out
  }
}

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
// B1534: reject a truncated or mismatched pack before allocating the position buffers.
export function decodeTile(buffer){
  const d=new DataView(buffer),out=[],delta=d.getInt32(0,true)<0
  let o=4
  for(let n=d.getUint32(0,true)&0x7fffffff;n>0;n--){
    const cx=d.getFloat32(o,true),cz=d.getFloat32(o+4,true),base=d.getFloat32(o+8,true),vc=d.getUint32(o+12,true),ic=d.getUint32(o+16,true),wide=vc>65535
    o+=20
    if(!Number.isFinite(cx+cz+base)||!vc||!ic||ic%3||o+vc*9+ic*(wide?4:2)>buffer.byteLength)throw Error('invalid city model piece')
    const positions=new Float32Array(vc*3)
    const cm=new Int16Array(3)
    for(let i=0;i<vc*3;i++){
      cm[i%3]=(delta?cm[i%3]:0)+d.getInt16(o+i*2,true)
      positions[i]=cm[i%3]/100
    }
    o+=vc*6
    const colors=new Uint8Array(buffer,o,vc*3);o+=vc*3
    const index=wide?new Uint32Array(buffer.slice(o,o+ic*4)):new Uint16Array(buffer.slice(o,o+ic*2));o+=ic*(wide?4:2)
    if(delta&&!wide)for(let i=1;i<ic;i++)index[i]+=index[i-1]
    if(index.some(i=>i>=vc))throw Error('invalid city model index')
    o+=(4-(vc*9+ic*(wide?4:2))%4)%4
    out.push({cx,cz,base,positions,colors,index})
  }
  if(o!==buffer.byteLength)throw Error('invalid city model length')
  return out
}
