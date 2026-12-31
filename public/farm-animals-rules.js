// B1562: farm animals at Lapitalu (farm-rules.js, B1561). A player with a plot set may buy a cow, sheep and hens at
// the made-up Loomaturg stall at the farm. They belong to that set (the server keeps them with its beds), graze in the
// shared paddock south of the fields by day and sleep in the barn beside it. Fed once a game day at the set's trough,
// they give milk (cow), wool (sheep, every other day) and eggs (hens); forgetting to feed only makes the yield smaller.
// Nothing dies, starves or suffers: a hungry animal simply gives less. At dusk a fed animal goes into the barn by
// itself; the others are driven in with E ("Aja lauta"). Pure rules, so node tests and the server can import them.
import {dayMs,cityEpoch,cityMinutes} from './clock.js'

// price in euros; most per set; every: game days between two collections; full: the yield when fed every day;
// item: what it gives (pantry ingredient, or a stores good for wool); verb: the E prompt for collecting.
export const kinds={
  lehm:{name:'Lehm',many:'lehma',price:180,most:1,every:1,full:3,item:'piim',verb:'Lüpsa lehma',word:'piima'},
  lammas:{name:'Lammas',many:'lammast',price:70,most:2,every:2,full:2,item:'vill',verb:'Püga lambaid',word:'villa'},
  kana:{name:'Kana',many:'kana',price:15,most:3,every:1,full:2,item:'munad',verb:'Korja munad',word:'mune'},
}
// A game day runs from 06:00 to 06:00 on the city clock, so one evening and the night after it are the same day.
const minuteMs=dayMs/1440
export const dayOf=t=>Math.floor(((t-cityEpoch)/minuteMs+720-360)/1440)
export const clockOf=t=>cityMinutes(t)
// Evening and night: from 20:00 until 05:00 the animals are in the barn (fed) or waiting to be driven in.
export const evening=t=>{const m=clockOf(t);return m>=1200||m<300}

// ---- The place, in Lapitalu's local frame (x east, z south): the paddock south of the plot posts, the barn east of
// it sharing its east fence (the door in that wall), the stall west of it. One trough per plot set along the
// paddock's north fence, under that set's field beds.
export const paddock={x0:-15,x1:3,z0:7,z1:14}
export const barn={x0:3,x1:11,z0:7,z1:13,h:2.6,ridge:4.2,door:{z:10.5,w:2}}
export const stall={x:-19,z:9,w:2.6,d:1.4} // Loomaturg, its counter facing east
export const stallSpot={x:-17.2,z:9}
export const troughAt=i=>({x:-13+4.5*i,z:paddock.z0+.5})
export const troughSpot=i=>({x:-13+4.5*i,z:paddock.z0-.7})
export const near=(q,o,r)=>Math.hypot(q.x-o.x,q.z-o.z)<=r
export function troughNear(q,sets=4){
  for(let i=0;i<sets;i++)if(near(q,troughSpot(i),1))return i
  return -1
}
export const most=Object.values(kinds).reduce((n,c)=>n+c.most,0) // animals in one set at most
// Where animal j of set i sleeps: three rows of eight places inside the barn.
export function stallAt(i,j){
  const n=(i*most+j)%24,col=n%8,row=Math.floor(n/8)
  return {x:barn.x0+.6+col*.95,z:barn.z0+1.1+row*1.9}
}

// ---- Where one grazes: a spot in the paddock from its own numbers and the clock, so that all see about the same (farm-animals.js walks it
// there). B2206: a cow left out for the night keeps to one spot and sleeps on her feet, and now and then she naps so by day.
export const hash=n=>{n=Math.imul(n^n>>>16,0x45d9f3b);n=Math.imul(n^n>>>16,0x45d9f3b);return ((n^n>>>16)>>>0)/4294967296}
const naps={night:240e3,day:80e3,share:.34}
function nap(i,j,t){
  const dark=evening(t),span=dark?naps.night:naps.day,b=Math.floor(t/span),u=hash(i*523+j*89+b*3571+(dark?7:3))
  return dark||u<naps.share?{dark,b:dark?-b:b,since:t/1000-b*span/1000,left:(b+1)*span/1000-t/1000,u}:null
}
export function spot(i,j,k,t){
  const n=k==='lehm'?nap(i,j,t):null,span=k==='kana'?6000:9000,b=n?n.b*5+1:Math.floor(t/span+hash(i*31+j)*7),r=n=>hash(i*977+j*131+b*7919+n)
  // Hens stay near the barn end, the bigger animals anywhere; a little away from the fence.
  const x0=k==='kana'?paddock.x1-7:paddock.x0+1,x1=paddock.x1-1
  return {x:x0+(x1-x0)*r(1),z:paddock.z0+1.2+(paddock.z1-paddock.z0-2.2)*r(2)}
}
// How deep cow j of set i sleeps on her feet at that spot, 0 awake .. 1; she has some seconds to walk there first.
export function sleep(i,j,t){
  const n=nap(i,j,t),ramp=v=>Math.max(0,Math.min(1,v)),w=n?hash(i*71+j*13+n.b*977+5):0
  if(!n)return 0
  if(!n.dark)return (.14+.2*w)*ramp((n.since-26)/8)*ramp((n.left-1)/4)
  return w<.12?0:Math.min(1,.4+.66*w)*ramp((n.since-26)/10)
}

