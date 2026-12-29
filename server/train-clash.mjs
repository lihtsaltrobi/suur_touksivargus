// B1875: trains and the tracks they share, for the whole network: which stretches two lines have in common, when each
// train is on them, and whether two are there at once. tools/build-trains.mjs searches a timetable without such a
// meeting, tools/train-clash.mjs checks the result train by train, tests/train-clash.test.mjs keeps it.
import {point,pose,timetable,trip} from '../public/transit.js'
import {trainSets} from '../public/trainride-rules.js'
import * as balti from '../public/trains-rules.js'

export const hour=3600 // every line runs once an hour or twice (B2160), so the whole timetable comes round again after this
export const every=r=>r.headway||hour
export const near=3.2 // metres between the middles of two tracks on which trains (2.86 m wide) touch
const step=10
const long=r=>trainSets[r.mode].length
// The points of line b that are on the same track as line a, or cross it: pairs [metres along a, metres along b].
export function shared(a,b){
  const cells=new Map(),key=(x,z)=>Math.floor(x/20)+','+Math.floor(z/20),out=[]
  for(let d=0;d<=b.length;d+=step/2){const q=point(b,d),k=key(q.x,q.z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push([d,q.x,q.z])}
  for(let d=0;d<=a.length;d+=step){
    const q=point(a,d);let best=null,g=near
    for(const i of [-10,10])for(const j of [-10,10])for(const [e,x,z] of cells.get(key(q.x+i,q.z+j))||[]){const f=Math.hypot(x-q.x,z-q.z);if(f<g){g=f;best=e}}
    if(best!==null)out.push([d,best])
  }
  return out
}
// Seconds after its departure's start that the front of a train is at d metres: the moment it comes there, or, stay:
// the moment it goes on from there.
export function when(r,d,stay=false){
  const {arrive,legs,gone}=timetable(r),{stops}=r
  if(stay?d>=r.length:d>r.length)return gone
  if(d<=stops[0])return !stay||d<stops[0]?0:r.waits[0]
  let i=0;while(i<stops.length-1&&(stay?stops[i+1]<=d:stops[i+1]<d))i++
  const {v,T}=legs[i],L=(i+1<stops.length?stops[i+1]:r.length)-stops[i],x=d-stops[i],go=arrive[i]+r.waits[i]
  if(!T||x>=L)return stay&&i===stops.length-1?gone:go+T
  if(x<=v*v/3.2)return go+Math.sqrt(2*x/1.6)
  if(x<=L-v*v/2.4)return go+v/1.6+(x-v*v/3.2)/v
  return go+T-Math.sqrt(2*(L-x)/1.2)
}
// The seconds two lines are on a shared point together, summed over their shared points: 0 is a timetable without a
// meeting. spare: seconds the one has to be gone before the other comes.
export function overlap(a,b,pairs,spare=0){
  let sum=0;const H=Math.min(every(a),every(b)),A=long(a)+2,B=long(b)+2,shift=(b.offset||0)-(a.offset||0)
  for(const [d,e] of pairs){
    const a0=when(a,d-2),a1=when(a,d+A,true),b0=when(b,e-2)+shift,b1=when(b,e+B,true)+shift
    const g=((b0-a0)%H+H)%H
    sum+=Math.max(0,a1-a0+spare-g)+Math.max(0,b1-b0+spare-(H-g))
  }
  return sum
}
// Every train on the line at second t, both kinds, as it is drawn: {name, speed, spine: points down its middle}.
export function all(routes,t,commuters=true){
  const out=[]
  for(const r of routes){
    const {gone}=timetable(r),set=trainSets[r.mode],H=every(r),n=((t-(r.offset||0))%H+H)%H
    for(let s=n;s<=gone;s+=H){
      const q=trip(r,s);if(!q)continue
      const spine=[];for(let i=0;i<set.n;i++){const c=pose(r,q.d-i*(set.L+.4)-set.L*.16,set.L*.68),x=Math.sin(c.a),z=Math.cos(c.a);for(let k=-.5;k<=.5;k+=.125)spine.push([c.x+x*k*set.L,c.z+z*k*set.L])}
      out.push({name:r.ref+' → '+r.to,vikerrong:true,speed:q.speed,spine})
    }
  }
  if(commuters)for(const q of balti.trains(t))out.push({name:'linnalähirong '+(q.track+1),id:q.id,speed:q.speed,way:q.way,spine:balti.cars(q).flatMap(c=>[-.5,-.375,-.25,-.125,0,.125,.25,.375,.5].map(k=>[c.x+Math.cos(c.a)*k*c.length,c.z-Math.sin(c.a)*k*c.length]))})
  return out
}
// Two trains closer than their width: [{a, b, x, z}] of a list of all().
export function touching(list,gap=2.9){
  const out=[]
  for(let i=0;i<list.length;i++)for(let j=0;j<i;j++){
    const p=list[i].spine,q=list[j].spine;if(Math.hypot(p[0][0]-q[0][0],p[0][1]-q[0][1])>200)continue
    const hit=p.find(([x,z])=>q.some(([u,v])=>Math.hypot(x-u,z-v)<gap))
    if(hit)out.push({a:list[i],b:list[j],x:hit[0],z:hit[1]})
  }
  return out
}
// A whole cycle second by second: [{a, b, x, z, from, seconds, moving}], a and b the names of the two.
export function clashes(routes,{commuters=true,step=1,from=0,cycle=hour}={}){
  const found=new Map()
  for(let t=from;t<from+cycle;t+=step)for(const {a,b,x,z} of touching(all(routes,t,commuters))){
    const k=[a.name,b.name].sort().join(' · ')+'|'+Math.round(x/3000)+','+Math.round(z/3000)
    if(!found.has(k))found.set(k,{a:a.name,b:b.name,x,z,from:t-from,seconds:0,moving:Math.max(a.speed,b.speed)>0})
    found.get(k).seconds+=step
  }
  return [...found.values()]
}
