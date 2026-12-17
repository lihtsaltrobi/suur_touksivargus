// B1039: the Kiirtigu coach between Tallinn and Tartu bus stations (a made-up company), built once
// offline into server/coach.json. The way is the fastest one over the national main roads
// (server/country.json.gz, so Tallinn–Tartu mnt, E263), matched onto the streets the game draws
// (tools/snap-route.mjs), with the last stretch to each station's bays over the city streets.
// node tools/build-coach.mjs [--svg out.svg]
process.env.OFFLINE='1'
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {project} from '../public/projection.js'
import {route,nearest,point,timetable} from '../public/transit.js'
import {streetGraph,snap,near} from './snap-route.mjs'
const {data}=await import('../server/geo.mjs')

const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const unpack=flat=>{const line=[];let x=0,z=0;for(let i=0;i<flat.length;i+=2)line.push([x+=flat[i],z+=flat[i+1]]);return line}
// The bays: where the coach stands at each station, on the station's own yard road. In Tallinn bay 9
// (B1083, public/busstation-rules.js): it leaves over the yard roads and Odra, clear of the houses.
const tallinn=project([24.77365,59.42727]),tartu=project([26.73215,58.37822])
// Intermediate stops by the highway, named after the place; each lands on the nearest point of the way.
// Ülemiste and Lõunakeskus (by Riia ring) are the city stops at the bus stops of those names.
const calls=[['Ülemiste',3358,1692],['Kose',25.1530,59.1885],['Ardu',25.3625,59.0790],['Mäo',25.6070,58.9055],
  ['Põltsamaa',26.0130,58.6620],['Puurmani',26.2880,58.5600],['Lõunakeskus',115437,117365]].map(([name,u,v])=>({name,q:u>100?[u,v]:project([u,v])}))
// Highway legs at 79 km/h, the streets in town slower; a few minutes to board at the start.
const fast=22,town=11

