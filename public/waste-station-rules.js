// B2323: the waste stations of Estonia, where the real ones are (waste-station-data.js): how a yard is laid out, the ten kinds one sorts
// by, the things people bring, the piles somebody left in the woods, and the pay. Pure, for the page, the tool that finds the places
// (tools/waste-stations.mjs) and the tests. How it looks: waste-station-art.js; how it plays: waste-stations.js.
import {toWorld} from './props-rules.js'
import {stations as found} from './waste-station-data.js'

// ---- The kinds, each with its board's colours. big: an open container one drives up to.
export const kinds={
  papp:{name:'Papp ja paber',bg:'#2f6fb0',big:true},
  plast:{name:'Plast',bg:'#d8a81e',fg:'#20242a',big:true},
  metall:{name:'Metall',bg:'#66717b',big:true},
  puit:{name:'Puit',bg:'#8a5a2c',big:true},
  ehitus:{name:'Ehitusjäätmed',bg:'#a8482f',big:true},
  suur:{name:'Suurjäätmed',bg:'#4d3f73',big:true},
  klaas:{name:'Klaas',bg:'#2f7a4b'},
  elekter:{name:'Elektroonika',bg:'#c4581a'},
  ohtlik:{name:'Ohtlikud jäätmed',bg:'#c22f2f'},
  rehv:{name:'Rehvid',bg:'#20242a'}
}
// ---- What people bring: {id, name, k: where it goes, kg, why: what the attendant says of a wrong place}.
export const things=[
  {id:'kast',name:'Pappkastid',k:'papp',kg:4,why:'Papp on papp, ka siis, kui seal sees oli teler.'},
  {id:'lehed',name:'Vanad ajalehed',k:'papp',kg:9,why:'Uudised olid halvad, aga paber on hea.'},
  {id:'kanister',name:'Tühi kanister',k:'plast',kg:1,why:'Tühi ja puhas kanister läheb plasti.'},
  {id:'kelk',name:'Katkine plastkelk',k:'plast',kg:2,why:'Kelk on plastist. Mälestused viid koju.'},
  {id:'purgid',name:'Kast moosipurke',k:'klaas',kg:7,why:'Purgid lähevad klaasi. Moos enne ära süüa.'},
  {id:'pudel',name:'Kott klaaspudeleid',k:'klaas',kg:6,why:'Klaas läheb klaasi. Ma ei küsi, mis peol see oli.'},
  {id:'radiaator',name:'Malmradiaator',k:'metall',kg:34,why:'See on puhas malm. Metalli!'},
  {id:'raam',name:'Jalgrattaraam',k:'metall',kg:8,why:'Raam on metall, isegi kui ta oli kunagi sõber.'},
  {id:'pott',name:'Kõrbenud potid',k:'metall',kg:3,why:'Pott on metall. Supp oli vist süsi.'},
  {id:'tool',name:'Katkine tool',k:'puit',kg:5,why:'Kolme jalaga tool on puit.'},
  {id:'lauad',name:'Vanad lauad',k:'puit',kg:14,why:'Laud on puit. Naelad tulevad magnetiga välja.'},
  {id:'wc',name:'WC-pott',k:'ehitus',kg:22,why:'WC-pott on ehitusjääde. Portselan ei ole klaas.'},
  {id:'kivid',name:'Ämber kipsi ja telliseid',k:'ehitus',kg:18,why:'Kips ja tellis on ehitusjäätmed.'},
  {id:'teler',name:'Kineskoopteler',k:'elekter',kg:19,why:'Kõik, mis käis juhtmega seinas, on elektroonika.'},
  {id:'roster',name:'Röster',k:'elekter',kg:2,why:'Röster on elektroonika. Puru raputa enne välja.'},
  {id:'printer',name:'Printer',k:'elekter',kg:8,why:'Printer on elektroonika. Ja ei, see ei hakka enam tööle.'},
  {id:'aku',name:'Autoaku',k:'ohtlik',kg:15,why:'Aku sees on hape. Ohtlike juurde, ja kiiresti!'},
  {id:'varv',name:'Poolik värvipurk',k:'ohtlik',kg:3,why:'Poolik värv on ohtlik jääde. Tühi oleks metall.'},
  {id:'oli',name:'Vana mootoriõli',k:'ohtlik',kg:5,why:'Õli ei lähe kuhugi mujale kui ohtlike kappi.'},
  {id:'rehv',name:'Vana rehv',k:'rehv',kg:9,why:'Rehvidel on oma puur.'},
  {id:'madrats',name:'Vana madrats',k:'suur',kg:16,why:'Madrats on suurjääde. Kes seal peal magas, ei taha teada.'},
  {id:'vaip',name:'Rullis vaip',k:'suur',kg:12,why:'Vaip on suurjääde. Loodan, et seal sees kedagi ei ole.'}
]
export const thingOf=Object.fromEntries(things.map(t=>[t.id,t]))

