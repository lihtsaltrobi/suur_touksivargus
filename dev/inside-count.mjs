// B2009: how many parked cars and street things (signs, stop posts, shelters, benches, bins, lamps …) stand inside a
// house, over many tiles: each tile's car parks and streets are built with the page's own code (car-parks.js,
// road-art.js) on a canvas that draws nothing, then every car and thing is looked for in the houses of the tile and of
// the eight round it. Plain node, no browser.
// node dev/inside-count.mjs [--box i0,i1,j0,j1 | --tiles i,j;i,j] [--db file (an ELEVATION_DB with the Land Board's
// houses; else the bundled map's)] [--root other checkout, for before] [--json out.json] [--deep .3 (metres)]
// Run it as heavy-run node dev/inside-count.mjs: boxes of 60 tiles one after another, each in a process of its own, so
// the memory of one is free again before the next. Without tiles: every tile of Tallinn's municipality (server/lod2-areas.json)
import {pathToFileURL} from 'node:url'
import {writeFileSync,readFileSync,mkdirSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {fakeCanvas} from '../tests/helpers/canvas.mjs'
globalThis.localStorage??={getItem:k=>k==='season'?'summer':null}
process.env.OFFLINE??='1'
const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv[i+1]}
const root=opt('root',new URL('..',import.meta.url).pathname).replace(/\/$/,''),page=f=>import(pathToFileURL(root+'/public/'+f)),server=f=>import(pathToFileURL(root+'/server/'+f))
const deep=+opt('deep',.3),BOX=60
const {areasAt}=await server('lod2.mjs')
const grid=([i0,i1,j0,j1])=>Array.from({length:(i1-i0+1)*(j1-j0+1)},(_,k)=>[i0+Math.floor(k/(j1-j0+1)),j0+k%(j1-j0+1)])
const list=opt('tiles')?opt('tiles').split(';').map(s=>s.split(',').map(Number)):opt('box')?grid(opt('box').split(',').map(Number)):grid([-40,55,-40,45]).filter(([i,j])=>areasAt(i,j).includes('Tallinn'))
const report=r=>{
  console.log(root,opt('db')?'Land Board houses':'bundled houses','·',r.tiles,'tiles,',r.failed,'failed')
  console.table(Object.fromEntries(Object.keys(r.total).sort().map(k=>[k,{all:r.total[k],inside:r.inside.filter(e=>e[0]===k).length}])))
  console.log('in a house of the tile itself',r.inside.filter(e=>e[3]==='own').length,'· of the tile next to it',r.inside.filter(e=>e[3]==='next').length)
  const by=new Map();for(const [kind,,,,,h] of r.inside){const w=by.get(h)||{n:0,kinds:{}};w.n++;w.kinds[kind]=(w.kinds[kind]||0)+1;by.set(h,w)}
  for(const [h,w] of [...by].sort((a,b)=>b[1].n-a[1].n).slice(0,+opt('top',14)))console.log(String(w.n).padStart(4),h,JSON.stringify(w.kinds))
  if(r.ms.length)console.log('the houses next door: mean',(r.ms.reduce((a,b)=>a+b,0)/r.ms.length).toFixed(2),'ms a tile, most',Math.max(...r.ms).toFixed(1))
  if(opt('json'))writeFileSync(opt('json'),JSON.stringify(r))
}
if(list.length>BOX){
  const dir=new URL('../.debug/',import.meta.url);mkdirSync(dir,{recursive:true})
  const parts=[]
  for(let k=0;k*BOX<list.length;k++)parts.push(await new Promise((ok,no)=>{
    const out=fileURLToPath(new URL('inside-'+process.pid+'-'+k+'.json',dir)),part=list.slice(k*BOX,(k+1)*BOX)
    spawn(process.execPath,[fileURLToPath(import.meta.url),'--root',root,'--deep',deep,...opt('db')?['--db',opt('db')]:[],'--tiles',part.map(q=>q.join()).join(';'),'--json',out],{stdio:['ignore','ignore','inherit']}).on('exit',c=>c?no(Error('part '+k+' exited '+c)):ok(JSON.parse(readFileSync(out))))
  }))
  const r={tiles:0,failed:0,total:{},inside:[],places:[],ms:[]}
  for(const q of parts)if(q){r.tiles+=q.tiles;r.failed+=q.failed;for(const k in q.total)r.total[k]=(r.total[k]||0)+q.total[k];for(const k of ['inside','places','ms'])for(const e of q[k])r[k].push(e)}
  report(r);process.exit(0)
}
const {data}=await server('geo.mjs')
if(opt('db')){(await server('lod2.mjs')).useLod2Cache(opt('db'))}
const {T,group}=await page('art.js'),{roads}=await page('road-art.js'),{carParks}=await page('car-parks.js'),{joinStreets}=await page('tile-prep-rules.js')
const {mergeBlocks,dropped}=await page('city.js'),{planOf}=await page('underpass-rules.js'),{marks}=await page('landmark.js'),{owner}=await page('landmark-rules.js')
const {inside,distance}=await page('shapes.js'),{finish,begin}=await page('build-steps.js'),{homeOf}=await page('depot-rules.js'),{shelterLots}=await page('service-places.js')
const next=await page('next-door.js').catch(()=>null),open=(await page('parking-house-rules.js').catch(()=>({}))).openHouse // B2009's, not in an older checkout
globalThis.document=fakeCanvas() // after the modules: some ask at the start whether there is a page

