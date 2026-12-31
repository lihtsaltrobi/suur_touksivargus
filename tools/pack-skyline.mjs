// B1286: node tools/pack-skyline.mjs [--houses http://127.0.0.1:8301] [--out public/skyline.bin]
// Packs the far skyline (public/skyline-rules.js) into public/skyline.bin (gzip): one box per building of 8 m or more
// (and per big low one) in the towns of skyline-rules.js regions, the church spires and the TV tower.
//   Buildings: the bundled map (server/cities.bin, OpenStreetMap), and inside a region's lod2 box the LoD2 blocks
//   with their measured heights from a running server's /houses (--houses; it downloads the municipality's CityGML
//   once, so start it online, e.g. PORT=8301 DEBUG=1 node server.mjs).
//   Ground: Maa- ja Ruumiamet's DTM (dtm-10 WCS) in its own pixels.
//   Spires: the old town's (oldtown-rules.js), the mapped churches (server/churches.json.gz, church-plan.js) and the
//   landmarks of skyline-rules.js.
import {readFileSync,writeFileSync} from 'node:fs'
import {inflateRawSync,gzipSync,gunzipSync} from 'node:zlib'
import {raster} from '../server/land.mjs'
import {E,N} from '../public/projection.js'
import {churchFromFootprint,churchForm} from '../public/church-plan.js'
import {inOldTown,onToompea} from '../public/oldtown-rules.js'
import {CELL,DATUM,regions,inRegion,keep,boxOf,pieces,stack,townBlock,PITCHED,BLIND,townSpires,landmarks,churchSpire,encode,decode,TONE,GROUND_STEP,coverOf} from '../public/skyline-rules.js'

const arg=(name,fallback)=>{const k=process.argv.indexOf('--'+name);return k>0?process.argv[k+1]:fallback}
const houses=arg('houses',null),out=arg('out',new URL('../public/skyline.bin',import.meta.url))
const log=(...a)=>console.log('[pack-skyline]',...a)

// The bundled map's tiles in the regions.
const {index}=JSON.parse(readFileSync(new URL('../server/cities.json',import.meta.url)))
const bin=readFileSync(new URL('../server/cities.bin',import.meta.url))
const tiles=new Map()
for(const [key,[o,s]] of Object.entries(index)){
  const [i,j]=key.split(',').map(Number)
  if(!inRegion(i*CELL,j*CELL))continue
  tiles.set(key,{i,j,osm:JSON.parse(inflateRawSync(bin.subarray(o,o+s))).blocks||[],lod2:null})
}
log(tiles.size,'tiles in',regions.map(r=>r.name).join(', '))

// The LoD2 blocks, eight requests at a time.
if(houses){
  const want=[...tiles.values()].filter(t=>{const r=inRegion(t.i*CELL,t.j*CELL),[x0,x1,z0,z1]=r.lod2||[0,-1,0,-1];return t.i*CELL>=x0&&t.i*CELL<=x1&&t.j*CELL>=z0&&t.j*CELL<=z1})
  let next=0,got=0,failed=0
  const worker=async()=>{
    while(next<want.length){
      const t=want[next++]
      for(let tries=3;tries>0;tries--){
        try{
          const r=await fetch(houses.replace(/\/$/,'')+'/houses/'+t.i+'/'+t.j,{signal:AbortSignal.timeout(240000)})
          if(r.status===404)break
          if(!r.ok)throw Error('HTTP '+r.status)
          const list=(await r.json()).filter(b=>!b.beyond) // B1791: drawn by the next tile
          if(Array.isArray(list)&&list.length){t.lod2=list;got++}
          break
        }catch(e){if(tries===1){failed++;console.warn(t.i,t.j,e.message)}}
      }
      if((next&255)===0)log('houses',next,'/',want.length)
    }
  }
  await Promise.all(Array.from({length:8},worker))
  log('LoD2 for',got,'of',want.length,'tiles,',failed,'failed')
}

