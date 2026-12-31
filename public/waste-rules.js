// B2107: a round of the bin lorry: the yard of the firm Kolm Kotti, where it is taken, its stops, what is odd about them, what turns up
// in the rubbish, the weighbridge and the pay. Pure, for the page, the server (server/waste.mjs) and the tests. The bin itself is
// waste-bin-rules.js, the lorry's lift and press waste-lorry-rules.js, the stops' places waste-places.js (tools/waste-places.mjs).
import {toWorld} from './props-rules.js'
import {places} from './waste-places.js'
import {weight,own} from './waste-bin-rules.js'
import {clamp} from './plain-math.js'

export const firm='Kolm Kotti',boss='Ülo Kolk'
// ---- The two places. The tip lies beside the real waste station of Suur-Sõjamäe (B2323). In their own metres u is to the right and v towards one (a: the way they look).
export const yard={x:6524.5,z:921.3,a:-1.922,street:'Betooni'},tip={x:7145.3,z:2138.2,a:1.541,street:'Suur-Sõjamäe'}
export const at=(q,u,v,a=0)=>({...toWorld(q.x,q.z,q.a,u,v),a:q.a+a})
export const bossAt=at(yard,-6.6,-1.6,Math.PI*.75),bays=[-1.4,2.2,-5,5.6].map(v=>at(yard,5,v,-Math.PI/2)) // where the firm's lorries stand
export const weigh={u:11,v:3,w:3.4,d:11},pit={u:-13,v:5,w:9,d:7}
// A lorry on the weighbridge, or with its tail over the pit.
const local=(q,x,z)=>{const dx=x-q.x,dz=z-q.z,c=Math.cos(q.a),s=Math.sin(q.a);return [dx*c-dz*s,dx*s+dz*c]}
export function onScale(v,slack=0){const [x,z]=local(tip,v.x,v.z);return Math.abs(x-weigh.u)<1.3+slack&&Math.abs(z-weigh.v)<2.6+slack}
export function atPit(v,slack=0){
  const t=toWorld(v.x,v.z,v.a,0,5),[x,z]=local(tip,t.x,t.z);return Math.abs(x-pit.u)<pit.w/2-.4+slack&&Math.abs(z-pit.v)<pit.d/2+slack
}
export const reach={talk:3.2,server:7,bin:1.9,serverBin:4.2,home:4,stop:26,see:260,crew:900}
export const crewMost=2

// ---- What is odd at a stop.
export const troubles=['auto','kass','kinni','naaber','jooksja']
export const needs={auto:3,kinni:4} // knocks on the window, kicks at a bin that is stuck
// What turns up when a bin is tipped. The good is paid with the round; the odd is the player's to keep, to throw or to hand to the boss,
// and what they did is written down (server/waste.mjs): the story comes in a later row.
export const good=[['raadio','töötav raadio',7],['jalgratas','laste jalgratas',12],['kohvimasin','kohvimasin',10],['lamp','laualamp',5],['pudelid','kast taarat',6],['kell','seinakell',8]]
export const odd=[['kohver','Lukus kohver','Kohver on lukus ja raske. Keegi on nime maha kraapinud.'],['kott','Liiga raske kott','Kott on kaks korda raskem, kui prügi olla saab. Sõlm on tehtud väga hoolega.'],['raamat','Kaustik nimedega','Nimed, summad ja linnukesed. Viimase nime taga linnukest ei ole.']]
export const choices={jata:'Jätan endale',press:'Pressi',boss:'Viin bossile'}
export const goodOf=Object.fromEntries(good.map(q=>[q[0],q])),oddOf=Object.fromEntries(odd.map(q=>[q[0],q]))