const box=line=>{const X=line.map(p=>p[0]),Z=line.map(p=>p[1]);return {minX:Math.min(...X),maxX:Math.max(...X),minZ:Math.min(...Z),maxZ:Math.max(...Z)}}
const raws=new Map()
// The tile's data, its houses as city.js has them and as solids.
function tile(i,j){
  const key=i+','+j
  if(!raws.has(key))raws.set(key,(async()=>{
    const raw=await data('tile',i,j);if(!raw?.ways)return null
    const houses=opt('db')?await data('houses',i,j).catch(()=>null):null
    const t={...raw,...joinStreets([...raw.ways,...raw.reach||[]],raw.ways.length,raw.beyond,[i*300,j*300]),x:i*300,z:j*300,height:()=>0}
    Object.assign(t,{g:group(new T.Group()),dynamic:new T.Group(),solids:[],covers:[],props:[],things:[],lamps:[],rides:[],traffic:[],cars:[],walkers:[],animals:[],pumps:[],forecourts:[],
      keep:[],benches:[],standing:[],decked:[],bays:[],platforms:[],plates:[],lots:[],lotTrees:[],grades:[],fuel:raw.fuel||[],marks:marks(raw),depots:raw.depots?.map(homeOf)||[],
      names:(raw.labels||[]).filter(r=>r.length===4),addresses:(raw.labels||[]).filter(r=>r.length===6),sources:{tile:raw.blocks,houses,over:raw.over}})
    for(const k of ['details','stops','rails','trams','places','areas','signs','crossings','sea','ponds'])t[k]??=[]
    const streets=t.ways.filter(w=>w.passage===false),t0=performance.now()
    t.blocks=shelterLots(mergeBlocks(raw.blocks,houses)||[],t.x,t.z)
    t.under=planOf(t.blocks,[...t.ways,...t.reach||[]])
    t.openParks=[]
    for(const b of t.blocks)if(dropped(t,b,streets)){if(open&&open(t,b)&&!dropped(t,b,streets,true))t.openParks.push(b)}else{const gaps=t.under.over.get(b.line);t.solids.push({line:b.line,holes:b.holes,h:b.h,...box(b.line),...gaps&&{gaps:gaps.map(g=>({line:g.line,half:g.half-.12}))}})}
    for(const e of t.marks)if(owner(e.middle).join()===t.x+','+t.z)t.solids.push({line:e.outline,h:e.h,...box(e.outline),mark:e.id,...e.shape?.gaps&&{gaps:e.shape.gaps.map(g=>({line:g.line.map(p=>p),half:g.half}))}})
    t.standHouses=[...t.solids]
    return t
  })())
  return raws.get(key)
}
const total={},every=[],places=[],ms=[];let tiles=0,failed=0
for(const [i,j] of list){
  const t=await tile(i,j);if(!t)continue
  const near=[];for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)near.push(...(await tile(i+u,j+v))?.standHouses||[])
  tiles++
  try{
    begin()
    let beside=[];if(next){const t1=performance.now();beside=next.nextDoor(t,mergeBlocks,dropped);ms.push(performance.now()-t1)}
    next?.join(t,beside);finish(carParks(t));finish(roads(t,()=>0,new Set(),new Map(),null,{}))
    if(next)next.part(t)
  }catch(e){failed++;if(failed<4)console.log('tile',i,j,'failed:',e.stack.split('\n').slice(0,3).join(' '))}
  const all=[...new Set([...t.standing,...t.bays||[]])].map(q=>['car',q]).concat(t.things.map(q=>[q.kind,q]))
  for(const [kind,q] of all){
    total[kind]=(total[kind]||0)+1
    const h=near.find(b=>inside(b,q.x,q.z,0)&&distance(b.line,q.x,q.z)>deep);if(!h)continue
    every.push([kind,+q.x.toFixed(1),+q.z.toFixed(1),t.standHouses.includes(h)?'own':'next',+distance(h.line,q.x,q.z).toFixed(1),((h.minX+h.maxX)/2).toFixed(0)+','+((h.minZ+h.maxZ)/2).toFixed(0)+' h '+(+h.h).toFixed(1)+' '+(h.maxX-h.minX).toFixed(0)+'x'+(h.maxZ-h.minZ).toFixed(0)+(h.mark?' '+h.mark:'')])
  }
  places.push(...all.map(([k,q])=>[k,+q.x.toFixed(1),+q.z.toFixed(1)]))
  t.g=t.dynamic=null
  for(const key of raws.keys())if(+key.split(',')[0]<i-1)raws.delete(key)
}
report({tiles,failed,total,inside:every,places,ms})
process.exit(0)
