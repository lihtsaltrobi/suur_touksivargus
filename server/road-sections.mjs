// B2448: what each road of Estonia really is, worked out once for whole roads (tools/pack-road-sections.mjs, docs/road-section.md) and laid on a
// tile's ways here: the same road is as wide in every tile and in every piece, and changes only where the real one does. way.sec: its
// kind (public/road-section-rules.js), none in a town; way.sides: how much of its length has a ditch on the left and on the right, 0 to 3.
import {existsSync,readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {classes} from '../public/road-surface.js'

// Which archived ways a tile's numbers are for: where the archives have been packed anew and differ, they are not used.
export function sumOf(ways){
  let h=ways.length*31>>>0;for(const w of ways)for(const v of [w.line.length,w.width*2,w.line[0][0]*10,w.line.at(-1)[1]*10])h=Math.imul(h^Math.round(v)&0xffffff,16777619)>>>0
  return h&0xffff
}
// tiles: [i, j, sum, a list as long as its ways of [kind, width, surface, left, right] or null]. As bytes: how many different ones, each in
// five; then for each tile i, j, sum, how many, and the number of each, 0 for none.
export function pack(tiles){
  const kinds=new Map(),of=c=>{if(!c)return 0;const k=c.join();let v=kinds.get(k);if(!v)kinds.set(k,v=kinds.size+1);return v},rows=[]
  for(const [i,j,sum,list] of tiles){
    if(!list.some(Boolean))continue
    const b=Buffer.alloc(8+2*list.length);b.writeInt16LE(i,0);b.writeInt16LE(j,2);b.writeUInt16LE(sum,4);b.writeUInt16LE(list.length,6)
    list.forEach((c,k)=>b.writeUInt16LE(of(c),8+2*k));rows.push(b)
  }
  if(kinds.size>65535)throw Error('too many kinds of road')
  const head=Buffer.alloc(2+5*kinds.size);head.writeUInt16LE(kinds.size);let o=2
  for(const k of kinds.keys()){const [sec,width,made,l,r]=k.split(',').map(Number);for(const v of [sec,width*2,made,l,r])head[o++]=v}
  return Buffer.concat([head,...rows])
}
export function load(bytes){
  const n=bytes.readUInt16LE(0),at=new Map(),key=(i,j)=>(i+30000)*65536+j+30000
  for(let o=2+5*n;o<bytes.length;o+=8+2*bytes.readUInt16LE(o+6))at.set(key(bytes.readInt16LE(o),bytes.readInt16LE(o+2)),o)
  // Each way's own numbers, or null for a tile without them. raw: its archived ways, before anything was changed on them.
  return (i,j,raw)=>{
    const o=at.get(key(i,j));if(o===undefined||bytes.readUInt16LE(o+6)!==raw.length||bytes.readUInt16LE(o+4)!==sumOf(raw))return null
    return raw.map((w,k)=>{const c=bytes.readUInt16LE(o+8+2*k);if(!c)return null;const q=2+5*(c-1);return {sec:bytes[q],width:bytes[q+1]/2,surface:classes[bytes[q+2]],left:bytes[q+3],right:bytes[q+4]}})
  }
}
const file=new URL('./road-sections.bin.gz',import.meta.url)
export const sections=existsSync(file)&&!process.env.NO_ROAD_SECTIONS?load(gunzipSync(readFileSync(file))):()=>null
// Lays them on a tile's ways. A wide highway with a lane each way has wide shoulders, not two lanes (traffic.js lanesOf()).
export function apply(ways,list){
  list?.forEach((s,k)=>{
    const w=ways[k];if(!s)return
    w.width=s.width
    if(s.surface==='asphalt')delete w.surface;else w.surface=s.surface // none is asphalt
    if(s.sec){w.sec=s.sec;if(s.left||s.right)w.sides=[s.left,s.right];if(!w.oneway&&!w.lanes&&s.width>=12)w.lanes=2}
  })
  return ways
}