// The ground: Maa- ja Ruumiamet's model in its own 10 m pixels, 6 km at a time, between the middles of the four nearest ones. B2097: asked
// for a grid 40 m apart it answered with heights from some 10 m beside each point (as server/land.mjs heights() was before B2060), up to
// 9 m wrong at the klint.
const wcs='https://teenus.maaamet.ee/ows/wcs-dtm?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=dtm-10&CRS=EPSG:3301&FORMAT=GTiff',PX=10,SPAN=6000
async function regionGround(r){
  const [x0,x1,z0,z1]=r.box,blocks=new Map(),w=SPAN/PX+4
  for(let e=Math.floor((E+x0)/SPAN)*SPAN;e<=E+x1;e+=SPAN)for(let n=Math.floor((N-z1)/SPAN)*SPAN;n<=N-z0;n+=SPAN){
    const res=await fetch(wcs+'&BBOX='+[e-2*PX,n-2*PX,e+SPAN+2*PX,n+SPAN+2*PX]+'&WIDTH='+w+'&HEIGHT='+w)
    if(!res.ok)throw Error('DTM '+r.name+' HTTP '+res.status)
    const got=raster(Buffer.from(await res.arrayBuffer()))
    if(got.width!==w||got.height!==w)throw Error('DTM '+r.name+' came as '+got.width+'×'+got.height)
    blocks.set(e+','+n,got)
  }
  return (x,z)=>{
    const e=Math.floor((E+x)/SPAN)*SPAN,n=Math.floor((N-z)/SPAN)*SPAN,ras=blocks.get(e+','+n)
    const at=(c,k)=>{const v=ras.read(c,k);return v>-10&&v<400?v:0}
    const u=(E+x-e)/PX+1.5,v=(n+SPAN-N+z)/PX+1.5,c=Math.floor(u),k=Math.floor(v),fu=u-c,fv=v-k // row 0 is the north edge
    return (at(c,k)*(1-fu)+at(c+1,k)*fu)*(1-fv)+(at(c,k+1)*(1-fu)+at(c+1,k+1)*fu)*fv-DATUM
  }
}
const grounds=new Map()
for(const r of regions){grounds.set(r,await regionGround(r));log('ground',r.name)}
const groundAt=(x,z)=>grounds.get(inRegion(x,z))?.(x,z)??0

// Spires and the towers under them.
const spires=[],shafts=[]
for(const s of townSpires()){
  spires.push({x:s.x,z:s.z,base:s.base,top:s.top,r:s.r,tone:s.tone,cut:s.cut})
  if(s.shaft)shafts.push({x:s.x,z:s.z,w:s.shaft.r*2,d:s.shaft.r*2,a:0,lo:0,hi:s.shaft.top,tone:TONE.stone|BLIND})
}
for(const l of landmarks){
  for(const [size,lo,hi] of l.boxes)shafts.push({x:l.x,z:l.z,w:size,d:size,a:0,lo,hi,tone:l.tone|BLIND})
  spires.push({x:l.x,z:l.z,base:l.spire.base,top:l.spire.top,r:l.spire.r,tone:l.tone,cut:0,landmark:l})
}
const churches=JSON.parse(gunzipSync(readFileSync(new URL('../server/churches.json.gz',import.meta.url)))).churches
let churchCount=0
// B1744: whether a point is on a mapped church: its blocks get a pitched roof and no windows.
const inLine=(l,x,z)=>{let hit=false;for(let i=0,j=l.length-1;i<l.length;j=i++)if((l[i][1]>z)!==(l[j][1]>z)&&x<(l[j][0]-l[i][0])*(z-l[i][1])/(l[j][1]-l[i][1])+l[i][0])hit=!hit;return hit}
const holy=churches.filter(c=>inRegion(...c.line[0])),onChurch=(x,z)=>holy.some(c=>Math.abs(c.line[0][0]-x)<150&&Math.abs(c.line[0][1]-z)<150&&inLine(c.line,x,z))
for(const c of churches){
  const [x,z]=c.line[0]
  if(!inRegion(x,z))continue
  const form=churchForm(c),plan=churchFromFootprint(c.line,{h:c.h,form})
  if(!plan||form==='hall')continue // B2217: a prayer house has no tower
  const [[ax,az],[bx,bz]]=plan.front,[side,shaft,tip]=plan.towers
  const mx=(ax+bx)/2,mz=(az+bz)/2,cx=c.line.reduce((s,p)=>s+p[0],0)/c.line.length,cz=c.line.reduce((s,p)=>s+p[1],0)/c.line.length
  // The nave runs from the front towards the middle; the tower stands in the porch before it, or just inside.
  let nx=-(bz-az),nz=bx-ax;const n=Math.hypot(nx,nz)||1;nx/=n;nz/=n
  if(nx*(cx-mx)+nz*(cz-mz)<0){nx=-nx;nz=-nz}
  const back=plan.porch>0?-plan.porch/2:side/2,tx=mx+nx*back,tz=mz+nz*back
  if(!churchSpire(plan,tx,tz))continue
  churchCount++
  shafts.push({x:tx,z:tz,w:side,d:side,a:(Math.atan2(nz,nx)+2*Math.PI)%Math.PI,lo:0,hi:shaft,tone:TONE.white|BLIND})
  spires.push({x:tx,z:tz,base:shaft,top:tip,r:side/2*.92,tone:TONE.metal,cut:shaft})
}
log(spires.length,'spires,',churchCount,'of them churches')

