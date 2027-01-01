// B2422: node --max-old-space-size=2500 tools/pack-far.mjs --from DIR [--only a0,b0,a1,b1] [--out server/far.bin]
// Makes the packed country of the far level (docs/far-country.md, public/far-rules.js): server/far.bin. DIR holds what is downloaded by hand from the
// Land and Spatial Development Board (Maa- ja Ruumiamet, geoportaal.maaruum.ee; open data, no account): dtm25.tif (DTM_25m_eesti.tif) and etak/ with the
// .shp and .dbf of the layers below (ETAK_EESTI_SHP.zip). The carriageways and houses are those of the game's own archives (server/geo.mjs).
// far.bin: 'FAR1', a0, b0, wide, tall (int32), then for each block its size (uint32, 0: none), then the blocks.
import {closeSync,openSync,readSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {inflateSync} from 'node:zlib'
import {constants as system,setPriority} from 'node:os'
import {E,N} from '../public/projection.js'
import {FOREST,SCRUB,MEADOW,OPEN,FIELD,YARD,WETLAND,PARK} from '../public/landcover-rules.js'
import {classes} from '../public/road-surface.js'
import {CELL,CELLS,GRAIN,LIFT,POINTS,ROOF,SIZE,STEP,TILES,TREES,TURN,WATER,blockOf,pack,westOf} from '../public/far-rules.js'
import {archiveBlocks,archiveWays} from '../server/geo.mjs'
import {thin} from './middle-reduce.mjs'
import {architecture} from '../public/facade-walls.js'

const arg=(name,fallback)=>{const k=process.argv.indexOf('--'+name);return k>0?process.argv[k+1]:fallback},from=arg('from')
if(!from){console.log('--from: where the downloads are');process.exit(2)}
setPriority(system.priority.PRIORITY_BELOW_NORMAL)
const since=Date.now(),say=(...a)=>console.log(Math.round((Date.now()-since)/1000)+' s',...a)

// ---- The heights: the 50 m picture that the 25 m file has in it ----
function tif(path,which){
  const f=openSync(path,'r'),rd=(at,n)=>{const b=Buffer.alloc(n);readSync(f,b,0,n,at);return b}
  let at=rd(0,8).readUInt32LE(4),d
  for(let k=0;k<=which;k++){
    const n=rd(at,2).readUInt16LE(),b=rd(at+2,n*12+4);d={}
    for(let q=0;q<n;q++){
      const tag=b.readUInt16LE(q*12),type=b.readUInt16LE(q*12+2),count=b.readUInt32LE(q*12+4),size=type===3?2:type===4?4:0;if(!size)continue
      const v=count*size<=4?b.subarray(q*12+8,q*12+12):rd(b.readUInt32LE(q*12+8),count*size)
      d[tag]=Array.from({length:count},(_,i)=>size===2?v.readUInt16LE(i*2):v.readUInt32LE(i*4))
    }
    at=b.readUInt32LE(n*12)
  }
  const [W]=d[256],[H]=d[257],[S]=d[322],out=new Int16Array(W*H),line=Math.ceil(W/S)
  d[324].forEach((o,k)=>{
    const raw=inflateSync(rd(o,d[325][k])),v=new Float32Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length)),x=k%line*S,y=Math.floor(k/line)*S
    for(let j=0;j<S&&y+j<H;j++)for(let i=0;i<S&&x+i<W;i++){const q=v[j*S+i];out[(y+j)*W+x+i]=q<-100?-32768:Math.round(q*20)}
  })
  closeSync(f)
  return {W,H,out}
}
const WEST=365000,NORTH=6635000
const {W:HW,H:HH,out:raised}=tif(join(from,'dtm25.tif'),1);say('heights',HW,HH)
const a0=blockOf(WEST-E),a1=blockOf(WEST+HW*50-1-E),b0=blockOf(N-NORTH),b1=blockOf(N-NORTH+HH*50-1),wide=a1-a0+1,tall=b1-b0+1
// Between the four points round it; where some are not known (the sea, abroad) of those that are.
function height(x,z){
  const u=(x+E-WEST)/50-.5,v=(NORTH-N+z)/50-.5,i=Math.floor(u),j=Math.floor(v);let sum=0,of=0
  for(let q=0;q<2;q++)for(let p=0;p<2;p++){const a=i+p,b=j+q;if(a<0||b<0||a>=HW||b>=HH)continue;const h=raised[b*HW+a];if(h===-32768)continue;const w=Math.abs(1-p-(u-i))*Math.abs(1-q-(v-j))+1e-6;sum+=h*w;of+=w}
  return of?sum/of/20:NaN
}

