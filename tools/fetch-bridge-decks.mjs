// B1606: decks for a town's bridges over water, written to server/bridge-decks.json in the grades.json format
// (server/geo.mjs adds them to the measured lines, so a tile only looks them up). The Land Board's surface model
// (dsm-5) has no data over water, its bridges included, so each deck is laid from the 1 m ground model (dtm-1) at
// its two banks over the river's level (the low quantile of dtm-1 over the water beside it), with a camber, and
// lifted where that would leave it too low over the water (tools/bridge-decks.mjs). Which bridges cross water is
// the on-demand water of server/water.mjs (ETAK) for their tiles, their names come from OSM's bridge outlines.
//   node tools/fetch-bridge-decks.mjs [cache.json] [town ...]
// A named cache file keeps the fetched water, names and ground, so a rerun asks nothing again.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {archiveWays,data,E,N,get,project,inverse,overpass} from '../server/geo.mjs'
import {raster} from '../server/land.mjs'
import {waterOf} from '../server/water.mjs'
import {gridHeight} from '../server/rail-defaults.mjs'
import {walk,branches} from '../server/road-defaults.mjs'
import {wet} from '../public/water-rules.js'
import {deckLine,railDeck,wetSpan,quantile,nameOf,slug,lengthOf,along,rampLength,trim} from './bridge-decks.mjs'

// [i0,j0,i1,j1] of 300 m tiles, both ends included.
export const towns={'Tartu':[380,368,406,400]}
const out=new URL('../server/bridge-decks.json',import.meta.url)
const args=process.argv.slice(2),cacheFile=args.find(a=>a.endsWith('.json')),only=args.filter(a=>a!==cacheFile)
const cache=cacheFile&&existsSync(cacheFile)?JSON.parse(readFileSync(cacheFile,'utf8')):{water:{},grid:{},names:{},dtm:{}}
const save=()=>cacheFile&&writeFileSync(cacheFile,JSON.stringify(cache))
const old=existsSync(out)?JSON.parse(readFileSync(out,'utf8')):{fixes:[]}
const date=new Date().toISOString().slice(0,10)

const tileOf=(x,z)=>Math.round(x/300)+','+Math.round(z/300)
// The game's ground model at a point, metres above sea.
const ground=async(x,z)=>{const key=tileOf(x,z),g=await gridAt(key);const [i,j]=key.split(',').map(Number);return g?gridHeight(g,i*300,j*300,x,z):-Infinity}
async function waterAt(key){
  if(!cache.water[key]){const [i,j]=key.split(',').map(Number);cache.water[key]=(await waterOf(i,j,{E,N,get,inverse,project,overpass})).ponds;save()}
  return cache.water[key]
}
async function gridAt(key){
  if(!cache.grid[key]){const [i,j]=key.split(',').map(Number);cache.grid[key]=await data('terrain',i,j);save()}
  return cache.grid[key]
}
// The 1 m ground model over a box of L-EST97 metres, as {at(x,z)} in game metres.
async function dtm(x0,z0,x1,z1){
  const e0=Math.floor(E+x0),e1=Math.ceil(E+x1),n0=Math.floor(N-z1),n1=Math.ceil(N-z0),key=[e0,n0,e1,n1].join()
  if(!cache.dtm[key]){
    const url='https://teenus.maaamet.ee/ows/wcs-dtm?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage&COVERAGEID=dtm-1&FORMAT=image/tiff&SUBSET=x('+e0+','+e1+')&SUBSET=y('+n0+','+n1+')'
    const tif=raster(Buffer.from(await (await get(url,60000)).arrayBuffer()))
    cache.dtm[key]={w:tif.width,h:tif.height,v:Array.from({length:tif.width*tif.height},(_,k)=>+tif.read(k%tif.width,Math.floor(k/tif.width)).toFixed(2))};save()
  }
  const g=cache.dtm[key]
  return {at:(x,z)=>{
    const c=Math.floor(E+x-e0),r=Math.floor(n1-(N-z))
    if(c<0||r<0||c>=g.w||r>=g.h)return NaN
    const v=g.v[r*g.w+c];return v>-10&&v<400?v:NaN
  }}
}
// OSM's named bridges and bridge outlines over the town, with whether they are arches.
async function named(name,[i0,j0,i1,j1]){
  if(!cache.names[name]){
    const [w,s]=inverse(i0*300-150,j1*300+150),[e,n]=inverse(i1*300+150,j0*300-150),b='('+[s,w,n,e].map(v=>v.toFixed(4))+')'
    const json=await overpass('[out:json][timeout:60];(way[man_made=bridge][name]'+b+';way[bridge][name~"sild|viadukt"]'+b+';);out tags geom;',name,90000)
    if(!json)throw Error('overpass')
    cache.names[name]=json.elements.filter(e=>e.geometry).map(e=>({name:e.tags.name,arch:/arch/.test(e.tags['bridge:structure']||''),line:e.geometry.map(({lon,lat})=>project([lon,lat]))}));save()
  }
  return cache.names[name]
}
const xz2en=([x,z,h])=>h===undefined?[+(E+x).toFixed(1),+(N-z).toFixed(1)]:[+(E+x).toFixed(1),+(N-z).toFixed(1),h]

