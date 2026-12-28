// B2050: how wide a text of the game's letters is, without a browser: the advance widths of public/vendor/dmsans.ttf.
// The file holds the regular weight; bold ones are up to 1.13 times wider, which is counted in (heavy).
import {readFileSync} from 'node:fs'
const b=readFileSync(new URL('../public/vendor/dmsans.ttf',import.meta.url)),table={}
for(let i=0;i<b.readUInt16BE(4);i++){const o=12+i*16;table[b.toString('latin1',o,o+4)]=b.readUInt32BE(o+8)}
const unit=b.readUInt16BE(table.head+18),many=b.readUInt16BE(table.hhea+34),glyphs=new Map()
for(let i=0,n=b.readUInt16BE(table.cmap+2);i<n;i++){
  const t=table.cmap+b.readUInt32BE(table.cmap+4+i*8+4);if(b.readUInt16BE(t)!==4||glyphs.size)continue
  const segs=b.readUInt16BE(t+6)/2
  for(let s=0;s<segs;s++){
    const end=b.readUInt16BE(t+14+s*2),start=b.readUInt16BE(t+16+segs*2+s*2),delta=b.readUInt16BE(t+16+segs*4+s*2),at=t+16+segs*6+s*2,off=b.readUInt16BE(at)
    for(let c=start;c<=end&&c<0xffff;c++){const g=off?b.readUInt16BE(at+off+(c-start)*2):c;glyphs.set(c,g||!off?(g+delta)&0xffff:0)}
  }
}
const advance=c=>b.readUInt16BE(table.hmtx+4*Math.min(many-1,glyphs.get(c)||0))/unit
export const heavy=1.13
export const textWidth=(text,size,k=heavy)=>[...text].reduce((w,c)=>w+advance(c.codePointAt(0)),0)*size*k
