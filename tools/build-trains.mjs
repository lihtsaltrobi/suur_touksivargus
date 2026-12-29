// B1438: the long-distance trains of the made-up operator Vikerrong, built once offline into server/trains.json.
// Each line runs station to station (public/rail-stops.js) over the OSM rails (server/rails.json.gz): the shortest
// way through the track graph, simplified to 0.3 m and kept to decimetres, so the train stays on the drawn rails.
// B1840: at a station it takes a track right at the platform (server/train-stops.mjs), reached over the real points, and
// there the line is kept to centimetres, so the cars clear the platform's edge.
// B1875: on a double line they keep right, on a single one the way back takes the other track of each passing loop, and
// the departures, waits and speeds are searched (tools/train-timetable.mjs) until no two trains meet on one track.
// The trains then run on the shared timetable in public/transit.js like the coaches (mode 16 Škoda, 32 FLIRT).
// node tools/build-trains.mjs
import {writeFileSync} from 'node:fs'
import {stops as stations} from '../public/rail-stops.js'
import {route,nearest,point,timetable,lines as asLines} from '../public/transit.js'
import {rails,berths,off,measure,second} from '../server/train-stops.mjs'
import {trainSets} from '../public/trainride-rules.js'
import {settle} from './train-timetable.mjs'

const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
// Lines as Elron runs them, with fewer calls: ref, kind, stations, the second past the hour from the first to begin the
// search of the timetable with, the seconds between two trains when it is not an hour, and the most metres a second.
// B2160: every train to Keila calls at every halt on the way, the one to Turba at all of its line, so one gets from any
// platform of Tallinn to Turba without a change. L1 is the stopping train, beside the fast ones.
// B2161: every halt of the country has a train: L1 goes on to Tartu, T2 calls everywhere past Tapa, L2 is the
// branch to Kloogaranna, L3 the one from Koidula back to Piusa, and T3, T4, T6 and T7, alone on their lines, call everywhere.
// The express, T1, passes the halts.
// T3 and T7 may run at 140 km/h: from Türi to Viljandi there is no place where two trains that both call can meet.
const west=['Tallinn','Lilleküla','Tondi','Järve','Rahumäe','Nõmme','Hiiu','Kivimäe','Pääsküla','Laagri','Urda','Padula','Saue','Valingu','Keila']
const lines=[
  ['T1',16,['Tallinn','Aegviidu','Tapa','Jõgeva','Tartu'],0],
  ['T2',16,['Tallinn','Aegviidu','Tapa','Kadrina','Rakvere','Kabala','Sonda','Kiviõli','Püssi','Kohtla-Nõmme','Jõhvi','Oru','Vaivara','Narva'],1200],
  ['T3',32,['Tallinn','Tallinn-Väike','Liiva','Valdeku','Männiku','Saku','Kasemetsa','Kiisa','Roobuka','Vilivere','Kohila','Lohu','Hagudi','Rapla','Keava','Lelle','Käru','Türi',
    'Taikse','Kärevere','Ollepa','Võhma','Olustvere','Sürgavere','Viljandi'],2400,,140/3.6],
  ['T4',32,[...west,'Niitvälja','Klooga','Klooga-Aedlinn','Põllküla','Laoküla','Paldiski'],540],
  ['T5',32,[...west,'Kulna','Vasalemma','Kibuna','Laitse','Jaanika','Riisipere','Turba'],1380,1800],
  ['T6',32,['Tartu','Aardla','Ropka','Nõo','Tõravere','Peedu','Elva','Palupera','Puka','Mägiste','Keeni','Sangaste','Valga'],1020],
  ['T7',32,['Tartu','Kirsi','Ülenurme','Uhti','Reola','Vana-Kuuste','Rebase','Vastse-Kuuste','Valgemetsa','Kiidjärve','Taevaskoja','Põlva',
    'Holvandi','Ruusa','Veriora','Ilumetsa','Orava','Koidula'],2700,,140/3.6],
  ['L1',32,['Tallinn','Kitseküla','Ülemiste','Vesse','Lagedi','Kulli','Aruküla','Raasiku','Parila','Kehra','Lahinguvälja','Mustjõe','Aegviidu',
    'Nelijärve','Jäneda','Lehtse','Tapa','Tamsalu','Kiltsi','Rakke','Vägeva','Pedja','Jõgeva','Kaarepere','Tabivere','Kärkna','Tartu'],300],
  ['L2',32,['Keila','Niitvälja','Klooga','Kloogaranna'],1800],
  ['L3',32,['Koidula','Piusa'],900]
]
// The track graph: every OSM vertex, joined to its neighbours along each way. Tunnels too, the trains go through.
const at=new Map(),next=new Map(),key=p=>p[0]+','+p[1]
for(const line of rails){
  for(let i=0;i<line.length;i++){
    const k=key(line[i]);if(!at.has(k)){at.set(k,line[i]);next.set(k,[])}
    if(i){const j=key(line[i-1]),l=gap(at.get(j),at.get(k));next.get(j).push([k,l]);next.get(k).push([j,l])}
  }
}
function heap(){
  const h=[]
  return {get size(){return h.length},push(c,v){h.push([c,v]);let i=h.length-1;while(i){const u=i-1>>1;if(h[u][0]<=h[i][0])break;[h[u],h[i]]=[h[i],h[u]];i=u}},
    pop(){const top=h[0],last=h.pop();if(h.length){h[0]=last;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<h.length&&h[l][0]<h[m][0])m=l;if(r<h.length&&h[r][0]<h[m][0])m=r;if(m===i)break;[h[m],h[i]]=[h[i],h[m]];i=m}}return top}}
}
// B1840: a point of a track as a vertex of its own: long straight tracks have none for hundreds of metres, and the
// nearest vertex was then one of the next track. Returns its key.
function split(p){
  let best=null,d=1
  for(const [k,list] of next)for(const [m] of list)if(k<m){const g=off(p,at.get(k),at.get(m));if(g<d){d=g;best=[k,m]}}
  if(!best)throw Error('no track at '+p)
  const [a,b]=best,[u,v]=at.get(a),[x,z]=at.get(b),l=Math.hypot(x-u,z-v),f=((p[0]-u)*(x-u)+(p[1]-v)*(z-v))/l/l
  if(f*l<.5)return a
  if((1-f)*l<.5)return b
  const q=[u+(x-u)*f,v+(z-v)*f],k=key(q)
  at.set(k,q);next.set(k,[[a,f*l],[b,(1-f)*l]])
  for(const [n,o,w] of [[a,b,f*l],[b,a,(1-f)*l]])next.get(n)[next.get(n).findIndex(e=>e[0]===o)]=[k,w]
  return k
}
// The shortest ways from the states [cost, state, …] to every state at the vertices of ends. A state is previous|vertex:
// a train cannot turn back on the track, so a step may not turn sharper than 25° from the one before.
function ways(starts,ends,toll=()=>1){
  const dist=new Map(),from=new Map(),h=heap(),left=new Set([...ends].flatMap(e=>next.get(e).map(([m])=>m+'|'+e))),found=[]
  for(const [d,s] of starts){dist.set(s,d);h.push(d,s)}
  while(h.size&&left.size){
    const [d,s]=h.pop(),[p,n]=s.split('|')
    if(d>dist.get(s))continue
    if(left.delete(s))found.push([d,s])
    const q=at.get(n)
    for(const [m,l] of next.get(n)){
      if(p){const o=at.get(p),r=at.get(m),u=[q[0]-o[0],q[1]-o[1]],v=[r[0]-q[0],r[1]-q[1]];if((u[0]*v[0]+u[1]*v[1])/(Math.hypot(...u)*Math.hypot(...v)||1)<.9)continue}
      const t=n+'|'+m,c=d+l*toll(n,m);if(c<(dist.get(t)??Infinity)){dist.set(t,c);from.set(t,s);h.push(c,t)}
    }
  }
  return found.map(([d,s])=>{const keys=[];let t=s;while(from.has(t)){keys.unshift(t.split('|')[1]);t=from.get(t)}return {d,state:s,start:t,keys}})
}
const vertexOf=new Map(),vertex=q=>{const k=key([q.x,q.z]);if(!vertexOf.has(k))vertexOf.set(k,split([q.x,q.z]));return vertexOf.get(k)}
// On along the track from the last two points for want metres, keeping straightest, up to a buffer.
function onward(keys,want){
  const out=[];let [p,n]=keys.slice(-2),left=want
  while(left>0){
    const q=at.get(n),o=at.get(p),u=[q[0]-o[0],q[1]-o[1]]
    let best=null,c=.9
    for(const [m] of next.get(n)){const r=at.get(m),v=[r[0]-q[0],r[1]-q[1]],cos=(u[0]*v[0]+u[1]*v[1])/(Math.hypot(...u)*Math.hypot(...v)||1);if(cos>c){c=cos;best=m}}
    if(!best)break
    out.push(at.get(best));left-=gap(q,at.get(best));p=n;n=best
  }
  return out
}
// fine(p): near a platform, where it keeps to 2 cm.
function simplify(line,fine){
  if(line.length<3)return line
  const a=line[0],b=line.at(-1),dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
  let worst=0,k=0
  for(let i=1;i<line.length-1;i++){
    const d=len>.01?Math.abs((line[i][0]-a[0])*dz-(line[i][1]-a[1])*dx)/len:gap(line[i],a)
    const w=d/(fine(line[i])?.02:.3);if(w>worst){worst=w;k=i}
  }
  return worst<1?[a,b]:[...simplify(line.slice(0,k+1),fine).slice(0,-1),...simplify(line.slice(k),fine)]
}
const dm=v=>Math.round(v*10)/10,cm=v=>Math.round(v*100)/100
function pack(line,fine){
  const out=[];let x=0,z=0
  for(const p of simplify(line,fine)){const [X,Z]=p.map(fine(p)?cm:dm);if(out.length&&X===x&&Z===z)continue;out.push(cm(X-x),cm(Z-z));x=X;z=Z}
  return out
}
const hour=3600,board=120,call=40,brief=30,tops=33 // brief: at a halt
// B1875: a second platform apart from the first only for the lines whose rails do not lead there. B2160: any other is as good, and
// a train stops at no track there but the ones at a platform.
const placesAt=(s,length)=>[...berths(s,length).filter(q=>!s.halt||!q.far).map(q=>({...q,deck:s})),...second.filter(p=>p.label===s.label).flatMap(p=>berths(p,length).filter(q=>!q.far).map(q=>({...q,deck:p,extra:p.apart?3000:0})))]
const stationsOf=([,,names],there)=>(there?names:names.slice().reverse()).map(n=>stations.find(s=>s.name===n))
// The keys of the tracks from the first station to the last, and the platform at each. toll(a,b): what a metre from
// vertex a to b costs.
function find(L,there,toll){
  const [ref,mode]=L,list=stationsOf(L,there)
  // Station to station over the tracks at their platforms, the shortest way in all, going on in the way the train came
  // in. A track away from the platform only where no rails lead to it.
  const set=trainSets[mode],places=list.map(s=>placesAt(s,set.length)),fee=q=>q.far?1e6+q.far*1e4:q.extra||0
  let reached=places[0].map(q=>({d:fee(q),state:'|'+vertex(q),way:[vertex(q)],marks:[q]}))
  for(let i=1;i<list.length;i++){
    const on=ways(reached.map(e=>[e.d,e.state]),new Set(places[i].map(vertex)),toll)
    if(!on.length)throw Error(ref+': no way to the platform of '+list[i].name)
    reached=on.map(w=>{const e=reached.find(e=>e.state===w.start),v=w.state.split('|')[1],q=places[i].find(q=>vertex(q)===v);return {d:w.d+fee(q),state:w.state,way:[...e.way,...w.keys],marks:[...e.marks,q]}})
  }
  return reached.reduce((m,e)=>e.d<m.d?e:m)
}
function build(L,there,toll){
  const [ref,mode,,minute,headway=hour,top=tops]=L,{way:keys,marks}=find(L,there,toll),set=trainSets[mode],list=marks.map(q=>q.deck)
  marks.forEach((q,i)=>{if(q.far)console.log('  ',ref,'no rails to the platform of '+list[i].name+', stops',cm(q.far),'m from it')})
  // The whole set stands on rails at the first platform and the last, and past the last there is a train length of track
  // where it goes on; before a buffer the line ends where the train stands.
  const behind=onward(keys.slice(0,2).reverse(),set.length+30).reverse()
  const points=[...behind,...keys.map(k=>at.get(k)),...onward(keys,set.length+30)],fine=p=>list.some(s=>gap(p,[s.x,s.z])<180)
  let flat=pack(points,fine),r=route([mode,ref,list.at(-1).label,flat,[]])
  // Each stop is where the front stands when the middle of the train is at its place by the platform.
  // Where the track ends sooner (Koidula), it stands as far as the rails go.
  const mids=marks.map((q,i)=>{const n=nearest(r,q.x,q.z);if(n.off>.3)throw Error(list[i].name+' is '+n.off+' m off');return n.d})
  const stops=mids.map(d=>Math.floor(100*Math.max(set.length+.01,Math.min(r.length,d+set.length/2)))/100),last=stops.at(-1)
  if(stops.some((d,i)=>i&&d<=stops[i-1]))throw Error(ref+' stops out of order')
  if(r.length<last+set.length/2){const e=point(r,last);flat=[];let x=0,z=0;for(const p of [...r.line.filter((_,i)=>r.lengths[i]<last-.05),[e.x,e.z]]){const [X,Z]=p.map(cm);flat.push(cm(X-x),cm(Z-z));x=X;z=Z}r=route([mode,ref,list.at(-1).label,flat,[]]);stops[stops.length-1]=Math.min(last,Math.floor(r.length*100)/100)}
  // Which side of the train each platform is on (+1 right of travel), and the platform itself.
  const sides=list.map((s,i)=>{const q=point(r,mids[i]);return (s.x-q.x)*-q.dz+(s.z-q.z)*q.dx<0?-1:1})
  const o={names:list.map(s=>s.label),tops:stops.slice(0,-1).map(()=>Math.floor(top)),waits:stops.map((d,i)=>!i?board:list[i].halt?brief:call),headway,layover:60,
    company:'Vikerrong',sides,platforms:list.map(s=>[dm(s.x),dm(s.z)])}
  // At a platform shorter than the train, the doors that are at it, counted from the front: only these open.
  const open=list.map((s,i)=>{const on=measure({...route([mode,ref,'',flat,stops]),sides},i,s).doors.flatMap((g,n)=>g!==null&&g<.3?[n]:[]);return on.length&&on.length<set.n*2?on:null})
  if(open.some(Boolean))o.doors=open
  const t=timetable(Object.assign(route([mode,ref,list.at(-1).label,flat,stops]),o))
  o.offset=(minute+(there?0:1800)-board+hour)%headway
  console.log(ref,list[0].label,'→',list.at(-1).label,Math.round(r.length/100)/10,'km',Math.round((t.arrive.at(-1)-board)/60),'min',flat.length/2,'points')
  return [mode,ref,list.at(-1).label,flat,stops,o]
}
// B1875: the tracks the lines use: the shortest way out, and the way back beside it where there is a second track.
const link=(a,b)=>a<b?a+'|'+b:b+'|'+a,mains=new Map(),add=keys=>{for(let i=1;i<keys.length;i++)mains.set(link(keys[i-1],keys[i]),[at.get(keys[i-1]),at.get(keys[i])])}
for(const L of lines)for(const s of stationsOf(L,true))placesAt(s,trainSets[L[1]].length).map(vertex)
for(const L of lines){
  const out=find(L,true).way,used=new Set(out.slice(1).map((k,i)=>link(out[i],k)));add(out)
  add(find(L,false,(a,b)=>used.has(link(a,b))?1.25:1).way)
}
// Trains keep right: a metre with another of these tracks 3 to 9 m to the right of it costs more, and so does any other track.
const grid=new Map(),box=(x,z)=>Math.floor(x/50)+','+Math.floor(z/50)
for(const [p,q] of mains.values()){const n=Math.ceil(gap(p,q)/20)||1,seen=new Set();for(let i=0;i<=n;i++)for(const u of [-10,10])for(const v of [-10,10]){const k=box(p[0]+(q[0]-p[0])*i/n+u,p[1]+(q[1]-p[1])*i/n+v);if(!seen.has(k)){seen.add(k);if(!grid.has(k))grid.set(k,[]);grid.get(k).push([p,q])}}}
const cost=new Map()
function keepRight(a,b){
  const k=a+'|'+b;if(cost.has(k))return cost.get(k)
  let c=1.25
  if(mains.has(link(a,b))){
    const p=at.get(a),q=at.get(b),l=gap(p,q)||1,dx=(q[0]-p[0])/l,dz=(q[1]-p[1])/l,n=Math.ceil(l/40);let left=0
    for(let i=0;i<n;i++){
      const x=p[0]+dx*l*(i+.5)/n,z=p[1]+dz*l*(i+.5)/n
      if((grid.get(box(x,z))||[]).some(([u,v])=>{
        const m=gap(u,v)||1,ex=(v[0]-u[0])/m,ez=(v[1]-u[1])/m;if(Math.abs(ex*dx+ez*dz)<.98)return false
        const f=(x-u[0])*ex+(z-u[1])*ez;if(f<-1||f>m+1)return false
        const side=(u[0]+ex*f-x)*-dz+(u[1]+ez*f-z)*dx;return side>3&&side<9
      }))left++
    }
    c=1+.25*left/n
  }
  cost.set(k,c);return c
}
const routes=[]
for(const L of lines)routes.push(build(L,true,keepRight),build(L,false,keepRight))
// Where a train may wait for another: at the stations, and at a halt with a second track.
settle(routes,{meets:{T3:'Türi'},brief:new Set(stations.filter(s=>s.halt&&!s.deep&&(second.some(p=>p.label===s.label)||!berths(s,76).some(q=>q.far&&q.far<12))).map(s=>s.label))})
const json={source:'Rails © OpenStreetMap contributors, ODbL 1.0 (server/rails.json.gz). Vikerrong is a made-up train operator.',routes}
for(const r of asLines(routes))console.log(r.ref,r.names[0],'→',r.to,Math.round((timetable(r).arrive.at(-1)-board)/60),'min, at',Math.round((r.offset+board)/60)%60,'past, waits',r.waits.join(' '),'m/s',r.tops.join(' '))
writeFileSync(new URL('../server/trains.json',import.meta.url),JSON.stringify(json))
console.log(JSON.stringify(json).length,'bytes')