// The boxes, tile by tile.
const out_=new Map(),add=(x,z)=>{const i=Math.round(x/CELL),j=Math.round(z/CELL),k=i+','+j;if(!out_.has(k))out_.set(k,{i,j,boxes:[],spires:[]});return out_.get(k)}
let kept=0,seen=0,lod2=0,pitched=0,towers=0
for(const t of tiles.values()){
  const blocks=t.lod2||t.osm
  if(t.lod2)lod2++
  for(const b of blocks){
    seen++
    if(!b.line||b.line.length<3||!(b.h>0))continue
    const box=boxOf(b.line)
    if(!box||!keep({h:b.h,area:box.area}))continue
    // The TV tower's block goes: skyline-rules.js landmarks draw it.
    if(landmarks.some(l=>Math.hypot(box.x-l.x,box.z-l.z)<l.clear))continue
    // B1744: the old town's houses and the churches with their roofs; a tower under a spire goes, its shaft stands.
    const block=townBlock({...box,h:b.h},{old:inOldTown(box.x,box.z)||onToompea(box.x,box.z),church:onChurch(box.x,box.z),spires:spires.filter(s=>Math.hypot(s.x-box.x,s.z-box.z)<120)})
    if(!block){towers++;continue}
    if(block.tone&PITCHED)pitched++
    for(const p of pieces({...block,ground:groundAt(box.x,box.z)})){
      // The tile that draws the house hides its box; a piece of a long one keeps its house's tile.
      const own=out_.get(t.i+','+t.j)||(out_.set(t.i+','+t.j,{i:t.i,j:t.j,boxes:[],spires:[]}),out_.get(t.i+','+t.j))
      own.boxes.push(p);kept++
    }
  }
}
// A tower's parts stand one on the other (the TV tower's pod from 158 m), each from its own height up.
for(const {lo,hi,...s} of shafts)add(s.x,s.z).boxes.push(...stack(s,groundAt(s.x,s.z),lo,hi))
for(const s of spires)add(s.x,s.z).spires.push({...s,ground:groundAt(s.x,s.z)})
const list=[...out_.values()].filter(t=>t.boxes.length||t.spires.length).sort((a,b)=>a.i-b.i||a.j-b.j)
// The far ground: each region's grid, its points' cover by the boxes round them.
const ground=regions.map(r=>{
  const [x0,x1,z0,z1]=r.box,step=GROUND_STEP,w=Math.floor((x1-x0)/step)+1,h=Math.floor((z1-z0)/step)+1,count=new Uint16Array(w*h)
  for(const t of list)for(const b of t.boxes){
    const c=Math.round((b.x-x0)/step),k=Math.round((b.z-z0)/step)
    if(c>=0&&c<w&&k>=0&&k<h)count[k*w+c]++
  }
  const y=new Float32Array(w*h),cover=new Uint8Array(w*h),at=grounds.get(r)
  for(let k=0;k<h;k++)for(let c=0;c<w;c++){const n=k*w+c,g=at(x0+c*step,z0+k*step);cover[n]=coverOf(g+DATUM,count[n]);y[n]=cover[n]?g:-DATUM}
  return {x0,z0,step,w,h,y,cover}
})
const bytes=encode(list,ground),packed=gzipSync(bytes,{level:9})
const check=decode(bytes)
writeFileSync(out,packed)
log(`${pitched} houses and churches with pitched roofs, ${towers} tower blocks left to their shafts`)
log(`${kept} boxes of ${seen} blocks (${lod2} tiles from LoD2), ${check.spires.n} spires in ${list.length} tiles, ground ${check.grounds.map(g=>g.w+'×'+g.h).join(' ')}: ${bytes.length} bytes, ${packed.length} gzipped -> ${out}`)