// ---- The cover ----
const CW=wide*CELLS,CH=tall*CELLS,X0=westOf(a0),Z0=westOf(b0),cover=new Uint8Array(CW*CH)
function* shapes(name){ // {tyyp, parts: [first point of each], xy: Float64Array}
  const d=openSync(join(from,'etak',name+'.dbf'),'r'),head=Buffer.alloc(32);readSync(d,head,0,32,0)
  const many=head.readUInt32LE(4),first=head.readUInt16LE(8),row=head.readUInt16LE(10),names=Buffer.alloc(first);readSync(d,names,0,first,0)
  let at=1,size=0;for(let k=32;names[k]!==13;k+=32){if(names.toString('latin1',k,k+11).replace(/\0.*/s,'')==='tyyp'){size=names[k+16];break}at+=names[k+16]}
  const kinds=new Uint8Array(many),rows=Buffer.alloc(row*4096)
  for(let k=0;k<many;k+=4096){readSync(d,rows,0,rows.length,first+k*row);for(let q=0;q<4096&&k+q<many;q++)kinds[k+q]=size?+rows.toString('latin1',q*row+at,q*row+at+size)||0:0}
  closeSync(d)
  const f=openSync(join(from,'etak',name+'.shp'),'r'),h=Buffer.alloc(12)
  let o=100
  for(let k=0;readSync(f,h,0,8,o)===8;k++){
    const n=h.readUInt32BE(4)*2,b=Buffer.alloc(n);readSync(f,b,0,n,o+8);o+=8+n
    const type=b.readUInt32LE(0)%10
    if(type===1)yield {tyyp:kinds[k],parts:[0],xy:new Float64Array([b.readDoubleLE(4),b.readDoubleLE(12)])}
    if(type!==3&&type!==5)continue
    const parts=b.readUInt32LE(36),points=b.readUInt32LE(40),s=44+parts*4
    yield {tyyp:kinds[k],parts:Array.from({length:parts},(_,i)=>b.readUInt32LE(44+i*4)),xy:new Float64Array(b.buffer.slice(b.byteOffset+s,b.byteOffset+s+points*16))}
  }
  closeSync(f)
}
const col=X=>(X-E-X0)/CELL-.5,line=Y=>(N-Y-Z0)/CELL-.5
// Each cell whose middle lies in it, even-odd over all its rings (server/landcover.mjs rasterize, here for the whole country at once).
let cross=new Float64Array(1<<20)
function fill({parts,xy},cls){
  let n=0
  for(let p=0;p<parts.length;p++)for(let k=parts[p]+1,end=parts[p+1]??xy.length/2;k<end;k++){
    const u=col(xy[k*2-2]),v=line(xy[k*2-1]),s=col(xy[k*2]),t=line(xy[k*2+1]),lo=Math.ceil(Math.min(v,t)),hi=Math.max(v,t)
    for(let j=Math.max(0,lo);j<hi&&j<CH;j++){
      if(n===cross.length){const more=new Float64Array(n*2);more.set(cross);cross=more}
      cross[n++]=j*1e6+Math.max(0,Math.min(CW,u+(j-v)*(s-u)/(t-v)))
    }
  }
  const all=cross.subarray(0,n).sort()
  for(let k=0;k+1<n;k+=2){const j=Math.floor(all[k]/1e6),from=Math.ceil(all[k]-j*1e6),to=Math.ceil(all[k+1]-j*1e6);for(let i=from;i<to;i++)cover[j*CW+i]=cls}
}
// In the order of server/landcover.mjs, so that a wood ends where the near tile's does; water, which the near tiles have from elsewhere, last.
for(const [name,cls] of [
  ['E_302_ou_a',()=>YARD],['E_303_haritav_maa_a',t=>t===20?PARK:FIELD],['E_304_lage_a',t=>t===10?MEADOW:OPEN],['E_301_muu_kolvik_a',t=>t===10?PARK:OPEN],
  ['E_307_turbavali_a',()=>FIELD],['E_306_margala_a',()=>WETLAND],['E_305_puittaimestik_a',t=>t===30?SCRUB:FOREST],
  ['E_201_meri_a',()=>WATER],['E_202_seisuveekogu_a',()=>WATER],['E_203_vooluveekogu_a',()=>WATER]]){let n=0;for(const s of shapes(name)){fill(s,cls(s.tyyp));n++}say(name,n)}
