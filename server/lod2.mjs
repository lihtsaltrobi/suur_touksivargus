// B1548: the LoD2 houses (real outlines, heights and roof steps) of any municipality, not only Tallinn's. Maa- ja
// Ruumiamet publishes them as one CityGML zip per municipality; the first tile asked for in one fetches its zip
// (Tartu linn 12 MB), indexes it in a worker thread so the game loop keeps running (about 10 s for Tartu), and keeps
// every tile of it in the disk cache beside the elevation grids. Later tiles, and later server starts, read one row.
// B1791: v3 of the tables, with the houses that reach in from the tiles around (land.mjs reaches()). B2262: v4, with what a countryside house
// is and its low eaves (land.mjs indexBuildings()); Tallinn's houses are as they were, so its rows are taken over from v3, and a
// municipality that cannot be fetched again keeps showing what v3 has.
import {withoutStations} from './ski-stations.mjs'
import {believable} from './village-houses.mjs' // B2276
import {countryside,placeAt} from './settled.mjs'
import {readFileSync} from 'node:fs'
import {Worker} from 'node:worker_threads'
import {DatabaseSync} from 'node:sqlite'

const {areas}=JSON.parse(readFileSync(new URL('./lod2-areas.json',import.meta.url)))

// Whether x,z is inside a ring of flat [x0,z0,x1,z1,…] game metres.
export function inRing(r,x,z){
  let inside=false
  for(let k=0,m=r.length-2;k<r.length;m=k,k+=2){
    const [a,b,c,d]=[r[k],r[k+1],r[m],r[m+1]]
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside
  }
  return inside
}
// The municipalities a 300 m tile touches, the smaller first (a town before the parish round it).
export function areasAt(i,j,list=areas){
  const x=i*300,z=j*300,h=150
  const probe=[[x,z],[x-h,z-h],[x+h,z-h],[x-h,z+h],[x+h,z+h]]
  return list.filter(a=>a.box[0]<=x+h&&a.box[2]>=x-h&&a.box[1]<=z+h&&a.box[3]>=z-h&&a.rings.some(r=>
    probe.some(p=>inRing(r,...p))||r.some((v,k)=>k%2===0&&Math.abs(v-x)<=h&&Math.abs(r[k+1]-z)<=h))).map(a=>a.zip)
}
// The blocks of one tile from the municipalities it touches: the houses of the second one renumber their steps so
// two houses never share one (city.js joins the steps of one number).
export function mergeAreas(lists){
  const out=[]
  lists.forEach((blocks,n)=>{for(const b of blocks||[])out.push(n&&b.step?{...b,step:b.step+n*100000}:b)})
  return out
}

let db,read,write,mark,isDone,had
export function useLod2Cache(path=':memory:'){
  try{
    db?.close()
    db=new DatabaseSync(path)
    db.exec(`PRAGMA busy_timeout=200;
      CREATE TABLE IF NOT EXISTS lod2_v3(tile TEXT PRIMARY KEY, blocks TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS lod2_areas_v3(zip TEXT PRIMARY KEY, at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS lod2_v4(tile TEXT PRIMARY KEY, blocks TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS lod2_areas_v4(zip TEXT PRIMARY KEY, at TEXT NOT NULL)`)
    if(!db.prepare("SELECT 1 FROM lod2_areas_v4 WHERE zip='Tallinn'").get()&&db.prepare("SELECT 1 FROM lod2_areas_v3 WHERE zip='Tallinn'").get())
      db.exec(`BEGIN;INSERT OR IGNORE INTO lod2_v4 SELECT * FROM lod2_v3 WHERE tile>='Tallinn|' AND tile<'Tallinn}';
        INSERT INTO lod2_areas_v4 SELECT * FROM lod2_areas_v3 WHERE zip='Tallinn';COMMIT`)
    const old=db.prepare('SELECT blocks FROM lod2_v3 WHERE tile=?'),now=db.prepare('SELECT blocks FROM lod2_v4 WHERE tile=?')
    read={get:key=>now.get(key)||(isDone.get(key.slice(0,key.indexOf('|')))?undefined:old.get(key))}
    write=db.prepare('INSERT OR REPLACE INTO lod2_v4(tile,blocks) VALUES(?,?)')
    mark=db.prepare('INSERT OR REPLACE INTO lod2_areas_v4(zip,at) VALUES(?,?)')
    isDone=db.prepare('SELECT at FROM lod2_areas_v4 WHERE zip=?');had=db.prepare('SELECT at FROM lod2_areas_v3 WHERE zip=?')
  }catch{db=null;console.warn('LoD2 disk cache unavailable')}
}
export function closeLod2Cache(){try{db?.close()}catch{};db=null}