// ---- One animal: {k, at (bought), fed (game day last fed), meals (feedings since the last collection), got (game day
// of the last collection), home (game day it was driven in)}.
export function buy(herd,k,t){
  if(!Object.hasOwn(kinds,k)||count(herd,k)>=kinds[k].most)return false
  const d=dayOf(t)
  herd.push({k,at:t,fed:d-1,meals:0,got:d,home:d-1});return true
}
export const count=(herd,k)=>herd.filter(a=>a.k===k).length
const num=Number.isFinite
export function reviveHerd(list){
  const out=[]
  if(!Array.isArray(list))return out
  for(const a of list){
    if(!a||typeof a!=='object'||!Object.hasOwn(kinds,a.k)||![a.at,a.fed,a.meals,a.got,a.home].every(num)||a.meals<0)continue
    if(count(out,a.k)>=kinds[a.k].most)continue
    out.push({k:a.k,at:a.at,fed:a.fed,meals:Math.min(a.meals,9),got:a.got,home:a.home})
  }
  return out
}
export const hungry=(a,t)=>a.fed<dayOf(t)
export const ready=(a,t)=>dayOf(t)-a.got>=kinds[a.k].every
// From 40 % of the full yield never fed to all of it fed every day, at least one.
export const yieldOf=a=>{const c=kinds[a.k];return Math.max(1,Math.round(c.full*(.4+.6*Math.min(1,a.meals/c.every))))}
// In the barn: in the evening, once fed that day or driven in.
export const inBarn=(a,t)=>evening(t)&&(a.fed===dayOf(t)||a.home===dayOf(t))

// ---- The steps on a whole herd; each returns what it did (false or nothing when there was nothing to do).
export function feed(herd,t){
  let n=0
  for(const a of herd)if(hungry(a,t)){a.fed=dayOf(t);a.meals++;n++}
  return n
}
// Every ready animal gives its yield; returns [{k, item, n}] (empty when none is ready).
export function collect(herd,t){
  const got=[]
  for(const a of herd)if(ready(a,t)){
    got.push({k:a.k,item:kinds[a.k].item,n:yieldOf(a)})
    a.got=dayOf(t);a.meals=0
  }
  return got
}
export function driveIn(herd,t){
  if(!evening(t))return 0
  let n=0
  for(const a of herd)if(!inBarn(a,t)){a.home=dayOf(t);n++}
  return n
}
// The one-key step at the trough: collect what is ready, feed the hungry, in the evening drive in the rest.
export function next(herd,t){
  if(!herd.length)return 'none'
  if(herd.some(a=>ready(a,t)))return 'collect'
  if(herd.some(a=>hungry(a,t)))return 'feed'
  if(evening(t)&&herd.some(a=>!inBarn(a,t)))return 'home'
  return 'wait'
}

// ---- Words.
export function what(herd,t){
  const c=herd.filter(a=>ready(a,t))
  const verbs=[...new Set(c.map(a=>kinds[a.k].verb))]
  return verbs.join(', ')||''
}
export const herdText=herd=>Object.keys(kinds).map(k=>[count(herd,k),k]).filter(([n])=>n)
  .map(([n,k])=>n+' '+(n>1?kinds[k].many:kinds[k].name.toLowerCase())).join(', ')||'loomi pole'
export function label(herd,t){
  const s=next(herd,t)
  if(s==='collect')return what(herd,t)
  if(s==='feed')return 'Sööda loomi'
  if(s==='home')return 'Aja lauta'
  if(s==='none')return 'Osta loomi Loomaturult'
  return evening(t)?'Loomad on laudas':'Loomad on söönud'
}
export const gotText=got=>got.map(g=>'+'+g.n+' '+kinds[g.k].word).join(', ')