const plant=(X,Y)=>{const i=Math.round(col(X)),j=Math.round(line(Y)),k=j*CW+i;if(i>=0&&j>=0&&i<CW&&j<CH&&![FOREST,WATER,PARK].includes(cover[k]))cover[k]=TREES}
for(const s of shapes('E_305_puittaimestik_p'))plant(s.xy[0],s.xy[1])
for(const {parts,xy} of shapes('E_305_puittaimestik_j'))for(let p=0;p<parts.length;p++)for(let k=parts[p]+1,end=parts[p+1]??xy.length/2;k<end;k++){
  const [x,y,u,v]=xy.subarray(k*2-2,k*2+2),n=Math.ceil(Math.hypot(u-x,v-y)/10)||1;for(let q=0;q<=n;q++)plant(x+(u-x)*q/n,y+(v-y)*q/n)
}
say('rows of trees')

// ---- Roads and houses ----
const LOOSE=new Set(['dirt','grass']),SHED=40,DRIVE=90 // not seen from far off: a shed under so many square metres, a narrow way to one house under so many metres
// Pieces that go on into one another (the archives cut them at each tile's edge) as one line.
function joined(ways){
  const ends=new Map(),key=(w,p)=>[w.width,w.surface,w.bridge,...p].join(),list=ways.map(w=>({...w,line:[...w.line]}))
  for(const w of list)for(const p of [w.line[0],w.line.at(-1)]){const k=key(w,p);(ends.get(k)||ends.set(k,new Set()).get(k)).add(w)}
  const gone=new Set()
  for(const w of list){
    if(gone.has(w))continue
    for(let side=0;side<2;side++)for(;;){
      const p=side?w.line[0]:w.line.at(-1),at=ends.get(key(w,p)),next=at?.size===2&&[...at].find(q=>q!==w&&!gone.has(q));if(!next)break
      const a=next.line[0],add=a[0]===p[0]&&a[1]===p[1]?next.line:[...next.line].reverse()
      if(side)w.line=[...[...add].reverse(),...w.line.slice(1)];else w.line.push(...add.slice(1))
      gone.add(next);ends.delete(key(w,p))
      const far=side?w.line[0]:w.line.at(-1),there=ends.get(key(w,far));if(there){there.delete(next);there.add(w)}
    }
  }
  return list.filter(w=>!gone.has(w))
}
// The smallest box round a house, and no larger than the house itself is.
export function boxOf(ring){
  let best=null,own=0
  for(let k=1;k<ring.length;k++)own+=ring[k-1][0]*ring[k][1]-ring[k][0]*ring[k-1][1]
  own=Math.abs(own)/2
  for(let k=1;k<ring.length;k++){
    const dx=ring[k][0]-ring[k-1][0],dz=ring[k][1]-ring[k-1][1],l=Math.hypot(dx,dz);if(l<.5)continue
    const c=dx/l,s=dz/l;let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9
    for(const [x,z] of ring){const u=x*c+z*s,v=z*c-x*s;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}
    const size=(u1-u0)*(v1-v0);if(best&&size>=best.size)continue
    const u=(u0+u1)/2,v=(v0+v1)/2;best={size,x:u*c-v*s,z:u*s+v*c,long:u1-u0,wide:v1-v0,angle:Math.atan2(s,c)}
  }
  if(!best)return null
  const less=Math.sqrt(own/best.size);best.long*=less;best.wide*=less;best.own=own
  return best
}
// The same wall and roof as the near tile gives it (but for what an address says of it).
const looks=h=>{const {style,roof,pitched}=architecture(h.line,h.h);return [style,pitched?ROOF.indexOf(roof):0]}
const grain=v=>Math.round(v/GRAIN)
async function standing(a,b){
  const ways=[],houses=[],seen=new Set(),x0=westOf(a),z0=westOf(b)
  for(let j=b*TILES;j<(b+1)*TILES;j++)for(let i=a*TILES;i<(a+1)*TILES;i++){
    for(const w of await archiveWays(i,j))if(w.width>=3.5&&!LOOSE.has(w.surface)&&!w.under&&!w.passage&&w.line.length>1)ways.push({width:w.width,surface:Math.max(0,classes.indexOf(w.surface||'asphalt')),bridge:!!w.bridge,line:w.line})
    for(const h of await archiveBlocks(i,j)){
      if(!(h.h>0)||h.line?.length<4)continue
      const q=boxOf(h.line),k=q&&Math.round(q.x)+','+Math.round(q.z);if(!q||q.own<SHED||seen.has(k)||blockOf(q.x)!==a||blockOf(q.z)!==b)continue
      seen.add(k)
      // Turned by less than a quarter: what is then its length may be the shorter side.
      let turn=Math.round(q.angle/(Math.PI/2)*TURN),{long,wide}=q;turn=(turn%(TURN*4)+TURN*4)%(TURN*4);if(Math.floor(turn/TURN)%2)[long,wide]=[wide,long];turn%=TURN
      houses.push([grain(q.x-x0),grain(q.z-z0),Math.max(1,grain(long)),Math.max(1,grain(wide)),turn,Math.max(4,Math.round(h.h*2)),...looks(h)])
    }
  }
  const long=l=>l.reduce((n,p,k)=>k?n+Math.hypot(p[0]-l[k-1][0],p[1]-l[k-1][1]):0,0)
  const roads=joined(ways).filter(w=>w.width>4||long(w.line)>=DRIVE).map(w=>({...w,line:thin(w.line.map(([x,z])=>[x,0,z]),1.5).map(([x,,z])=>[grain(x-x0),grain(z-z0)])}))
  // Neighbours after one another, so that the steps between them are small.
  const order=([x,z])=>Math.floor(z/200)*1e5+(Math.floor(z/200)%2?4800-x:x)
  return {roads:roads.sort((p,q)=>order(p.line[0])-order(q.line[0])),houses:houses.sort((p,q)=>order(p)-order(q))}
}

