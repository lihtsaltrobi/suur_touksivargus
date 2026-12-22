// B1889: the local ski bus, built once offline into server/ski-bus.json: a line from a town to a slope's rental hut and
// back, over the streets the game draws, on the shared timetable like the coaches (public/transit.js). The two hills by
// Otepää share the stop on Lipuväljak, Nõmme and Viimsi the one by Linnahall in Tallinn. A made-up, free line.
// node tools/build-ski-bus.mjs
process.env.OFFLINE='1'
import {writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {route,point,timetable} from '../public/transit.js'
import {network,roadRoute} from '../public/trip-rules.js'
import {graph,plan} from '../public/taxi.js'
import {areas} from '../public/ski.js'
const {data,country}=await import('../server/geo.mjs')

// Where the bus turns round: in town (Otepää with the street end both its lines leave by, so they share one stop), and at
// the hut, on the road it comes by. It stops 16 m from there, the length of the bus.
const gates={'Otepää':[105629,151319]}
const towns={Tallinn:['Linnahall',850,-535],'Otepää':['Otepää',105661,151309],'Võru':['Võru',136500,173925]}
const lines=[['Nõmme','Tallinn',[-3488,5463]],['Viimsi','Tallinn',[5941,-9012]],['Väike Munamägi','Otepää',[106411,153345]],
  ['Kuutsemägi','Otepää',[95489,155305]],['Kütioru','Võru',[145887,179930]]]
const headway=300,stand=90,layover=20,town=11,fast=20
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),net=network(JSON.parse(gunzipSync(country)))
async function ways(from,to){
  const tiles=new Set(),r=roadRoute(net,{x:from[0],z:from[1]},{x:to[0],z:to[1]}),way=[from,...r.points,to]
  way.forEach((p,k)=>{
    const q=way[k-1]||p,n=Math.ceil(gap(p,q)/500)||1
    for(let f=0;f<=n;f++)tiles.add([0,1].map(c=>Math.round((q[c]+(p[c]-q[c])*f/n)/1500)*5)+'')
  })
  for(const di of [-5,0,5])for(const dj of [-5,0,5])tiles.add([Math.round(to[0]/1500)*5+di,Math.round(to[1]/1500)*5+dj]+'')
  const out=[]
  for(const t of tiles)for(const [width,one,...flat] of JSON.parse(gunzipSync(await data('roads',...t.split(',').map(Number)))))
    out.push({width,oneway:!!one,line:flat.flatMap((v,k)=>k%2?[]:[[v,flat[k+1]]])})
  // A bus keeps to the streets proper; yard and gravel roads only in the last kilometres.
  return out.filter(w=>w.width>=5.5||w.line.some(p=>gap(p,to)<3500))
}
const size=l=>l.reduce((s,p,i)=>i?s+gap(l[i-1],p):0,0)
function pack(line){
  const out=[];let x=0,z=0
  for(const [u,v] of line){const X=Math.round(u*10)/10,Z=Math.round(v*10)/10;if(out.length&&Math.hypot(X-x,Z-z)<.5)continue;out.push(Math.round((X-x)*10)/10,Math.round((Z-z)*10)/10);x=X;z=Z}
  return out
}
const routes=[],stops=[]
for(const [n,[name,home,at]] of lines.entries()){
  const [stop,...start]=towns[home],g=graph(await ways(start,at)),hut=areas.find(a=>a.name===name).hut
  const leg=(a,b,names,to)=>{
    const gate=gates[home],[u,v]=[a,b].map(q=>q===start&&gate||q),p=plan(g,{x:u[0],z:u[1]},{x:v[0],z:v[1]})
    if(!p)throw Error('no way '+names)
    const flat=pack([...u===a?[]:[a],...p.points,...v===b?[]:[b]]),length=route([8,'SB',to,flat,[]]).length
    const o={names,tops:[length>8000&&home!=='Tallinn'?fast:town],waits:[stand,0],headway,layover,company:'Suusabuss',free:true}
    const raw=[8,'SB',to,flat,[16,Math.round(length)-2],o],r=route(raw),q=point(r,16)
    o.gone=timetable(r).gone
    const pole=[Math.round((q.x-q.dz*5)*10)/10,Math.round((q.z+q.dx*5)*10)/10,'Suusabuss · '+names[0],8,1]
    if(!stops.some(s=>gap(s,pole)<15))stops.push(pole)
    return raw
  }
  const there=leg(start,at,[stop,name],name),back=leg(at,start,[name,stop],home)
  // The bus back stands at the hut from when the one that came is gone; two lines of one town leave it by turns.
  const T=there[5].gone;delete there[5].gone;delete back[5].gone
  there[5].offset=(lines.slice(0,n).filter(l=>l[1]===home).length*150)%headway
  back[5].offset=Math.ceil(there[5].offset+T)%headway
  routes.push(there,back)
  const end=point(route(there),1e9)
  console.log(name,'·',(route(there).length/1000).toFixed(1)+' km',Math.round((T-stand-layover)/60)+' min, back',(route(back).length/1000).toFixed(1)+' km · stop to hut',Math.hypot(stops.at(-1)[0]-hut.x,stops.at(-1)[1]-hut.z).toFixed()+' m · turn off the road',gap([end.x,end.z],at).toFixed(1),'m')
}
const json={source:'Roads © OpenStreetMap contributors, ODbL 1.0 (the bundled street tiles). Suusabuss is a made-up line.',routes,stops}
writeFileSync(new URL('../server/ski-bus.json',import.meta.url),JSON.stringify(json))
console.log(JSON.stringify(json).length,'bytes');process.exit(0)