// ---- A round from a number: the same number is the same round everywhere.
export function dice(seed){let s=(seed>>>0)||1;return ()=>{s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const colours=[0x3d4a3f,0x2f3b46,0x5a5f63,0x2f6b4a]
// Not sort with a random answer: every browser and the server ask it in another order, and deal another round.
const mixed=(list,r)=>{const o=[...list];for(let i=o.length-1;i>0;i--){const k=Math.floor(r()*(i+1));[o[i],o[k]]=[o[k],o[i]]}return o}
export function round(seed,{cold=false}={}){
  const r=dice(seed),d=places[Math.floor(r()*places.length)],n=6+Math.floor(r()*4),left=d.stops.map((_,i)=>i),picked=[]
  while(picked.length<n&&left.length)picked.push(left.splice(Math.floor(r()*left.length),1)[0])
  // In the order one drives: always on to the nearest.
  const list=[];let x=yard.x,z=yard.z
  while(picked.length){
    let k=0;for(let i=1;i<picked.length;i++)if(Math.hypot(d.stops[picked[i]].x-x,d.stops[picked[i]].z-z)<Math.hypot(d.stops[picked[k]].x-x,d.stops[picked[k]].z-z))k=i
    const i=picked.splice(k,1)[0];list.push(i);x=d.stops[i].x;z=d.stops[i].z
  }
  const odds=mixed(troubles,r),where=mixed(list.map((_,i)=>i),r).slice(0,3)
  const stops=list.map((i,k)=>({...d.stops[i],i,trouble:where.includes(k)?odds[where.indexOf(k)]:''}))
  const bins=[]
  stops.forEach((q,k)=>{
    const two=q.trouble!=='auto'&&r()<.42
    for(let j=0;j<(two?2:1);j++){
      const mood=r(),fill=mood<.2?.06+.1*r():mood<.55?.4+.25*r():.78+.22*r(),u=j?.78:0
      bins.push({stop:k,x:q.x+Math.cos(q.a)*u,z:q.z-Math.sin(q.a)*u,a:q.a+Math.PI,kg:weight(fill),squeak:q.trouble==='naaber'&&!j||r()<.3,colour:colours[Math.floor(r()*colours.length)],trouble:j?'':q.trouble==='kass'||q.trouble==='kinni'?q.trouble:'',find:''})
    }
  })
  // One thing of worth on most rounds, an odd one on every third or so; never both in one bin.
  const free=mixed(bins.map((_,i)=>i),r)
  if(r()<.75)bins[free[0]].find=good[Math.floor(r()*good.length)][0]
  if(r()<.38&&free.length>1)bins[free[1]].find=odd[Math.floor(r()*odd.length)][0]
  return {seed,district:d.id,name:d.name,cold,stops,bins,long:length(stops)}
}
// The way of a round in metres as the crow flies, and the time it should be done in (ms): streets are a third longer.
export function length(stops){let x=yard.x,z=yard.z,n=0;for(const q of [...stops.map(q=>({x:q.lorry[0],z:q.lorry[1]})),tip]){n+=Math.hypot(q.x-x,q.z-z);x=q.x;z=q.z}return Math.round(n)}
export const allowed=q=>Math.round((q.long*1.35/9.5+q.bins.length*52+q.stops.length*12+100)*1000)

// ---- The pay: by the weight on the bridge, less for lateness; bins put back and good done add a little.
export const pay={base:12,ton:78,tidy:1,car:2,cat:2,neighbour:2,runner:3,late:.35,share:.7,most:120}
// q: {kg: what the bridge says, tidy: bins back at the wall, fixed: troubles solved, worth: finds, late: ms over the time, crew}.
export function payFor(q){
  const late=clamp(q.late/300000,0,1)*pay.late
  const all=(pay.base+pay.ton*q.kg/1000)*(1-late)+q.tidy*pay.tidy+q.fixed.reduce((n,k)=>n+({auto:pay.car,kass:pay.cat,naaber:pay.neighbour,jooksja:pay.runner,kinni:0}[k]||0),0)+(q.worth||0)
  // Two get seven tenths each: it goes faster together.
  return q.kg<1?0:Math.min(pay.most,Math.max(1,Math.round(all*(q.crew>1?pay.share:1))))
}
export const rubbish=kg=>Math.max(0,kg-own)
export const clock=ms=>{const s=Math.max(0,Math.round(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