// The ground lines that bring each bank up to the deck's end (as server/road-defaults.mjs does for its default decks):
// along the way going on from each end, level for 4 m and then down to the ground, and up each way joining that ramp.
async function ramps(bridge,ends,width,name,land,ground,joining=true){
  const out=[],b=bridge.line,taken=new Set(),unit=(p,q)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1])||1;return [(q[0]-p[0])/l,(q[1]-p[1])/l]}
  const ramp=async(from,first,dir,top,want,joins)=>{
    let line=[from,...walk(land,from,dir,want,taken,first)]
    if(line.length<2)line.push([from[0]+dir[0]*want,from[1]+dir[1]*want])
    // From the bridge's end the ramp starts almost half its width on, so its round end reaches 1.5 m under the deck
    // (the ground mesh's vertices are 3.1 m apart: the end meets the bank road) and no further: a bank path passing
    // under the deck by the abutment keeps its head room.
    if(joins)line=trim(line,Math.max(0,width/2-1.5))
    const l=lengthOf(line),fall=Math.max(5,l-4)
    out.push({kind:'ground',name,width,blend:[0,+fall.toFixed(1)],line:line.map(p=>xz2en([p[0],p[1],+top.toFixed(2)]))})
    if(!joins||!joining)return
    let at=0
    for(let k=1;k<line.length;k++){
      at+=Math.hypot(line[k][0]-line[k-1][0],line[k][1]-line[k-1][1])
      for(const arm of branches(land,line[k],[0,0],taken)){
        if(taken.has(arm.w))continue
        const g=await ground(...line[k]),h=g+(top-g)*Math.min(1,(l-at)/fall)
        if(h-g<.5)continue
        taken.add(arm.w)
        await ramp(line[k],{...arm,c:1},unit(line[k],arm.line[1]),h,rampLength(h-g),false)
      }
    }
  }
  for(const [end,next,h] of [[b[0],b[1],ends[0]],[b.at(-1),b.at(-2),ends[1]]]){
    const dir=unit(next,end),arms=branches(land,end,dir,taken).filter(a=>a.c>=.3),want=rampLength(h-await ground(...end))
    for(const a of arms)taken.add(a.w)
    if(!arms.length)await ramp(end,null,dir,h,want,true)
    for(const a of arms)await ramp(end,{...a,c:1},dir,h,want,true)
  }
  return out
}