const url=zip=>'https://geoportaal.maaruum.ee/index.php?andmetyyp=hooned_lod2&dl=1&f=hooned_lod2-'+encodeURIComponent(zip)+'-citygml.zip&lang_id=2&page_id=837&plugin_act=otsing'
// The zip indexed off the main thread: [tile key, blocks JSON] pairs.
function indexInWorker(buf,E,N){
  return new Promise((resolve,reject)=>{
    const w=new Worker(new URL('./lod2-worker.mjs',import.meta.url),{workerData:{buf,E,N},transferList:[buf],resourceLimits:{maxOldGenerationSizeMb:1536}})
    w.once('message',resolve);w.once('error',reject)
    w.once('exit',code=>reject(Error('LoD2 worker exited '+code)))
  })
}
const pending=new Map(),failed=new Map()
let queue=Promise.resolve()
// One municipality at a time: each indexing takes a few hundred MB for a moment.
function ensure(zip,E,N,get){
  if(isDone?.get(zip))return Promise.resolve(true)
  if(failed.get(zip)>Date.now())return Promise.resolve(!!had?.get(zip))
  if(!pending.has(zip)){
    const job=queue.catch(()=>{}).then(async()=>{
      if(isDone?.get(zip))return true
      const t0=performance.now()
      const buf=await (await get(url(zip),120000)).arrayBuffer()
      const pairs=await indexInWorker(buf,E,N)
      if(!db)useLod2Cache()
      db.exec('BEGIN')
      try{for(const [key,json] of pairs)write.run(zip+'|'+key,json);mark.run(zip,new Date().toISOString());db.exec('COMMIT')}
      catch(e){db.exec('ROLLBACK');throw e}
      console.log(JSON.stringify({ts:new Date().toISOString(),level:'info',event:'lod2-area',zip,tiles:pairs.length,ms:Math.round(performance.now()-t0)}))
      return true
    }).catch(e=>{
      failed.set(zip,Date.now()+120000)
      console.warn(JSON.stringify({ts:new Date().toISOString(),level:'warn',event:'lod2-area-failed',zip,reason:String(e?.message||e).slice(0,120)}))
      return !!had?.get(zip)
    }).finally(()=>pending.delete(zip))
    queue=job
    pending.set(zip,job)
  }
  return pending.get(zip)
}
// B2031: an outline without the points it does not need: the model says a ring's first corner twice and puts points in the middle
// of straight walls, and a house whose plan is a rectangle got no gable for that. Its first corner stays (the house's look and
// place go by it), and a house of steps keeps its edges, since they are counted (cover).
export function tidy(b){
  if(b.cover||b.step||!(b.line?.length>4))return b
  const line=ring(b.line);if(line===b.line&&!b.holes)return b
  return {...b,line,...b.holes&&{holes:b.holes.map(ring)}}
}
function ring(l){
  const p=l.slice(0,-1).filter((q,k,a)=>!k||Math.hypot(q[0]-a[k-1][0],q[1]-a[k-1][1])>.03)
  while(p.length>1&&Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<=.03)p.pop()
  for(let k=1;k<p.length&&p.length>3;k++){
    const a=p[k-1],b=p[k],c=p[(k+1)%p.length],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),f=((b[0]-a[0])*dx+(b[1]-a[1])*dz)/(len*len||1)
    if(len>.1&&f>0&&f<1&&Math.abs((b[0]-a[0])*dz-(b[1]-a[1])*dx)/len<.06)p.splice(k--,1)
  }
  return p.length<3?l:p.length===l.length-1?l:[...p,[...p[0]]]
}
// The LoD2 blocks of a tile outside Tallinn, or null (no municipality, not fetched yet and failing, offline).
export async function lod2Elsewhere(i,j,E,N,get){
  const zips=areasAt(i,j)
  if(!zips.length)return null
  if(!db)useLod2Cache()
  const ok=await Promise.all(zips.map(z=>ensure(z,E,N,get)))
  if(!ok.some(Boolean))return null
  const lists=zips.map((z,n)=>ok[n]?rowOf(z,i,j)||[]:[])
  const blocks=withoutStations(i,j,mergeAreas(lists)) // B1888: no lift house where the game's ski lift stands
  return blocks.length?believable(blocks.map(tidy),(x,z)=>countryside(x,z)?placeAt(x,z).kind:null):null
}
// B2005: one tile of one municipality as it was indexed, or null.
export async function lod2Tile(zip,i,j,E,N,get){
  if(!db)useLod2Cache()
  if(!await ensure(zip,E,N,get))return null
  return rowOf(zip,i,j)
}
// B2009: a house that reaches in from another tile is a bare outline in the table (land.mjs reaches()): its height (top) and
// courtyards come from the row of the tile that has it, for what must keep out of it (public/next-door.js).
function rowOf(zip,i,j){
  const row=read.get(zip+'|'+i+','+j);if(!row)return null
  const blocks=JSON.parse(row.blocks),rows=new Map(),same=(a,b)=>a.length===b.length&&a[0][0]===b[0][0]&&a[0][1]===b[0][1]&&a[1][0]===b[1][0]&&a[1][1]===b[1][1]
  const home=(u,v)=>{const k=u+','+v;if(!rows.has(k)){const r=read.get(zip+'|'+k);rows.set(k,r?JSON.parse(r.blocks).filter(b=>!b.beyond):[])}return rows.get(k)}
  return blocks.map(b=>{
    if(!b.beyond)return b
    const [u,v]=b.line[0].map(x=>Math.round(x/300));let own=home(u,v).find(o=>same(o.line,b.line))
    // The steps of one house are all in the tile of the first of them.
    for(let p=-1;p<=1&&!own;p++)for(let q=-1;q<=1&&!own;q++)own=home(u+p,v+q).find(o=>same(o.line,b.line))
    return own?{...b,top:own.h,...own.holes&&{holes:own.holes},...own.step&&{step:own.step}}:b
  })
}