// The national roads as a directed graph between their junctions; trunk roads are preferred.
const nation=JSON.parse(gunzipSync(readFileSync(new URL('../server/country.json.gz',import.meta.url))))
const cost=[1,1.2,1.8,2.4]
const out=new Map(),at=new Map()
for(const r of nation.roads){
  if(r[0]===4)continue
  const line=unpack(r.slice(4)),len=line.reduce((s,p,i)=>i?s+gap(line[i-1],p):0,0),w=len*cost[r[0]]
  at.set(r[2],line[0]);at.set(r[3],line.at(-1))
  const add=(a,b,l)=>{if(!out.has(a))out.set(a,[]);out.get(a).push([b,w,l])}
  add(r[2],r[3],line)
  if(!r[1])add(r[3],r[2],line.slice().reverse())
}
function heap(){
  const h=[]
  return {get size(){return h.length},push(c,v){h.push([c,v]);let i=h.length-1;while(i){const u=i-1>>1;if(h[u][0]<=h[i][0])break;[h[u],h[i]]=[h[i],h[u]];i=u}},
    pop(){const top=h[0],last=h.pop();if(h.length){h[0]=last;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<h.length&&h[l][0]<h[m][0])m=l;if(r<h.length&&h[r][0]<h[m][0])m=r;if(m===i)break;[h[m],h[i]]=[h[i],h[m]];i=m}}return top}}
}
// Dijkstra over any graph given its neighbours [next, cost, payload]; the payloads along the way.
function dijkstra(start,goal,next){
  const dist=new Map([[start,0]]),from=new Map(),h=heap()
  h.push(0,start)
  while(h.size){
    const [d,n]=h.pop()
    if(n===goal)break
    if(d>dist.get(n))continue
    for(const [m,c,load] of next(n)){const v=d+c;if(v<(dist.get(m)??Infinity)){dist.set(m,v);from.set(m,[n,load]);h.push(v,m)}}
  }
  if(!from.has(goal))return null
  const way=[];for(let n=goal;n!==start;n=from.get(n)[0])way.unshift(from.get(n)[1])
  return way
}
const nearestJunction=(q,linked)=>[...at].filter(([id])=>linked(id)).sort((a,b)=>gap(a[1],q)-gap(b[1],q))[0][0]
const incoming=new Set([...out.values()].flat().map(e=>e[0]))
function countryWay(a,b){
  const way=dijkstra(nearestJunction(a,id=>out.has(id)),nearestJunction(b,id=>incoming.has(id)),n=>out.get(n)||[])
  const line=[]
  for(const l of way)line.push(...(line.length?l.slice(1):l))
  return line
}
// The city streets: tiles along the way and around both stations.
const tiles=new Set(),ways=[]
const cover=(line,r=1)=>{for(const [x,z] of line)for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++)tiles.add(Math.round(x/300+dx)+','+Math.round(z/300+dz))}
const there=countryWay(tallinn,tartu),back=countryWay(tartu,tallinn)
cover(there);cover(back);cover([tallinn,tartu],3)
console.log(tiles.size,'tiles')
for(const t of tiles){const [i,j]=t.split(',').map(Number),d=await data('tile',i,j);if(d)ways.push(...d.ways)}
const g=streetGraph(ways)
// A short drive between two street points over the city streets, wide streets first.
function streets(a,b){
  const s=near(g,a,40)[0],e=near(g,b,40)[0]
  if(!s||!e)throw Error('no street near '+(s?b:a))
  const goal={p:e.q},start={p:s.q}
  const next=n=>{
    if(n===start){const l=[[s.e.b,gap(s.q,s.e.b.p)]];if(s.e.two)l.push([s.e.a,gap(s.q,s.e.a.p)]);return l.map(([m,c])=>[m,c,m.p])}
    const list=n.out.map(([m,len,edge])=>[m,len*(edge.width<6?1.6:1),m.p])
    if(n===e.e.a)list.push([goal,gap(n.p,e.q),e.q]);if(e.e.two&&n===e.e.b)list.push([goal,gap(n.p,e.q),e.q])
    return list
  }
  return [s.q,...dijkstra(start,goal,next)]
}
// The way along the national roads matched onto the streets, joined to the bays about 1.5 km out.
function build(from,to,line){
  const on=snap(g,line)
  let run=0,i=0,j=on.length-1
  for(;i<on.length-1&&run<1500;i++)run+=gap(on[i],on[i+1])
  for(run=0;j>0&&run<1500;j--)run+=gap(on[j],on[j-1])
  const out=[...streets(from,on[i]),...on.slice(i+1,j),...streets(on[j],to)]
  return out.filter((p,k)=>!k||gap(p,out[k-1])>.3)
}
function simplify(line,tol=.7){
  if(line.length<3)return line
  const [a,b]=[line[0],line.at(-1)],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1
  let worst=0,k=0
  for(let i=1;i<line.length-1;i++){
    const d=len>.01?Math.abs((line[i][0]-a[0])*dz-(line[i][1]-a[1])*dx)/len:Math.hypot(line[i][0]-a[0],line[i][1]-a[1])
    if(d>worst){worst=d;k=i}
  }
  return worst<tol?[a,b]:[...simplify(line.slice(0,k+1),tol).slice(0,-1),...simplify(line.slice(k),tol)]
}
function pack(line){
  const out=[];let x=0,z=0
  for(const [u,v] of simplify(line)){const X=Math.round(u),Z=Math.round(v);if(out.length&&X===x&&Z===z)continue;out.push(X-x,Z-z);x=X;z=Z}
  return out
}
const headway=3600,board=240
function line(to,points,names){
  const flat=pack(points),r=route([8,'KT',to,flat,[]])
  // The first stop is a coach length in, so the whole coach stands on the yard road.
  const stops=[16],found=[]
  for(const c of names){const n=nearest(r,...c.q);found.push([c.name,Math.round(n.off)]);if(n.off>2500)throw Error(c.name+' is '+Math.round(n.off)+' m off');stops.push(Math.round(n.d))}
  stops.push(Math.round(r.length)-2)
  const order=stops.map((d,i)=>[d,i]).sort((a,b)=>a[0]-b[0])
  if(order.some(([,i],k)=>i!==k))throw Error('stops out of order towards '+to)
  const ends=['Tallinna bussijaam','Tartu bussijaam'],all=[ends[+(to==='Tallinn')],...names.map(c=>c.name),ends[+(to==='Tartu')]]
  // Town legs: between the bay and Ülemiste or Lõunakeskus.
  const tops=stops.slice(0,-1).map((d,i)=>i===0||i===stops.length-2?town:fast)
  const waits=stops.map((d,i)=>i===0?board:60)
  const o={names:all,tops,waits,headway,layover:60,fare:5,company:'Kiirtigu'}
  const t=timetable(Object.assign(route([8,'KT',to,flat,stops]),o))
  // Departures on the hour from Tallinn and on the half hour from Tartu, local time (UTC+2, whole hours).
  o.offset=((to==='Tartu'?0:1800)-board+headway)%headway
  console.log('→',to,Math.round(r.length/100)/10,'km',found.map(f=>f.join(' ')).join(', '),'· door to door',Math.round((t.arrive.at(-1)-board)/60),'min')
  return [8,'KT',to,flat,stops,o]
}
const callsBack=calls.slice().reverse()
const routes=[line('Tartu',build(tallinn,tartu,there),calls),line('Tallinn',build(tartu,tallinn,back),callsBack)]
// A pole at each stop on the right-hand side of travel; buses.js platforms() moves it to the kerb.
const stops=[]
for(const raw of routes){
  const r=route(raw),{names}=raw[5]
  r.stops.forEach((d,i)=>{
    const {x,z,dx,dz}=point(r,d)
    if(!stops.some(s=>Math.hypot(s[0]-x+dz*5,s[1]-z-dx*5)<15))stops.push([Math.round((x-dz*5)*10)/10,Math.round((z+dx*5)*10)/10,names[i],8,+(names[i]!=='Tallinna bussijaam')]) // the platform roof shelters bay 9
  })
}
const json={source:'Roads © OpenStreetMap contributors, ODbL 1.0 (server/country.json.gz and the city tiles). Kiirtigu is a made-up coach company.',date:nation.date,routes,stops}
writeFileSync(new URL('../server/coach.json',import.meta.url),JSON.stringify(json))
console.log(JSON.stringify(json).length,'bytes')
const svg=process.argv.indexOf('--svg')
if(svg>0){
  // A look at both ends: the streets in grey, the way there in red and back in blue.
  const parts=[]
  for(const [name,c] of [['Tallinn',tallinn],['Tartu',tartu]]){
    const box=1600,X=x=>(x-c[0]+box/2)/box*800,Y=z=>(z-c[1]+box/2)/box*800,inBox=p=>Math.abs(p[0]-c[0])<box&&Math.abs(p[1]-c[1])<box
    let s='<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" style="background:#fff"><text x="10" y="20">'+name+'</text>'
    for(const w of ways)if(w.width>=4&&w.line.some(inBox))s+='<polyline fill="none" stroke="#bbb" stroke-width="'+w.width/2+'" points="'+w.line.map(p=>X(p[0])+','+Y(p[1])).join(' ')+'"/>'
    for(const [k,raw] of routes.entries())s+='<polyline fill="none" stroke="'+(k?'#36c':'#d22')+'" stroke-width="1.5" points="'+unpack(raw[3]).filter(inBox).map(p=>X(p[0])+','+Y(p[1])).join(' ')+'"/>'
    s+='<circle cx="'+X(c[0])+'" cy="'+Y(c[1])+'" r="5" fill="green"/></svg>'
    parts.push(s)
  }
  writeFileSync(process.argv[svg+1],'<html><body style="display:flex">'+parts.join('')+'</body></html>')
}
process.exit(0)
