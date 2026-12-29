// B1840: where the Vikerrong trains stand at the platforms (public/platform-rules.js): which mapped tracks run along a
// station's platform and how a stop of a line fits it. For tools/build-trains.mjs, tools/train-stops-audit.mjs and tests.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {project} from '../public/projection.js'
import {stops as stations,second} from '../public/rail-stops.js'
import {reach,plan,baltiDecks,toWorld,toLocal,nearAt,farAt,EDGE} from '../public/platform-rules.js'
import {point,pose,timetable,start} from '../public/transit.js'
import {trainSets,trainCabin} from '../public/trainride-rules.js'

const read=name=>JSON.parse(gunzipSync(readFileSync(new URL(name,import.meta.url))))
export const rails=read('./rails.json.gz').map(w=>(w.line||w).map(project))
const mapped=read('./stations.json.gz').stations,level={h:0,k:0},made=new Map()
export const around=(x,z,r)=>rails.filter(l=>l.some(([u,v],i)=>i&&off([x,z],l[i-1],[u,v])<r))
export const off=([x,z],[u,v],[p,q])=>{const dx=p-u,dz=q-v,f=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-u-f*dx,z-v-f*dz)}
export const offRails=(p,list)=>{let d=Infinity;for(const l of list)for(let i=1;i<l.length;i++)d=Math.min(d,off(p,l[i-1],l[i]));return d}
// The platform's plan without its heights, ramps and stairs, the same edges as server/platforms.mjs lays. At Balti jaam
// the second one, which the station's stop stands on.
export function deckAt(s){
  if(!made.has(s.name)){
    const near=around(s.x,s.z,200)
    made.set(s.name,s.name==='Tallinn'?baltiDecks(level)[1]:plan(s,reach(near,s,s.long||mapped[s.name]?.platform||16),near,level,()=>false))
  }
  return made.get(s.name)
}
// B1875: the platform a line's stop i is at: the station's own, or its second one.
export const platformOf=(r,i)=>[...stations,...second].filter(s=>s.label===r.names[i]).reduce((m,s)=>{const d=q=>Math.hypot(q.x-r.platforms[i][0],q.z-r.platforms[i][1]);return d(s)<d(m)?s:m})
// The tracks right at the platform for a train of this length: [{side: -1 the near edge, 1 the far one, x, z: the point
// of the track the train's middle stands at, far: 0}]. The whole train is at the platform where it is long enough, else their
// middles meet, so the doors in the middle are.
export function berths(s,length){
  const d=deckAt(s),long=d.u1-d.u0,u=long>=length?Math.max(d.u0+length/2,Math.min(d.u1-length/2,0)):(d.u0+d.u1)/2,near=around(s.x,s.z,200)
  const list=[[-1,nearAt(d,u)-EDGE],[1,farAt(d,u)+EDGE]].map(([side,v])=>{const [x,z]=toWorld(d,u,v);return {side,x,z,far:0}}).filter(q=>offRails([q.x,q.z],near)<.15)
  // The other tracks, by how far their edge would be from the platform (far): for a line whose rails do not lead here.
  for(const l of near)for(let i=1;i<l.length;i++){
    const [a,b]=toLocal(d,...l[i-1]),[c,e]=toLocal(d,...l[i]);if((a-u)*(c-u)>0||a===c)continue
    const v=b+(e-b)*(u-a)/(c-a),far=Math.max(nearAt(d,u)-v,v-farAt(d,u))-EDGE,[x,z]=toWorld(d,u,v)
    if(far<60&&far>.15&&!list.some(q=>Math.hypot(q.x-x,q.z-z)<.3))list.push({side:0,x,z,far})
  }
  return list
}
// A line's stop i as it is in the game: each door's gap from the car's side to the platform edge, on the side it opens
// (null: the door is past the platform's end), and the least room between the cars and the platform.
export const bodyHalf=1.43
export function measure(r,i,s,d=deckAt(s)){
  const set=trainSets[r.mode],c=trainCabin(r.mode),step=set.L+.4,cars=[...Array(set.n)].map((_,k)=>pose(r,r.stops[i]-k*step-set.L*.16,set.L*.68))
  const at=(x,z)=>{const k=Math.max(0,Math.min(set.n-1,Math.round(z/step))),b=cars[k],w=z-k*step,cs=Math.cos(b.a),sn=Math.sin(b.a);return toLocal(d,b.x+x*cs+w*sn,b.z-x*sn+w*cs)}
  const [,mid]=at(0,(set.n-1)*step/2),um=(d.u0+d.u1)/2,under=mid<(nearAt(d,um)+farAt(d,um))/2?-1:1
  const room=(u,v)=>under<0?nearAt(d,u)-v:v-farAt(d,u)
  const doors=c.doorsAt.map(z=>{const [u,v]=at(r.sides[i]*bodyHalf,z);return u<d.u0+.5||u>d.u1-.5?null:room(u,v)})
  let least=Infinity
  for(let z=-set.L/2;z<=c.end;z+=.5)for(const x of [-bodyHalf,bodyHalf]){const [u,v]=at(x,z);if(u>=d.u0&&u<=d.u1)least=Math.min(least,room(u,v))}
  // Whether the doors open towards the platform, and how far the nearest door on that side is from it.
  const [,v0]=at(0,0),[,v1]=at(r.sides[i],0),right=(v1-v0)*under<0
  let away=Infinity
  for(const z of c.doorsAt){const [u,v]=at(r.sides[i]*bodyHalf,z),w=Math.max(d.u0,Math.min(d.u1,u));away=Math.min(away,Math.hypot(u-w,Math.max(0,nearAt(d,w)-v,v-farAt(d,w))))}
  return {doors,at:doors.filter(g=>g!==null&&g<.3).length,least,right,away}
}
// Pairs of trains standing on one platform track at the same time: [{station, a, b, seconds}], each pair once in the time after which both come again.
export function meetings(routes){
  const list=[],hold=[]
  for(const r of routes)r.stops.forEach((d,i)=>{
    const q=point(r,d-trainSets[r.mode].length/2),t=timetable(r),came=start(r,0)+t.arrive[i]
    hold.push({r,name:r.names[i],x:q.x,z:q.z,from:came,to:i===r.stops.length-1?start(r,0)+t.gone:came+r.waits[i]})
  })
  hold.forEach((p,i)=>{for(const q of hold.slice(i+1)){
    if(p.r===q.r||p.name!==q.name||Math.hypot(p.x-q.x,p.z-q.z)>45||Math.abs((p.x-q.x)*side(p)[0]+(p.z-q.z)*side(p)[1])>2)continue
    const H=Math.min(p.r.headway,q.r.headway),shift=((q.from-p.from)%H+H)%H,a=Math.min(p.to-p.from,shift+q.to-q.from)-shift,b=shift+q.to-q.from-H,s=Math.max(a,Math.min(b,p.to-p.from))
    if(s>0)list.push({station:p.name,a:p.r.ref+' → '+p.r.to,b:q.r.ref+' → '+q.r.to,seconds:Math.round(s)})
  }})
  return list
}
const side=p=>{const d=p.r.stops[p.r.names.indexOf(p.name)]-trainSets[p.r.mode].length/2,q=point(p.r,d);return [-q.dz,q.dx]}
export {stations,second}
// The way to each stop from the one before (to the first: the track the train stands on; the last leg takes in what is
// after it): the sharpest turn in degrees, turns closer than 2 m apart taken as one, and the metres off the mapped rails.
const cells=new Map(),cell=(x,z)=>Math.floor(x/100)+','+Math.floor(z/100)
for(const l of rails)for(let i=1;i<l.length;i++){
  const [a,b]=l[i-1],[c,e]=l[i],n=Math.ceil(Math.hypot(c-a,e-b)/8)||1,seen=new Set()
  for(let k=0;k<=n;k++)for(const [u,v] of [[-9,-9],[9,-9],[-9,9],[9,9]]){const q=cell(a+(c-a)*k/n+u,b+(e-b)*k/n+v);if(!seen.has(q)){seen.add(q);if(!cells.has(q))cells.set(q,[]);cells.get(q).push([l[i-1],l[i]])}}
}
export function continuity(r){
  const {line,lengths,stops}=r,out=stops.map(()=>({kink:0,gap:0})),leg=d=>{const i=stops.findIndex(s=>d<=s);return out[i<0?stops.length-1:i]}
  for(let i=1;i<line.length-1;i++){
    const a=point(r,lengths[i]-1),b=point(r,lengths[i]+1),t=Math.abs(Math.atan2(a.dx*b.dz-a.dz*b.dx,a.dx*b.dx+a.dz*b.dz))*180/Math.PI,o=leg(lengths[i]);o.kink=Math.max(o.kink,t)
  }
  for(let d=0;d<=r.length;d+=5){const q=point(r,d);if(!cells.get(cell(q.x,q.z))?.some(([a,b])=>off([q.x,q.z],a,b)<1))leg(d).gap+=5}
  return out
}