// ---- A yard in its own metres: u to the right, v towards the street, where the gate is. The size follows from the room there is.
export const sizes={S:{w:26,d:18,step:3.15,len:4.6},M:{w:34,d:22,step:4.2,len:5.6},L:{w:46,d:28,step:4.9,len:6.2}}
export const gateWide=6.4,skipWide=2.35
const order=['papp','plast','metall','puit','ehitus','suur']
const plans=new Map()
// {w, d, gate:{u,v}, booth, scale:{u,v,w,d}, trailer:{u,v,a}, guard:{u,v}, spots:{kind:{u,v,a, at:{u,v}}}, fences:[[u0,v0,u1,v1]]}
// at: where one stands to throw it in.
export function plan(size){
  if(plans.has(size))return plans.get(size)
  const s=sizes[size],W=s.w/2,D=s.d/2,back=-D+s.len/2+.9,first=-W+2.3,spots={}
  order.forEach((k,i)=>{const u=first+i*s.step;spots[k]={u,v:back,a:0,w:skipWide,d:s.len,at:{u,v:back+s.len/2+.7}}})
  const shed=W-3.1,far=-D+2.5
  spots.elekter={u:shed,v:far,a:0,w:4.8,d:3.2,at:{u:shed,v:far+2.3}}
  const side=far+5
  spots.ohtlik={u:W-1.6,v:side,a:-Math.PI/2,w:3.2,d:1.5,at:{u:W-3.1,v:side}}
  spots.rehv={u:W-1.8,v:side+4,a:-Math.PI/2,w:2.8,d:2.2,at:{u:W-3.6,v:side+4}}
  spots.klaas={u:-W+1.5,v:back+s.len/2+3.4,a:Math.PI/2,w:4.2,d:1.5,at:{u:-W+3,v:back+s.len/2+3.4}}
  const g=0,o={
    size,w:s.w,d:s.d,gate:{u:g,v:D},spots,
    booth:{u:g+5.1,v:D-2.1,w:2.8,d:2.4},guard:{u:g+3.6,v:D-3.9},
    scale:{u:g,v:D-4.6,w:3.2,d:6.4},trailer:{u:-W+7,v:D-2.3,a:Math.PI/2},
    fences:[[-W,-D,W,-D],[-W,-D,-W,D],[W,-D,W,D],[-W,D,g-gateWide/2,D],[g+gateWide/2,D,W,D]]
  }
  plans.set(size,o);return o
}

// ---- The stations: {id, name, x, z, a, size, piles:[{x,z,a}], drive: where the way from the gate meets the street, or null}.
export const stations=found.map(([id,name,x,z,a,size,piles=[],drive=null])=>({id,name,x,z,a,size,drive,piles:piles.map(([x,z,a])=>({x,z,a}))}))
export const byId=Object.fromEntries(stations.map(s=>[s.id,s]))
export const at=(s,u,v,a=0)=>({...toWorld(s.x,s.z,s.a,u,v),a:s.a+a})
export function nearest(q,most=Infinity,list=stations){let best=null,d=most;for(const s of list){const l=Math.hypot(s.x-q.x,s.z-q.z);if(l<d){d=l;best=s}}return best}
// Which container somebody at (x, z) stands by.
export const reach={bin:2.6,talk:3,trailer:2.6,pile:3,car:4.6}
export function spotAt(s,x,z){
  const o=plan(s.size);let best=null,d=reach.bin
  for(const [k,q] of Object.entries(o.spots)){const w=at(s,q.at.u,q.at.v),l=Math.hypot(w.x-x,w.z-z);if(l<d){d=l;best=k}}
  return best
}

// ---- What there is to sort, from a number: the same for everybody who asks with the same one.
export function dice(seed){let s=(seed>>>0)||1;return ()=>{s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
export const hash=t=>{let h=2166136261;for(const c of String(t))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
// n things of at least five kinds, no thing twice.
export function mixed(seed,n){
  const r=dice(seed),left=[...things],out=[],seen=new Map()
  while(out.length<n&&left.length){
    const t=left.splice(Math.floor(r()*left.length),1)[0],had=seen.get(t.k)||0
    if(had&&seen.size<Math.min(5,n)&&left.length>=n-out.length)continue
    seen.set(t.k,had+1);out.push(t.id)
  }
  return out
}
export const trailerMany=8,bootMany=10
// A pile in the woods lies there again after some city days; which ones do, and what is in it, follows from the day.
export const pileOf=(s,i,day)=>{const seed=hash(s.id+':'+i+':'+Math.floor(day/2));return seed%4===0?[]:mixed(seed,4+seed%3)}

// ---- The pay. A helping hand with a neighbour's trailer: by the things put right. One's own load from a pile: a little more, for the way.
export const pay={start:4,right:2,all:4,pile:3,clean:5,most:45}
export function payFor({right=0,wrong=0,own=0,clean=0}){
  if(own)return Math.min(pay.most,Math.max(0,right*pay.pile+clean*pay.clean))
  return right?Math.min(pay.most,pay.start+right*pay.right+(wrong?0:pay.all)):0
}
