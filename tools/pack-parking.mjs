// B959, B1443: lays out the car parks of the map and the yards of blocks of flats that have none.
// node tools/pack-parking.mjs parking.jsonl [i,j …] writes server/parking.json.gz (with tiles: prints only those).
// Input: tools/extract-parking.py. Streets and houses come from the bundled archives, as the game draws them.
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {project} from '../public/projection.js'
import {data} from '../server/geo.mjs'
import {layout,spaces,rows,box,within,away,area,free,closed,outline,wide,deep} from './parking-layout.mjs'

const [file,...only]=process.argv.slice(2),items=readFileSync(file,'utf8').trim().split('\n').map(l=>JSON.parse(l))
const ringOf=r=>closed(r.map(project)),tileOf=([x,z])=>[Math.round(x/300),Math.round(z/300)]
const decks=[],cells=new Map(),put=(kind,q)=>{const k=tileOf(q.box).join(',');if(!cells.has(k))cells.set(k,{lots:[],spaces:[],flats:[]});cells.get(k)[kind].push(q)}
for(const [kind,rings,m] of items){
  if(kind==='aisle')continue
  const r=rings.map(ringOf),q={rings:r,box:box(r[0]),m}
  // Multi-storey car parks above the ground: their middle and storeys (0: not mapped).
  if(kind==='lot'&&m.type==='multi-storey'&&area(r[0])>400){decks.push([q.box[0],q.box[1],Math.min(9,parseInt(m.levels)||0)]);continue}
  if(kind==='lot'){
    if(m.covered||m.building||['underground','multi-storey','rooftop','garage_boxes','garage','no'].includes(m.type)||m.access==='no'||area(r[0])<11)continue
    put('lots',q)
  }else if(kind==='space'){if(!(+m.layer<0)&&area(r[0])<4000)put('spaces',{...q,bays:spaces(r[0])})}
  else put('flats',{...q,ring:r[0]})
}
// Tiles as the server gives them, the last few dozen kept.
const cache=new Map(),tile=async(i,j)=>{
  const k=i+','+j;if(cache.has(k)){const v=cache.get(k);cache.delete(k);cache.set(k,v);return v}
  const t=await data('tile',i,j),v={ways:(t?.ways||[]).filter(w=>!w.passage).map(w=>({line:w.line,width:w.width,box:box(w.line)})),houses:(t?.blocks||[]).map(b=>({ring:closed(b.line),box:box(b.line),h:b.h}))}
  cache.set(k,v);if(cache.size>90)cache.delete(cache.keys().next().value);return v
}
async function around(i,j){
  const ways=new Map(),houses=new Map()
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
    const t=await tile(u,v)
    for(const w of t.ways)ways.set(w.width+'|'+w.line[0]+'|'+w.line.at(-1)+'|'+w.line.length,w)
    for(const h of t.houses)houses.set(h.ring[0]+'|'+h.ring.length,h)
  }
  return {ways:[...ways.values()],houses:[...houses.values()]}
}
const beside=(list,[x,z,r],far)=>list.filter(q=>Math.hypot(q.box[0]-x,q.box[1]-z)<q.box[2]+r+far)
const near=(kind,i,j)=>{const out=[];for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++)out.push(...cells.get(u+','+v)?.[kind]||[]);return out}
const tiles={},count={lots:0,bays:0,yards:0,yardBays:0,homeless:0}
const give=(i,j)=>tiles[i+','+j]||={l:[],b:[]},dm=v=>Math.round(v*10)
function store(ring,bays,yard){
  // A ring goes to every tile it reaches, each row to the tiles its places stand in.
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1])
  for(let i=Math.round(Math.min(...xs)/300);i<=Math.round(Math.max(...xs)/300);i++)for(let j=Math.round(Math.min(...zs)/300);j<=Math.round(Math.max(...zs)/300);j++)
    give(i,j).l.push(ring.slice(0,-1).flatMap(([x,z])=>[dm(x-i*300),dm(z-j*300)]))
  const by=new Map();for(const q of bays){const k=tileOf([q.x,q.z]).join(',');by.has(k)?by.get(k).push(q):by.set(k,[q])}
  for(const [k,list] of by){const [i,j]=k.split(',').map(Number);for(const [x,z,...rest] of rows(list))give(i,j).b.push(dm(x-i*300),dm(z-j*300),...rest)}
}
const keys=only.length?only:[...cells.keys()],done=new Map()
keys.sort((a,b)=>{const [i,j]=a.split(',').map(Number),[u,v]=b.split(',').map(Number);return (i>>3)-(u>>3)||j-v||i-u})
const start=Date.now()
for(const [n,k] of keys.entries()){
  const c=cells.get(k);if(!c?.lots.length&&!c?.spaces.length)continue
  const [i,j]=k.split(',').map(Number),all=await around(i,j),allSpaces=near('spaces',i,j)
  const loose=new Set(c.spaces)
  for(const lot of c.lots){
    const block={ways:beside(all.ways,lot.box,8),houses:beside(all.houses,lot.box,8)},mine=allSpaces.filter(s=>within(lot.rings[0],s.box[0],s.box[1]))
    for(const s of mine)loose.delete(s)
    lot.bays=layout(lot.rings,block,mine.flatMap(s=>s.bays));count.lots++;count.bays+=lot.bays.length
    if(only.length)console.log(k,lot.m.type,Math.round(area(lot.rings[0])),'m2',lot.bays.length,'kohta','kaardil',lot.m.capacity||'-')
    store(lot.rings[0],lot.bays)
  }
  // Mapped places outside every mapped lot, also of the tiles around.
  const lots=near('lots',i,j)
  for(const s of loose){if(lots.some(l=>within(l.rings[0],s.box[0],s.box[1])))continue;s.free=s.bays.filter(q=>free(q,{ways:beside(all.ways,s.box,8),houses:[],room:0}));count.bays+=s.free.length;if(s.free.length)store(s.rings[0],s.free)}
  if(n%500===499)console.log(n+1,'/',keys.length,JSON.stringify(count),Math.round((Date.now()-start)/1000)+' s')
}
// ---- B1443: blocks of flats without car parks of their own. Cars stand across the yard lanes and nose to tail
// beside quiet streets, clear of houses, footpaths, junctions and the mapped lots.
const run=8
for(const k of keys){
  const c=cells.get(k);if(!c?.flats.length)continue
  const [i,j]=k.split(',').map(Number),all=await around(i,j),lots=near('lots',i,j),loose=near('spaces',i,j).filter(s=>s.free?.length),yards=near('yards',i,j)
  for(const f of c.flats){
    const [x,z,r]=f.box,homes=Math.max(6,area(f.ring)*Math.max(2,Math.min(12,parseFloat(f.m.levels)||3))/80)
    const close=q=>Math.hypot(q.x-x,q.z-z)<r+55
    const have=lots.reduce((s,l)=>s+(l.bays?.filter(close).length||0),0)+loose.reduce((s,l)=>s+l.free.filter(close).length,0)+yards.reduce((s,y)=>s+y.bays.filter(close).length,0)
    let want=Math.min(40,Math.round(homes*.55))-have
    if(want<3)continue
    count.homeless++
    const block={ways:beside(all.ways,f.box,60),houses:beside(all.houses,f.box,60),yard:1.6,room:.3},taken=[...lots.flatMap(l=>l.bays||[]),...yards.flatMap(y=>y.bays)].filter(q=>Math.hypot(q.x-x,q.z-z)<r+70)
    const clear=q=>away(f.ring,q.x,q.z)<42&&free(q,{...block,taken})&&!lots.some(l=>Math.hypot(l.box[0]-q.x,l.box[1]-q.z)<l.box[2]+6&&outline(q).some(([u,v])=>within(l.rings[0],u,v)))
    const lanes=block.ways.filter(w=>w.width>=4&&w.width<=6).map(w=>[w,away(w.line,x,z)]).sort((a,b)=>a[0].width-b[0].width||a[1]-b[1])
    for(const [w] of lanes)for(let m=1;m<w.line.length&&want>0;m++){
      const [x0,z0]=w.line[m-1],[x1,z1]=w.line[m],len=Math.hypot(x1-x0,z1-z0),yard=w.width<5,step=yard?wide:6.2;if(len<step*2+4)continue
      const tx=(x1-x0)/len,tz=(z1-z0)/len,off=w.width/2+(yard?.35+deep/2:1.25)
      for(const side of [-1,1]){
        let line=[]
        const close=()=>{
          if(line.length>=2){
            const a=line[0],b=line.at(-1),nx=-tz*side,nz=tx*side,h=step/2,u=yard?deep/2:1.05,at=(q,s,n)=>[q.x+tx*s+nx*n,q.z+tz*s+nz*n]
            const y={bays:line,box:[(a.x+b.x)/2,(a.z+b.z)/2,20],ring:closed([at(a,-h,-u-.4),at(b,h,-u-.4),at(b,h,u),at(a,-h,u)])}
            ;(c.yards||=[]).push(y);yards.push(y);taken.push(...line);store(y.ring,line,true);count.yards++;count.yardBays+=line.length;want-=line.length
          }
          line=[]
        }
        // Four metres clear of the ends, where lanes meet.
        for(let s=4+step/2;s<len-4-step/2&&want>line.length;s+=step){
          const nx=-tz*side,nz=tx*side,q={x:x0+tx*s+nx*off,z:z0+tz*s+nz*off,a:yard?Math.atan2(-nx,-nz):Math.atan2(-tx*side,-tz*side)}
          if(clear(q))line.push(q);else close()
          if(line.length===run){close();s+=step}
        }
        close()
      }
    }
  }
}
// To every tile that may hold the house, since each house is drawn by the tile of its first corner.
for(const [x,z,n] of decks){const [a,b]=tileOf([x,z]);for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++)if(Math.max(Math.abs(x-i*300),Math.abs(z-j*300))<240)(give(i,j).h||=[]).push([dm(x-i*300),dm(z-j*300),n])}
console.log(JSON.stringify(count),Object.keys(tiles).length,'ruutu',Math.round((Date.now()-start)/1000)+' s')
const text=JSON.stringify(tiles),zip=gzipSync(text,{level:9});console.log(text.length,zip.length)
if(only.length)writeFileSync(process.env.OUT||'parking-sample.json',text)
else writeFileSync(new URL('../server/parking.json.gz',import.meta.url),zip)
process.exit()
