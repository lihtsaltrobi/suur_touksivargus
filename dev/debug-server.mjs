// Debug tools (DEBUG=1 only): the lists the client's debug panel steps through. Built once from the
// archived street tiles on the first request (about 2 s), then kept. Pure parts are exported for tests.
import {appendFile,mkdir,readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {archiveTiles,venues,tileOrigin,fuelStations,landmarks,gradeTiles} from '../server/geo.mjs'
import {readFileSync} from 'node:fs'
import {spots as landmarkSpots} from '../public/landmark-rules.js'
import {fuelChains} from '../public/parody-names.js'
import {bit} from '../public/fuel.js'
export {tileOrigin}

// B1674: the headers the live page has from its proxy (deploy/Caddyfile), read from there and nowhere else, so that a DEBUG
// server's page is under the same Content-Security-Policy: what it forbids (code made from text, inline scripts) used to fail
// on the live page only. The live address becomes that of the request.
export function liveHeaders(caddyfile){
  const site=/^\s*([\w.-]+)\s*\{/.exec(caddyfile)?.[1],block=/\bheader\s*\{([^}]*)\}/.exec(caddyfile)?.[1]
  const rows=[...(block??'').matchAll(/^[ \t]*([A-Z][\w-]*)[ \t]+(?:"([^"]*)"|(\S+))[ \t]*\r?$/gm)].map(m=>[m[1],m[2]??m[3]])
  if(!site||!rows.some(([n])=>n==='Content-Security-Policy'))throw Error('deploy/Caddyfile: no Content-Security-Policy in its header block')
  return {site,rows}
}
export function headersAt({site,rows},host){
  const at=/^[\w.:[\]-]{1,100}$/.test(host||'')?host:'localhost'
  // The page talks to the socket of its own address, without TLS here (or with it, behind a tunnel).
  return rows.map(([name,value])=>[name,value.replaceAll('wss://'+site,`ws://${at} wss://${at}`).replaceAll(site,at)])
}
const live=liveHeaders(readFileSync(new URL('../deploy/Caddyfile',import.meta.url),'utf8'))
export function likeLive(req,res){for(const [name,value] of headersAt(live,req.headers.host))res.setHeader(name,value)}

const r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100
// The game's heading for a walk along (dx,dz): the camera looks down -z turned by a (view.js).
export const heading=(dx,dz)=>Math.atan2(-dx,-dz)
const key=line=>[line[0],line.at(-1)].map(q=>q.map(Math.round).join(':')).sort().join('|')+'|'+line.length
const length=line=>line.reduce((s,q,i)=>i?s+Math.hypot(q[0]-line[i-1][0],q[1]-line[i-1][1]):0,0)
// The point at distance d along a line, with the direction of its segment.
function along(line,d){
  for(let i=1;i<line.length;i++){
    const [ax,az]=line[i-1],[bx,bz]=line[i],l=Math.hypot(bx-ax,bz-az)
    if(d<=l||i===line.length-1){const f=l?Math.min(1,d/l):0;return {x:ax+(bx-ax)*f,z:az+(bz-az)*f,dx:(bx-ax)/(l||1),dz:(bz-az)/(l||1)}}
    d-=l
  }
  return {x:line[0][0],z:line[0][1],dx:0,dz:1}
}
function near(ways,x,z,most=60){
  let best=most,name=''
  for(const w of ways)if(w.name&&!w.bridge)for(const q of w.line){const d=Math.hypot(q[0]-x,q[1]-z);if(d<best){best=d;name=w.name}}
  return name
}
// Greedy nearest-neighbour order from (x,z), so next/previous steps to a neighbour.
export function chain(items,x=0,z=0){
  const left=items.slice(),out=[]
  while(left.length){
    let k=0,best=Infinity
    for(let i=0;i<left.length;i++){const d=(left[i][1]-x)**2+(left[i][2]-z)**2;if(d<best){best=d;k=i}}
    const [q]=left.splice(k,1);out.push(q);x=q[1];z=q[2]
  }
  return out
}
// Bridge pieces (one per tile, often cut) joined where their ends meet and they share a name.
export function bridges(pieces){
  const root=new Map(),find=k=>{while(root.get(k)!==k)k=root.get(k);return k}
  const end=(b,q)=>b.name+'@'+q.map(v=>Math.round(v/2)).join(':')
  pieces.forEach((b,i)=>{
    root.set(i,i)
    for(const q of [b.line[0],b.line.at(-1)]){const e=end(b,q);if(!root.has(e))root.set(e,e);root.set(find(e),find(i))}
  })
  const groups=new Map()
  pieces.forEach((b,i)=>{const g=find(i);if(!groups.has(g))groups.set(g,[]);groups.get(g).push(b)})
  return [...groups.values()].map(g=>{
    const main=g.reduce((a,b)=>length(b.line)>length(a.line)?b:a),total=g.reduce((s,b)=>s+length(b.line),0)
    const m=along(main.line,length(main.line)/2),label=main.name||g.find(b=>b.near)?.near
    const kind=main.width<=2?'kergsild':'sild'
    return [(label||'nimetu')+' · '+kind+' '+Math.round(total)+' m',r1(m.x),r1(m.z),r2(heading(m.dx,m.dz))]
  })
}
// Points every `step` metres beside each named main road, off the carriageway, facing along it.
export function edges(roads,step=200){
  const out=[]
  for(const [name,lines] of roads){
    const points=[]
    for(const {line,width} of lines){
      const l=length(line)
      for(let d=step/2;d<l;d+=step){
        const q=along(line,d),off=width/2+1.5,x=q.x+q.dz*off,z=q.z-q.dx*off
        if(!points.some(p=>Math.hypot(p[1]-x,p[2]-z)<step/2))points.push([name,r1(x),r1(z),r2(heading(q.dx,q.dz))])
      }
    }
    // Start at the point farthest from the middle, so stepping walks the road from one end.
    const cx=points.reduce((s,p)=>s+p[1],0)/points.length,cz=points.reduce((s,p)=>s+p[2],0)/points.length
    const first=points.reduce((a,p)=>Math.hypot(p[1]-cx,p[2]-cz)>Math.hypot(a[1]-cx,a[2]-cz)?p:a,points[0])
    if(first)chain(points,first[1],first[2]).forEach((p,i,all)=>out.push([p[0]+' · '+(i+1)+'/'+all.length,p[1],p[2],p[3]]))
  }
  return out
}
// B1405: petrol stations, seen from 30 m out on the side away from the shop, a little askew so the
// canopy's end shows too. Labels carry the made-up chain, the street and what the forecourt has.
export function stations(rows,street=()=>''){
  return rows.map(row=>{
    const [x,z,a,,,look]=row
    const shop=look.shop,c=Math.cos(a),s=Math.sin(a)
    let dx=s,dz=c
    if(shop?(shop.x-x)*dx+(shop.z-z)*dz>0:false){dx=-dx;dz=-dz}
    const t=.45,vx=dx*Math.cos(t)-dz*Math.sin(t),vz=dx*Math.sin(t)+dz*Math.cos(t),d=(look.canopy?.[0]||14)/2+24
    const has=Object.entries({pesula:bit.wash,LPG:bit.lpg,CNG:bit.cng,õhk:bit.air,'24h':bit.allDay,veokid:bit.hgv,automaat:bit.noShop}).filter(([,b])=>look.flags&b).map(([k])=>k)
    const name=(fuelChains[look.chain]||fuelChains['']).name
    return [[name,street(row),look.canopy?'katus':'',look.shop?'pood':'',...has].filter(Boolean).join(' · '),r1(x+vx*d),r1(z+vz*d),r2(heading(-vx,-vz))]
  })
}
// B1416: the measured crossings of server/grades.json, seen from the side of the middle of their longest
// line, labelled with the id and the place up to its coordinates, so a search finds either.
export function crossings(fixes){
  const lines=[...new Set([...gradeTiles(fixes).values()].flat())]
  return fixes.map(fix=>{
    const own=lines.filter(g=>g.id===fix.id&&g.line)
    if(!own.length)return null
    const main=own.reduce((a,b)=>length(b.line)>length(a.line)?b:a),m=along(main.line,length(main.line)/2)
    const kinds=[...new Set(own.map(g=>g.kind))].join('+')
    return [fix.id+' · '+fix.place.split(' (')[0]+' · '+kinds,r1(m.x),r1(m.z),r2(heading(m.dx,m.dz))]
  }).filter(Boolean)
}
// Landmarks carry their OSM or EHR id in the label, so the search finds a building by id (B1416).
export const landmarkRows=list=>landmarkSpots(list).map((row,k)=>[row[0]+' · '+list[k].id+(list[k].ehr?' · ehr:'+list[k].ehr:''),...row.slice(1)])
let built
export function spots(){
  return built??=(async()=>{
    const seen=new Set(),pieces=[],roads=new Map(),houses=new Map(),streets=new Map()
    for await (const [i,j,tile] of archiveTiles()){
      const ways=tile.ways||[]
      for(const f of fuelStations)if(Math.round(f[0]/300)===i&&Math.round(f[1]/300)===j)streets.set(f,near(ways,f[0],f[1],120))
      for(const w of ways){
        if(w.line.length<2||seen.has(key(w.line)))continue
        seen.add(key(w.line))
        if(w.bridge){const m=along(w.line,length(w.line)/2);pieces.push({...w,name:w.name||'',near:w.name?'':near(ways,m.x,m.z)})}
        else if(w.name&&w.width>=7&&!w.passage){if(!roads.has(w.name))roads.set(w.name,[]);roads.get(w.name).push(w)}
      }
      for(const b of tile.blocks||[]){
        if(!(b.h>=30))continue
        const ring=b.line,x=ring.reduce((s,q)=>s+q[0],0)/ring.length,z=ring.reduce((s,q)=>s+q[1],0)/ring.length,k=Math.round(x)+':'+Math.round(z)
        if(!houses.has(k))houses.set(k,[(near(ways,x,z,120)||'hoone')+' · '+Math.round(b.h)+' m',r1(x),r1(z),0])
      }
    }
    const tall=[...houses.values()].sort((a,b)=>parseFloat(b[0].split(' · ')[1])-parseFloat(a[0].split(' · ')[1])).slice(0,400)
    const places=[...new Map([...venues.values()].map(q=>[q.name+Math.round(q.x/50)+Math.round(q.z/50),[q.name,r1(q.x),r1(q.z),0]])).values()]
    const all=bridges(pieces)
    return JSON.stringify({bridges:chain(all.filter(b=>!b[0].includes('kergsild'))),footbridges:chain(all.filter(b=>b[0].includes('kergsild'))),buildings:chain(tall),landmarks:landmarkRows(landmarks),grades:chain(crossings(JSON.parse(readFileSync(new URL('../server/grades.json',import.meta.url))).fixes)),places:chain(places),fuel:chain(stations(fuelStations,f=>streets.get(f)||'')),roads:edges([...roads].sort(([a],[b])=>a.localeCompare(b,'et')))})
  })()
}
// Findings: .debug/notes.jsonl (one JSON a line) and .debug/shots/<n>.png beside it, both gitignored.
const dir=process.env.DEBUG_DIR?pathToFileURL(process.env.DEBUG_DIR.replace(/\/?$/,'/')):new URL('../.debug/',import.meta.url)
export async function notes(){
  try{return (await readFile(new URL('notes.jsonl',dir),'utf8')).split('\n').filter(Boolean).map(l=>JSON.parse(l))}catch{return []}
}
export async function note(body){
  const {text='',category='',at='',source=null,shot=''}=JSON.parse(body)
  const n=(await notes()).length+1,png=/^data:image\/png;base64,/.test(shot)?Buffer.from(shot.split(',')[1],'base64'):null
  await mkdir(new URL('shots/',dir),{recursive:true})
  if(png)await writeFile(new URL('shots/'+n+'.png',dir),png)
  const row={n,time:new Date().toISOString(),text:String(text).slice(0,2000),category:String(category).slice(0,40),at:String(at).slice(0,300),source,shot:png?'.debug/shots/'+n+'.png':''}
  await appendFile(new URL('notes.jsonl',dir),JSON.stringify(row)+'\n')
  return row
}
