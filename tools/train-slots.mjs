// B1875: the commuter trains of Balti jaam (public/trains-rules.js) between the Vikerrong ones, which have a platform
// track to themselves but share the points and the two main lines as far as Lilleküla. Searches the commuter timetable for
// one that comes round every hour as theirs does and has no two trains on one track, and lists the changes of trains
// that would be in a Vikerrong's way: there the train at the platform stays until the next change.
// Writes public/trains-slots.js. Run after tools/build-trains.mjs: node tools/train-slots.mjs
import {readFileSync,writeFileSync} from 'node:fs'
import {lines,point} from '../public/transit.js'
import {tracks} from '../public/trains-data.js'
import {halt,running,out,reach,ownTrack} from '../public/trains-rules.js'
import {when,near,hour,every as headwayOf} from '../server/train-clash.mjs'
import {trainSets} from '../public/trainride-rules.js'

const routes=lines(JSON.parse(readFileSync(new URL('../server/trains.json',import.meta.url))).routes)
const spare=5,longest=79.2+2,free=tracks.map((_,i)=>i).filter(i=>i!==ownTrack)
// Seconds after leaving that the inner nose is d metres out: the inverse of out().
const at=d=>{if(d<=halt)return 0;let a=0,b=running;for(let i=0;i<40;i++){const m=(a+b)/2;if(out(m)<d)a=m;else b=m}return a}
// A movement: points every 10 m and the seconds the train is on each, from its departure or to its stand (then negative).
const runs=new Map()
for(const k of free)for(const way of ['in','out']){
  const f=tracks[k][way],pts=[];let past=0
  for(let i=2;i<f.length;i+=2){
    const l=Math.hypot(f[i]-f[i-2],f[i+1]-f[i-1]);let s=Math.ceil(past/5)*5
    for(;s<past+l;s+=5)if(s<reach){const g=(s-past)/l,x=f[i-2]+g*(f[i]-f[i-2]),z=f[i-1]+g*(f[i+1]-f[i-1]),u=at(s-longest),v=at(Math.min(s+2,reach-60));pts.push(way==='out'?[x,z,u,Math.max(u,v)]:[x,z,-Math.max(u,v),-u])}
    past+=l
  }
  runs.set(k+way,pts)
}
// The seconds by which a movement b may not come after a movement a: merged [from, to] where they would be on one track.
function bars(a,b){
  const list=[]
  for(const [x,z,p,q] of a)for(const [u,v,r,s] of b)if(Math.abs(x-u)<near&&Math.abs(z-v)<near&&Math.hypot(x-u,z-v)<near)list.push([p-s-spare,q-r+spare])
  list.sort((p,q)=>p[0]-q[0]);const out=[]
  for(const [f,t] of list)if(out.length&&f<=out.at(-1)[1])out.at(-1)[1]=Math.max(out.at(-1)[1],t);else out.push([f,t])
  return out
}
const mutual=new Map(),names=[...runs.keys()];for(const a of names)for(const b of names)mutual.set(a+b,bars(runs.get(a),runs.get(b)))
// The seconds of the hour when a movement would meet a Vikerrong train.
const barred=new Map(names.map(a=>[a,[]]))
for(const r of routes){
  const L=trainSets[r.mode].length+2,pts=[],end=tracks[0].in
  for(let d=0;d<=r.length;d+=5){const q=point(r,d);if(Math.hypot(q.x-end[0],q.z-end[1])<reach+200)pts.push([q.x,q.z,when(r,d-2)+r.offset,when(r,d+L,true)+r.offset])}
  if(pts.length)for(const a of names)for(const [f,t] of bars(pts,runs.get(a)))for(let k=0;k<hour;k+=headwayOf(r))barred.get(a).push([f+k,t+k])
}
const hits=(list,t,every)=>list.some(([f,e])=>{const g=((t-f)%every+every)%every;return g<=e-f})
const orders=(rest,head=[])=>rest.length?rest.flatMap(k=>orders(rest.filter(q=>q!==k),[...head,k])):[head]
let best=null
for(const cycle of [360,400,450])for(const order of orders(free.slice(1),[free[0]]))for(let dwell=150;dwell<cycle-40;dwell+=5){
  const headway=cycle/order.length,moves=order.flatMap((k,i)=>[[k+'in',i*headway],[k+'out',i*headway+dwell]])
  if(moves.some(([a,s],i)=>moves.some(([b,t],j)=>i!==j&&hits(mutual.get(a+b),t-s,cycle))))continue
  for(let phase=0;phase<headway;phase+=5){
    const n=hour/cycle,held=order.map((k,i)=>[...Array(n).keys()].filter(m=>{const t=phase+i*headway+m*cycle;return hits(barred.get(k+'out'),t+dwell,hour)||hits(barred.get(k+'in'),t+cycle,hour)}))
    // As few trains as can be kept waiting, none for long; and rather more trains than fewer.
    const kept=held.reduce((s,l)=>s+l.length,0),row=Math.max(...held.map(l=>{let m=0;for(let i=0;i<n;i++){let c=0;while(c<n&&l.includes((i+c)%n))c++;m=Math.max(m,c)}return m}))
    const score=(order.length*n-kept)-8*Math.max(0,row-2)+dwell/cycle
    if(!best||score>best.score)best={score,cycle,dwell,order,phase,held,kept,row,changes:order.length*n-kept}
  }
}
if(!best)throw Error('no timetable without a meeting')
// Which tracks begin with a Škoda (0): so that trains of both kinds stand in the station nearly all the time.
const {cycle,order,dwell,phase,held}=best,n=hour/cycle,skoda=order.map(()=>0);let least=Infinity
for(let bits=0;bits<2**order.length;bits++){
  const first=order.map((_,i)=>bits>>i&1);let same=0
  for(let t=0;t<2*hour;t+=5){
    const kinds=order.flatMap((_,i)=>{
      const u=t-phase-i*cycle/order.length;let m=Math.floor(u/cycle);const s=u-m*cycle,stays=k=>held[i].includes((k%n+n)%n)
      if(s>dwell&&!stays(m))return []
      while(stays(m-1))m--
      return [((first[i]+m)%2+2)%2]
    })
    if(new Set(kinds).size<2)same++
  }
  if(same<least){least=same;skoda.splice(0,skoda.length,...first)}
}
console.log(best,'one kind only in the station for',least*5,'s of two hours')
writeFileSync(new URL('../public/trains-slots.js',import.meta.url),`// Written by tools/train-slots.mjs: the commuter timetable of Balti jaam, clear of the Vikerrong trains (B1875).
// Seconds; order: the platform tracks in the order their trains come. held: for each of these, the changes of trains of
// the hour that are left out because a Vikerrong is on the way: the train at the platform stays for the next one's time.
export const cycle=${best.cycle},dwell=${best.dwell},phase=${best.phase},order=${JSON.stringify(best.order)}
// 0: the even trains of the track are Škodas, 1: the odd ones, so that both kinds stand in the station nearly all the time.
export const first=${JSON.stringify(skoda)}
export const held=${JSON.stringify(best.held)}
`)