const fixes=old.fixes.filter(f=>only.length&&!only.includes(f.town))
const rails=JSON.parse(gunzipSync(readFileSync(new URL('../server/rails.json.gz',import.meta.url))))
for(const [town,box] of Object.entries(towns)){
  if(only.length&&!only.includes(town))continue
  const [i0,j0,i1,j1]=box,inTown=([x,z])=>x>=i0*300-150&&x<i1*300+150&&z>=j0*300-150&&z<j1*300+150
  // Every bundled bridge way once (a way is packed whole into each tile it touches), and the rail bridges.
  const all=new Map()
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)for(const w of await archiveWays(i,j))if(w.line.length>1)all.set(JSON.stringify(w.line),w)
  const ways=[...all.values()].filter(w=>w.bridge&&!w.passage&&inTown(w.line[0])),land=[...all.values()].filter(w=>!w.bridge&&!w.passage)
  const tracks=rails.filter(r=>r.bridge&&r.tunnel!=='yes').map(r=>({rail:true,line:(r.line||r).map(project)})).filter(r=>inTown(r.line[0]))
  const names=await named(town,box)
  const roads=[]
  let n=0
  for(const w of [...ways,...tracks]){
    const tiles=[...new Set(along(w.line,10).map(([x,z])=>tileOf(x,z)))]
    const water=new Map()
    for(const key of tiles)water.set(key,await waterAt(key))
    const isWet=(x,z)=>wet(water.get(tileOf(x,z))||[],x,z)
    const span=wetSpan(w.line,isWet)
    if(span.wet<3)continue
    const xs=w.line.map(p=>p[0]),zs=w.line.map(p=>p[1]),m=w.width/2+30||30
    const model=await dtm(Math.min(...xs)-m,Math.min(...zs)-m,Math.max(...xs)+m,Math.max(...zs)+m)
    // Each bank: the ground model at the end and up to 3 m on past it, its highest (an abutment, not the slope).
    const L=lengthOf(w.line),bank=(p,q)=>{const l=Math.hypot(p[0]-q[0],p[1]-q[1])||1,u=(p[0]-q[0])/l,v=(p[1]-q[1])/l;return Math.max(...[0,1,2,3].map(d=>model.at(p[0]+u*d,p[1]+v*d)).filter(Number.isFinite))}
    const banks=[bank(w.line[0],w.line[1]),bank(w.line.at(-1),w.line.at(-2))]
    // The river's level: the ground model over the water beside the bridge (under it the model is interpolated).
    const beside=[]
    for(let k=1;k<w.line.length;k++){
      const [a,b]=[w.line[k-1],w.line[k]],l=Math.hypot(b[0]-a[0],b[1]-a[1])
      if(l<.1)continue
      const nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l
      for(const off of [-1,1].map(s=>s*((w.width||2)/2+8)))for(const [x,z] of along([a,b],1)){
        const px=x+nx*off,pz=z+nz*off
        if(isWet(px,pz))beside.push(model.at(px,pz))
      }
    }
    const level=quantile(beside,.2)
    if(level==null||!banks.every(Number.isFinite)){console.warn('skipped',w.name||'',w.line[0].map(Math.round),'no ground');continue}
    const heights=new Map()
    for(const [x,z] of along(w.line,1))heights.set(x.toFixed(2)+','+z.toFixed(2),await ground(x,z))
    const groundAt=(x,z)=>heights.get(x.toFixed(2)+','+z.toFixed(2))??-Infinity
    // The game's ground model blurs the banks a few metres down towards the river: the deck ends at the real bank,
    // or at the game's ground where that is higher, and a ramp on each bank road brings the ground up to it.
    const ends=[0,1].map(k=>Math.max(banks[k],groundAt(...(k?w.line.at(-1):w.line[0]))))
    const osm=nameOf(w.line,names),name=osm?.name||w.name||(w.rail?'raudteesild':'sild')
    const mid=along(w.line,L/2)[1]||w.line[0],[lon,lat]=inverse(...mid)
    const id=slug(town+'-'+name)+'-'+Math.round(E+mid[0])+'-'+Math.round(N-mid[1])
    const fix={id,town,name,place:name+(w.name&&w.name!==name?' ('+w.name+')':'')+', '+town+' ('+lat.toFixed(5)+' N '+lon.toFixed(5)+' E; game x '+Math.round(mid[0])+' z '+Math.round(mid[1])+')',
      source:'Maa- ja Ruumiamet dtm-1 (WCS) at the banks and over the water beside the bridge, ETAK water (WFS), OSM bridge ways (Geofabrik, ODbL 1.0) and outlines (Overpass); the deck over the water itself is laid by tools/bridge-decks.mjs, not measured (the surface model has no data over water)',
      licence:'Maa- ja Ruumiamet open data licence; © OpenStreetMap contributors, ODbL 1.0',retrieved:date,water:+level.toFixed(2),banks:banks.map(h=>+h.toFixed(2))}
    if(w.rail){
      // Level over the bridge, on along the track 40 m each way (straight on), easing into the ground there.
      const H=railDeck(ends,level),[a,b]=[w.line[0],w.line.at(-1)]
      const dir=(p,q)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1])||1;return [(q[0]-p[0])/l,(q[1]-p[1])/l]}
      const [u,v]=dir(w.line[1],a),[s,t]=dir(w.line.at(-2),b)
      fix.lines=[{kind:'rail',name,width:8,open:true,water:true,blend:[30,30],bridge:[a,b].map(p=>xz2en(p)),
        line:[[a[0]+u*40,a[1]+v*40],...w.line,[b[0]+s*40,b[1]+t*40]].map(([x,z])=>xz2en([x,z,H]))}]
      fix.clear=+(H-level).toFixed(2)
    }else roads.push({w,fix,ends,level,isWet,groundAt,arch:!!osm?.arch,mid,name,width:w.width<4?Math.max(3.5,w.width+1.5):w.width+2,L})
    fixes.push(fix);n++
  }
  // Parallel ways of one bridge (two carriageways, the pavements mapped as their own ways) share the heights of
  // their ends at each bank, so they meet the bank side by side at one height.
  for(const r of roads){
    if(r.group)continue
    const group=roads.filter(o=>!o.group&&o.name===r.name&&Math.hypot(o.mid[0]-r.mid[0],o.mid[1]-r.mid[1])<40)
    const main=group.sort((a,b)=>b.width-a.width||b.L-a.L)[0],mainEnds=[main.w.line[0],main.w.line.at(-1)]
    const nearest=p=>mainEnds.map((q,k)=>[Math.hypot(p[0]-q[0],p[1]-q[1]),k]).sort((a,b)=>a[0]-b[0])[0]
    // Each bank's height for the whole group: the highest of its ways' ends there.
    const tops=[-Infinity,-Infinity]
    for(const o of group)[o.w.line[0],o.w.line.at(-1)].forEach((p,k)=>{const m=nearest(p)[1];tops[m]=Math.max(tops[m],o.ends[k])})
    for(const o of group){
      o.group=main
      const ends=[o.w.line[0],o.w.line.at(-1)].map(p=>tops[nearest(p)[1]])
      const d=deckLine({line:o.w.line,ends,water:o.level,ground:o.groundAt,isWet:o.isWet,foot:o.w.width<4,arch:o.arch})
      o.fix.lines=[{kind:'deck',name:o.name,width:o.width,water:true,blend:[0,0],line:d.line.map(xz2en)}]
      o.fix.clear=d.clear;o.fix.lift=d.lift
      console.log(town,o.name,o.w.name||'',Math.round(o.L)+' m','ends',ends.map(h=>h.toFixed(1)).join('/'),'water',o.level.toFixed(1),'clear',d.clear)
    }
    // A ramp from each way's ends (the pavements' own too, a round ramp end reaches only 1.5 m under the deck), the
    // roads joining them only from the main one's.
    for(const o of group)o.fix.lines.push(...await ramps(o.w,[o.w.line[0],o.w.line.at(-1)].map(p=>tops[nearest(p)[1]]),o.width,o.name+' kallas',land,ground,o===main))
  }
  console.log(town,n,'bridges over water')
}
const about=['B1606: decks of the bridges over water in towns past Tallinn (tools/fetch-bridge-decks.mjs), in the grades.json format; server/geo.mjs adds them to the measured lines.',
  'water is the river level and banks the ground at the two ends (EH2000, from dtm-1); clear is how far the deck stands over the water at its lowest wet point. A line with water: true never stands on a wall (piers.js): the river flows under it.']
writeFileSync(out,JSON.stringify({about,fixes},null,1).replace(/\[\n\s+([-\d.]+),\n\s+([-\d.]+)(?:,\n\s+([-\d.]+))?\n\s+\]/g,(_,a,b,c)=>'['+a+','+b+(c!==undefined?','+c:'')+']')+'\n')
process.exit(0)
