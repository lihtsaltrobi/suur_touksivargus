// Debug tools (DEBUG=1 only): the lists the client's debug panel steps through. Built once from the
// archived street tiles on the first request (about 2 s), then kept. Pure parts are exported for tests.
import {appendFile,mkdir,readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {archiveTiles,venues,tileOrigin} from '../server/geo.mjs'
export {tileOrigin}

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
let built
export function spots(){
  return built??=(async()=>{
    const seen=new Set(),pieces=[],roads=new Map(),houses=new Map()
    for await (const [,,tile] of archiveTiles()){
      const ways=tile.ways||[]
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
    return JSON.stringify({bridges:chain(all.filter(b=>!b[0].includes('kergsild'))),footbridges:chain(all.filter(b=>b[0].includes('kergsild'))),buildings:chain(tall),places:chain(places),roads:edges([...roads].sort(([a],[b])=>a.localeCompare(b,'et')))})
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
