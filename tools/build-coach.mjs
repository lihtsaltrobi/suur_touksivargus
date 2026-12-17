// B1039: the Kiirtigu coach between Tallinn and Tartu bus stations (a made-up company), built once
// offline into server/coach.json. The way is the fastest one over the national main roads
// (server/country.json.gz, so Tallinn–Tartu mnt, E263), matched onto the streets the game draws
// (tools/snap-route.mjs), with the last stretch to each station's bays over the city streets.
// B1404: the Rannakajakas coach Tallinn–Pärnu (also made up) the same way along Tallinn–Pärnu mnt, E67.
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
const pos=(u,v)=>Math.abs(u)>100?[u,v]:project([u,v])
// The bays: where the coach stands at each station, on the station's own yard road. In Tallinn Kiirtigu
// has bay 9 and Rannakajakas bay 8 (B1083, public/busstation-rules.js): both leave over the yard roads and
// Odra, clear of the houses. Pärnu bussijaam: the stop of that name on Pikk by the station house (OSM node
// 13041404743).
// Intermediate stops by the highway; each lands on the nearest point of the way. Kiirtigu's are named after
// the place, Ülemiste and Lõunakeskus (by Riia ring) are the city stops of those names. Rannakajakas calls at
// the real roadside stops on the E67 (OSM bus stops, © OpenStreetMap contributors, ODbL 1.0, 2026-12-17),
// Vana-Pääsküla is the Tallinn GTFS stop on Pärnu mnt by the city border. Vaimõisa is the stop mapped as Kangermaa in front of
// Puhvet 24h (B1403), Varbola the Varbola tee stop at the turn to the village, 0.4 km from its shop.
const lines=[
  {ref:'KT',company:'Kiirtigu',ends:[['Tallinna bussijaam','Tallinn',24.77365,59.42727],['Tartu bussijaam','Tartu',26.73215,58.37822]],
    calls:[['Ülemiste',3358,1692],['Kose',25.1530,59.1885],['Ardu',25.3625,59.0790],['Mäo',25.6070,58.9055],
      ['Põltsamaa',26.0130,58.6620],['Puurmani',26.2880,58.5600],['Lõunakeskus',115437,117365]],
    every:1800,leaves:[0,0]}, // B1392: on the hour and the half hour from both ends, as the real ones do by day
  {ref:'RK',company:'Rannakajakas',ends:[['Tallinna bussijaam','Tallinn',24.77356,59.42724],['Pärnu bussijaam','Pärnu',24.50505,58.38590]],
    calls:[['Vana-Pääsküla',-5798,9229],['Ääsmäe',24.49558,59.23966],['Haiba sild',24.47879,59.12675],['Varbola tee',24.44373,59.04717],
      ['Vaimõisa',24.46642,58.99158],['Orgita ristmik',24.45909,58.92331],['Konuvere',24.41259,58.81022],['Libatse',24.47313,58.65714],
      ['Pärnu-Jaagupi tee',24.51227,58.60803],['Are',24.55950,58.52393]],
    leaves:[2700,0]},
  // B1406: four more lines, also made up. The stops are those of the real coaches (the national timetable,
  // peatus.ee / Maa- ja Ruumiamet, 2026-12-17) that lie by the way; how often they go follows a real Friday: Narva 19
  // a day, Haapsalu 12, Rakvere 6, Viljandi 4. No two leave Tallinn within five minutes of each
  // other, and no two coaches meet in one place on the road or in the yard (tests/coach.test.mjs).
  {ref:'IT',company:'Idatuul',ends:[['Tallinna bussijaam','Tallinn',24.77346,59.42721],['Narva bussijaam','Narva',28.19747,59.36937]],
    calls:[['Kuusalu tee',25.43208,59.44744],['Viitna',26.00773,59.45637],['Haljala tee',26.27574,59.42203],['Rannu',26.84146,59.44010],['Varja',27.09510,59.40413],
      ['Kohtla-Järve',27.28121,59.40758],['Jõhvi',27.41695,59.35788],['Sillamäe',27.77339,59.39115]],leaves:[600,2400]},
  {ref:'VD',company:'Valge Daam',ends:[['Tallinna bussijaam','Tallinn',24.77334,59.42718],['Haapsalu bussijaam','Haapsalu',23.53317,58.93842]],
    calls:[['Vana-Pääsküla',-5798,9229],['Harutee',24.49045,59.24334],['Laitse tee',24.39767,59.19353],['Riisipere',24.30352,59.12304],['Turba',24.23263,59.08233],['Ellamaa',24.17418,59.04750],
      ['Risti',24.05883,58.99863],['Palivere',23.88685,58.97032],['Taebla',23.74340,58.95661],['Uuemõisa',23.57715,58.93943]],leaves:[1200,1800]},
  {ref:'SK',company:'Sarvekiir',ends:[['Tallinna bussijaam','Tallinn',24.77324,59.42714],['Rakvere bussijaam','Rakvere',26.36478,59.34653]],
    calls:[['Kuusalu tee',25.43208,59.44744],['Viru raba',25.64008,59.46214],['Viitna',26.00773,59.45637],['Aaspere',26.14042,59.43751],['Haljala tee',26.27574,59.42203],['Päide',26.32081,59.38126]],
    via:[[26.32081,59.38126]],every:7200,leaves:[3000,0]},
  {ref:'VR',company:'Viisuratas',ends:[['Tallinna bussijaam','Tallinn',24.7732,59.42703],['Viljandi bussijaam','Viljandi',25.59914,58.36934]],
    via:[[25.5625,58.8846],[25.4283,58.80706]],
    calls:[['Mõigu',24.81063,59.40434],['Kuivajõe',25.11595,59.18177],['Annaristi',25.58745,58.99324],['Paide',25.55514,58.88457],['Türi',25.42830,58.80706],['Särevere',25.42722,58.78583],
      ['Oisu',25.56186,58.75469],['Võhma',25.57087,58.62950],['Olustvere',25.56250,58.55339],['Mudiste',25.58822,58.50513]],every:10800,leaves:[2100,2100]}
].map(l=>({...l,ends:l.ends.map(([name,town,u,v])=>({name,town,q:pos(u,v)})),calls:l.calls.map(([name,u,v])=>({name,q:pos(u,v)})),via:l.via?.map(([u,v])=>pos(u,v))}))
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
  if(!way)throw Error('no way '+a+' '+b)
  const line=[]
  for(const l of way)line.push(...(line.length?l.slice(1):l))
  return line
}
// The city streets of one line: tiles along its way and around both stations.
async function streetsOf(lines,ends){
  const tiles=new Set(),ways=[]
  const cover=(line,r=1)=>{for(const [x,z] of line)for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++)tiles.add(Math.round(x/300+dx)+','+Math.round(z/300+dz))}
  for(const l of lines)cover(l);cover(ends,3)
  console.log(tiles.size,'tiles')
  for(const t of tiles){const [i,j]=t.split(',').map(Number),d=await data('tile',i,j);if(d)ways.push(...d.ways)}
  return {g:streetGraph(ways),ways}
}
// A short drive between two street points over the city streets, wide streets first.
function streets(g,a,b){
  // The nearest streets that have a way between them: some yard roads on the map lead nowhere.
  const some=p=>near(g,p,40).slice(0,12).concat(near(g,p,160).slice(0,30)),from=some(a),to=some(b)
  if(!from.length||!to.length)throw Error('no street near '+(from.length?b:a))
  for(let sum=0;sum<from.length+to.length;sum++)for(let i=0;i<=sum;i++)if(from[i]&&to[sum-i]){const way=drive(from[i],to[sum-i]);if(way)return way}
  throw Error('no way between '+a+' and '+b)
}
function drive(s,e){
  const goal={p:e.q},start={p:s.q}
  const next=n=>{
    if(n===start){const l=[[s.e.b,gap(s.q,s.e.b.p)]];if(s.e.two)l.push([s.e.a,gap(s.q,s.e.a.p)]);return l.map(([m,c])=>[m,c,m.p])}
    const list=n.out.map(([m,len,edge])=>[m,len*(edge.width<6?1.6:1),m.p])
    if(n===e.e.a)list.push([goal,gap(n.p,e.q),e.q]);if(e.e.two&&n===e.e.b)list.push([goal,gap(n.p,e.q),e.q])
    return list
  }
  const way=dijkstra(start,goal,next)
  return way&&[s.q,...way]
}
// The way along the national roads matched onto the streets, joined to the bays about 1.5 km out.
function build(g,from,to,line){
  const on=snap(g,line)
  let run=0,i=0,j=on.length-1
  for(;i<on.length-1&&run<1500;i++)run+=gap(on[i],on[i+1])
  for(run=0;j>0&&run<1500;j--)run+=gap(on[j],on[j-1])
  const out=[...streets(g,from,on[i]),...on.slice(i+1,j),...streets(g,on[j],to)]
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
const board=240
function line(L,there,points,names){
  const [from,to]=there?L.ends:L.ends.slice().reverse(),dest=to.town
  const flat=pack(points),r=route([8,L.ref,dest,flat,[]])
  // The first stop is a coach length in, so the whole coach stands on the yard road.
  const stops=[16],found=[]
  for(const c of names){const n=nearest(r,...c.q);found.push([c.name,Math.round(n.off)]);if(n.off>2500)throw Error(c.name+' is '+Math.round(n.off)+' m off');stops.push(Math.round(n.d))}
  stops.push(Math.round(r.length)-2)
  const order=stops.map((d,i)=>[d,i]).sort((a,b)=>a[0]-b[0])
  if(order.some(([,i],k)=>i!==k))throw Error('stops out of order towards '+dest)
  const all=[from.name,...names.map(c=>c.name),to.name]
  // Town legs: between the bay and a first or last call in town (Ülemiste, Lõunakeskus, Vana-Pääsküla); Are to
  // Pärnu is mostly highway.
  const headway=L.every||3600
  const tops=stops.slice(0,-1).map((d,i)=>(i===0||i===stops.length-2)&&stops[i+1]-d<15000?town:fast)
  const waits=stops.map((d,i)=>i===0?board:60)
  const o={names:all,tops,waits,headway,layover:60,fare:5,company:L.company}
  const t=timetable(Object.assign(route([8,L.ref,dest,flat,stops]),o))
  // Departures leave the bay at L.leaves past the hour, local time (UTC+2, whole hours).
  o.offset=(L.leaves[+!there]-board+headway)%headway
  const at=Math.round(((L.leaves[+!there]+t.arrive.at(-1)-board)%3600)/60)
  console.log(L.company,'→',dest,Math.round(r.length/100)/10,'km',found.map(f=>f.join(' ')).join(', '),'· door to door',Math.round((t.arrive.at(-1)-board)/60),'min, leaves :'+L.leaves[+!there]/60+' in by :'+at)
  return [8,L.ref,dest,flat,stops,o]
}
// Each line there and back, Kiirtigu first so its indices (vehicle ids) stay as they were.
const routes=[],looks=[]
for(const L of lines){
  // via: towns the way has to pass on the national roads.
  const [a,b]=L.ends.map(e=>e.q),posts=[a,...L.via||[],b],pass=list=>list.slice(1).flatMap((q,i)=>countryWay(list[i],q).slice(i?1:0))
  const there=pass(posts),back=pass(posts.slice().reverse())
  const {g,ways}=await streetsOf([there,back],[a,b])
  routes.push(line(L,true,build(g,a,b,there),L.calls),line(L,false,build(g,b,a,back),L.calls.slice().reverse()))
  looks.push({ways,ends:L.ends,routes:routes.slice(-2)})
}
// A pole at each stop on the right-hand side of travel; buses.js platforms() moves it to the kerb.
const stops=[]
for(const raw of routes){
  const r=route(raw),{names}=raw[5]
  r.stops.forEach((d,i)=>{
    const {x,z,dx,dz}=point(r,d)
    if(!stops.some(s=>Math.hypot(s[0]-x+dz*5,s[1]-z-dx*5)<15))stops.push([Math.round((x-dz*5)*10)/10,Math.round((z+dx*5)*10)/10,names[i],8,+(names[i]!=='Tallinna bussijaam')]) // the platform roof shelters the bays
  })
}
const json={source:'Roads © OpenStreetMap contributors, ODbL 1.0 (server/country.json.gz and the city tiles); the Rannakajakas stops are OSM bus stops by the E67, 2026-12-17; the stops of the Narva, Haapsalu, Rakvere and Viljandi lines are from the national timetable (Ühistranspordiregister, open data, 2026-12-17). All the coach companies are made up.',date:nation.date,routes,stops}
writeFileSync(new URL('../server/coach.json',import.meta.url),JSON.stringify(json))
console.log(JSON.stringify(json).length,'bytes')
const svg=process.argv.indexOf('--svg')
if(svg>0){
  // A look at every end: the streets in grey, the way there in red and back in blue.
  const parts=[]
  for(const {ways,ends,routes} of looks)for(const {name,q:c} of ends){
    const box=1600,X=x=>(x-c[0]+box/2)/box*800,Y=z=>(z-c[1]+box/2)/box*800,inBox=p=>Math.abs(p[0]-c[0])<box&&Math.abs(p[1]-c[1])<box
    let s='<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" style="background:#fff"><text x="10" y="20">'+name+'</text>'
    for(const w of ways)if(w.width>=4&&w.line.some(inBox))s+='<polyline fill="none" stroke="#bbb" stroke-width="'+w.width/2+'" points="'+w.line.map(p=>X(p[0])+','+Y(p[1])).join(' ')+'"/>'
    for(const [k,raw] of routes.entries())s+='<polyline fill="none" stroke="'+(k?'#36c':'#d22')+'" stroke-width="1.5" points="'+unpack(raw[3]).filter(inBox).map(p=>X(p[0])+','+Y(p[1])).join(' ')+'"/>'
    s+='<circle cx="'+X(c[0])+'" cy="'+Y(c[1])+'" r="5" fill="green"/></svg>'
    parts.push(s)
  }
  writeFileSync(process.argv[svg+1],'<html><body style="display:flex;flex-wrap:wrap">'+parts.join('')+'</body></html>')
}
process.exit(0)
