// B1438: the long-distance trains of the made-up operator Vikerrong, built once offline into server/trains.json.
// Each line runs station to station (public/rail-stops.js) over the OSM rails (server/rails.json.gz): the shortest
// way through the track graph, simplified to 0.3 m and kept to decimetres, so the train stays on the drawn rails.
// The trains then run on the shared timetable in public/transit.js like the coaches (mode 16 Škoda, 32 FLIRT).
// node tools/build-trains.mjs
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {project} from '../public/projection.js'
import {stops as stations} from '../public/rail-stops.js'
import {route,nearest,point,timetable} from '../public/transit.js'
import {trainSets} from '../public/trainride-rules.js'

const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
// Lines as Elron runs them, with fewer calls: ref, kind, stations, the minute past the hour from the first.
const lines=[
  ['T1',16,['Tallinn','Aegviidu','Tapa','Jõgeva','Tartu'],0],
  ['T2',16,['Tallinn','Aegviidu','Tapa','Rakvere','Jõhvi','Narva'],1200],
  ['T3',32,['Tallinn','Rapla','Türi','Viljandi'],2400],
  ['T4',32,['Tallinn','Keila','Paldiski'],600],
  ['T5',32,['Tallinn','Keila','Turba'],1800],
  ['T6',32,['Tartu','Elva','Valga'],900],
  ['T7',32,['Tartu','Põlva','Koidula'],2700]
]
// The track graph: every OSM vertex, joined to its neighbours along each way. Tunnels too, the trains go through.
const rails=JSON.parse(gunzipSync(readFileSync(new URL('../server/rails.json.gz',import.meta.url))))
const at=new Map(),next=new Map(),key=p=>p[0]+','+p[1]
for(const way of rails){
  const line=way.line||way
  for(let i=0;i<line.length;i++){
    const k=key(line[i]);if(!at.has(k)){at.set(k,project(line[i]));next.set(k,[])}
    if(i){const j=key(line[i-1]),l=gap(at.get(j),at.get(k));next.get(j).push([k,l]);next.get(k).push([j,l])}
  }
}
function heap(){
  const h=[]
  return {get size(){return h.length},push(c,v){h.push([c,v]);let i=h.length-1;while(i){const u=i-1>>1;if(h[u][0]<=h[i][0])break;[h[u],h[i]]=[h[i],h[u]];i=u}},
    pop(){const top=h[0],last=h.pop();if(h.length){h[0]=last;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<h.length&&h[l][0]<h[m][0])m=l;if(r<h.length&&h[r][0]<h[m][0])m=r;if(m===i)break;[h[m],h[i]]=[h[i],h[m]];i=m}}return top}}
}
// Shortest way between two vertices, as the list of vertex keys. A train cannot turn back on the track, so a step
// may not turn sharper than 60° from the one before: the search goes over (previous, vertex) pairs.
function way(a,b,start='|'+a){
  const dist=new Map([[start,0]]),from=new Map(),h=heap()
  h.push(0,start)
  let end=null
  while(h.size){
    const [d,s]=h.pop(),[p,n]=s.split('|')
    if(n===b){end=s;break}
    if(d>dist.get(s))continue
    const q=at.get(n)
    for(const [m,l] of next.get(n)){
      if(p){const o=at.get(p),r=at.get(m),u=[q[0]-o[0],q[1]-o[1]],v=[r[0]-q[0],r[1]-q[1]];if((u[0]*v[0]+u[1]*v[1])/(Math.hypot(...u)*Math.hypot(...v)||1)<.5)continue}
      const t=n+'|'+m,c=d+l;if(c<(dist.get(t)??Infinity)){dist.set(t,c);from.set(t,s);h.push(c,t)}
    }
  }
  if(!end)throw Error('no way '+a+' → '+b)
  const out=[];for(let s=end;s;s=from.get(s))out.unshift(s.split('|')[1])
  out.state=end;return out
}
// The track beside a station's platform and the vertex nearest to it.
const track=s=>[s.x-3.6*Math.sin(s.a),s.z-3.6*Math.cos(s.a)]
function vertex(q){let best=null,d=Infinity;for(const [k,p] of at){const g=gap(p,q);if(g<d){d=g;best=k}}return best}
const around=(q,r=40)=>[...at].map(([k,p])=>[k,gap(p,q)]).filter(e=>e[1]<r).sort((a,b)=>a[1]-b[1]).slice(0,8).map(e=>e[0])
// On along the track from the last two points for want metres, keeping straightest; straight on at a buffer.
function onward(keys,want){
  const out=[];let [p,n]=keys.slice(-2),left=want
  while(left>0){
    const q=at.get(n),o=at.get(p),u=[q[0]-o[0],q[1]-o[1]]
    let best=null,c=.9
    for(const [m] of next.get(n)){const r=at.get(m),v=[r[0]-q[0],r[1]-q[1]],cos=(u[0]*v[0]+u[1]*v[1])/(Math.hypot(...u)*Math.hypot(...v)||1);if(cos>c){c=cos;best=m}}
    if(!best){const l=Math.hypot(...u)||1;out.push([q[0]+u[0]/l*left,q[1]+u[1]/l*left]);break}
    out.push(at.get(best));left-=gap(q,at.get(best));p=n;n=best
  }
  return out
}
function simplify(line,tol=.3){
  if(line.length<3)return line
  const a=line[0],b=line.at(-1),dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
  let worst=0,k=0
  for(let i=1;i<line.length-1;i++){
    const d=len>.01?Math.abs((line[i][0]-a[0])*dz-(line[i][1]-a[1])*dx)/len:gap(line[i],a)
    if(d>worst){worst=d;k=i}
  }
  return worst<tol?[a,b]:[...simplify(line.slice(0,k+1),tol).slice(0,-1),...simplify(line.slice(k),tol)]
}
const dm=v=>Math.round(v*10)/10
function pack(line){
  const out=[];let x=0,z=0
  for(const [u,v] of simplify(line)){const X=dm(u),Z=dm(v);if(out.length&&X===x&&Z===z)continue;out.push(dm(X-x),dm(Z-z));x=X;z=Z}
  return out
}
const headway=3600,board=120,call=40,tops=33
function build([ref,mode,names,minute],there){
  const list=(there?names:names.slice().reverse()).map(n=>stations.find(s=>s.name===n))
  const ends=[list[0],list.at(-1)].map(s=>vertex(track(s)))
  // Station to station, going on in the way the train came in; a call whose platform track would need it to
  // turn back is tried at the other tracks there, else passed on the through track.
  let keys=[ends[0]],state='|'+ends[0]
  for(let i=1;i<list.length;i++){
    let w=null
    for(const k of i<list.length-1?around(track(list[i])):[ends[1]]){try{w=way(keys.at(-1),k,state);if(i<list.length-1)way(k,ends[1],w.state);break}catch{w=null}}
    if(!w){console.log('  through',list[i].label);continue}
    keys.push(...w.slice(1));state=w.state
  }
  // A train length of track before the first platform and after the last, so the whole set stands on rails.
  const set=trainSets[mode],behind=onward(keys.slice(0,2).reverse(),set.length+30).reverse()
  const points=[...behind,...keys.map(k=>at.get(k)),...onward(keys,set.length+30)]
  const flat=pack(points),r=route([mode,ref,list.at(-1).label,flat,[]])
  // Each stop is where the front stands when the middle of the train is at the platform.
  const stops=list.map(s=>{const n=nearest(r,...track(s));if(n.off>60)throw Error(s.name+' is '+Math.round(n.off)+' m off');return Math.round(n.d+set.length/2)})
  if(stops.some((d,i)=>i&&d<=stops[i-1]))throw Error(ref+' stops out of order')
  // Which side of the train each platform is on (+1 right of travel), and the platform itself.
  const sides=list.map((s,i)=>{const q=point(r,stops[i]-set.length/2);return (s.x-q.x)*-q.dz+(s.z-q.z)*q.dx<0?-1:1})
  const o={names:list.map(s=>s.label),tops:stops.slice(0,-1).map(()=>tops),waits:stops.map((d,i)=>i?call:board),headway,layover:60,
    company:'Vikerrong',sides,platforms:list.map(s=>[dm(s.x),dm(s.z)])}
  const t=timetable(Object.assign(route([mode,ref,list.at(-1).label,flat,stops]),o))
  o.offset=(minute+(there?0:1800)-board+headway)%headway
  console.log(ref,list[0].label,'→',list.at(-1).label,Math.round(r.length/100)/10,'km',Math.round((t.arrive.at(-1)-board)/60),'min',flat.length/2,'points')
  return [mode,ref,list.at(-1).label,flat,stops,o]
}
const routes=[]
for(const L of lines)routes.push(build(L,true),build(L,false))
const json={source:'Rails © OpenStreetMap contributors, ODbL 1.0 (server/rails.json.gz). Vikerrong is a made-up train operator.',routes}
writeFileSync(new URL('../server/trains.json',import.meta.url),JSON.stringify(json))
console.log(JSON.stringify(json).length,'bytes')