// ---- All of it, block by block ----
const only=arg('only')?.split(',').map(Number),sizes=new Uint32Array(wide*tall),blocks=[],sums={houses:0,roads:0,points:0}
for(let b=b0;b<=b1;b++){
  for(let a=a0;a<=a1;a++){
    if(only&&(a<only[0]||b<only[1]||a>only[2]||b>only[3]))continue
    const own=new Uint8Array(CELLS*CELLS);let land=0
    for(let j=0;j<CELLS;j++){own.set(cover.subarray(((b-b0)*CELLS+j)*CW+(a-a0)*CELLS,((b-b0)*CELLS+j)*CW+(a-a0+1)*CELLS),j*CELLS)}
    for(const c of own)land+=c&&c!==WATER?1:0
    if(!land)continue
    const heights=new Int32Array(POINTS*POINTS),open=[];let last=0
    for(let j=0;j<POINTS;j++)for(let i=0;i<POINTS;i++){const h=height(westOf(a)+i*STEP,westOf(b)+j*STEP);if(Number.isNaN(h))open.push(j*POINTS+i);else heights[j*POINTS+i]=Math.round(h/LIFT)}
    // The sea is at 0; abroad the land goes on as it was.
    for(const k of open){const c=own[Math.min(CELLS-1,Math.floor(k/POINTS)*2)*CELLS+Math.min(CELLS-1,k%POINTS*2)];heights[k]=c===WATER?0:last=k%POINTS?heights[k-1]:k>=POINTS?heights[k-POINTS]:last}
    const made=await standing(a,b),bytes=pack({heights,cover:own,...made})
    sizes[(b-b0)*wide+a-a0]=bytes.length;blocks.push(bytes);sums.houses+=made.houses.length;sums.roads+=made.roads.length;sums.points+=made.roads.reduce((n,r)=>n+r.line.length,0)
  }
  if((b-b0)%10===0)say('row',b-b0,'of',tall,'blocks',blocks.length,(blocks.reduce((n,q)=>n+q.length,0)/2**20).toFixed(1)+' MB')
}
const head=Buffer.alloc(20);head.write('FAR1');[a0,b0,wide,tall].forEach((v,k)=>head.writeInt32LE(v,4+k*4))
const all=Buffer.concat([head,Buffer.from(sizes.buffer),...blocks]);writeFileSync(arg('out','server/far.bin'),all)
say('done',blocks.length,'blocks',(all.length/2**20).toFixed(2)+' MB',sums);process.exit(0)
