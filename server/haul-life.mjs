// B2116: what the server keeps of a long-haul driver's life on the road (public/haul-life-rules.js): how tired they are, what happens on
// this haul and how it was answered, who came along, and who drives in one column. d: the driver's row and j: the haul under way, both of
// server/haul.mjs, which calls these. Money is only named here ({cost}); server/msg/haul.mjs moves it.
import * as L from '../public/haul-life-rules.js'
import {atStop} from '../public/haul-stops.js'

const whole=v=>Number.isFinite(v)?Math.max(0,v):0
export const kept=o=>({tired:Math.min(100,whole(o.tired)),tat:whole(o.tat),had:Array.isArray(o.had)?o.had.filter(id=>Object.hasOwn(L.events,id)):[],heard:Array.isArray(o.heard)?o.heard.filter(id=>L.riderIds.includes(id)):[]})
export const saved=d=>({tired:Math.round(d.tired*10)/10,tat:d.tat,had:d.had,heard:d.heard})
const openOf=j=>j?.ev?.find(e=>e.st===1)||null
const tire=(d,n)=>{d.tired=Math.max(0,Math.min(L.tired.most,d.tired+n))}

// The haul begins to roll: what it will bring.
export function begin(d,j,r=Math.random){
  j.ev=L.plan(r,{n:d.n,had:d.had,ferry:j.ferry});j.evEnd=-1e9
  const e=j.ev.find(e=>e.id==='haal');if(e){let l=L.riderIds.filter(id=>!d.heard.includes(id));if(!l.length){d.heard=[];l=L.riderIds}e.who=l[Math.min(l.length-1,Math.floor(r()*l.length))]}
}
// Away from the wheel the tiredness goes, also while nobody is there.
export function rested(d,now,ride){if(!ride&&d.tat)tire(d,-L.tired.away(Math.max(0,now-d.tat)/1000));d.tat=now}
// Once a second on the road. m: metres driven since the last time; q: {left, from, quay} as in haul-life-rules.js opens. True: something came.
export function onRoad(d,j,m,q,now){
  tire(d,m/1000*L.tired.perKm)
  if(!j.ev||openOf(j))return false
  const at={...q,since:j.since,skipped:!!j.skipped,gap:j.rolled-(j.evEnd??-1e9),rested:!!j.rested}
  for(const [i,e] of j.ev.entries())if(L.opens(e,i,at)){e.st=1;j.evAt=now;j.rested=false;return true}
  return false
}
function apply(d,j,way,now){
  if(way.sec)j.used+=way.sec
  if(way.harm)j.harm+=way.harm
  if(way.tired)tire(d,way.tired)
}
// What the driver does about it: {error} | {cost, must, done()} | null. must: it is not a wish, so an empty purse is let off.
export function answer(d,j,p,o,now){
  const e=openOf(j);if(!e||o.id!==e.id)return null
  const way=L.wayOf(e.id,o.way);if(!way)return null
  if(o.way>=0&&now-(j.evAt||0)<(way.taps?way.taps*250:L.least*1000))return null
  if(o.way>=0&&d.lorry&&Math.hypot(p.x-d.lorry.x,p.z-d.lorry.z)>90)return {error:'Rekka jäi kaugele'}
  const fine=o.way>=0?L.fineOf(e.id,j.fast):0,cost=(way.cost||0)+fine
  return {cost,must:o.way===-1||fine>0,done(){
    e.st=2;j.evEnd=j.rolled;apply(d,j,way,now);if(fine)j.fast=0
    if(way.take)j.hitch={id:e.who||L.riderIds[0],from:Math.round(j.rolled)}
    return {did:'life',id:e.id,way:o.way,fine}
  }}
}
// A nap, coffee, a meal.
export function rest(d,j,p,o,now){
  const q=Object.hasOwn(L.rests,o.rest)?L.rests[o.rest]:null;if(!q)return null
  if(Math.abs(p.speed||0)>.6)return {error:'Peatu enne'}
  if(openOf(j))return {error:'Enne vaata, mis tee peal juhtus'}
  if(q.stop){if(!atStop(p.x,p.z))return {error:'Süüa saab teepeatuses'}}
  else if(!d.lorry||p.ride!=='Rig'&&Math.hypot(p.x-d.lorry.x,p.z-d.lorry.z)>8||p.ride&&p.ride!=='Rig')return {error:'Uinak käib rekka kabiinis'}
  if(d.tired<5)return {error:'Oled puhanud, uni ei tule'}
  return {cost:q.cost,done(){tire(d,-q.down);if(j?.step==='road'){j.used+=q.sec;j.rested=true}return {did:'rest',rest:o.rest}}}
}
export const skipped=(d,j)=>tire(d,L.tired.skip(j.m))
// The haul is at the dock: what was left open has had its effect, who came along gets out.
export function arrive(d,j){
  const e=openOf(j);if(e){e.st=2;apply(d,j,L.events[e.id].pass,0)}
  if(!j.hitch)return null
  d.exp+=L.company;if(!d.heard.includes(j.hitch.id))d.heard.push(j.hitch.id)
  return j.hitch.id
}
export const over=(d,j)=>{if(j.ev)d.had=j.ev.map(e=>e.id)}
export function seen(d,j){const e=openOf(j);return {tired:Math.round(d.tired),life:e?{id:e.id,who:e.who,fast:L.fineOf(e.id,j.fast)>0}:null,hitch:j?.hitch||null}}

// ---- Columns: which hauls drive as one, and how far each has come. In memory only: after a restart they drive on without the extra.
export function columns(all){
  const drove=new Map() // column → the rows that have driven their part
  const of=c=>c?[...all.values()].filter(d=>d.job?.col===c):[]
  return {
    of,
    // Whether p's driver d can drive with the driver h: '' or why not.
    why(d,h){
      const j=h?.job;if(!j||h===d||!h.seen)return 'Seda vedu enam ei ole'
      if(d.job)return 'Üks vedu on juba pooleli'
      if(j.from!==d.at)return 'Kolonn läheb teisest hoovist'
      if(j.step==='over'||j.skipped||j.rolled>1500)return 'Kolonn on juba kaugel'
      return of(j.col).length>=L.column.most?'Kolonnis on juba '+L.column.most+' rekkat':''
    },
    drives(d,j){if(j.col&&j.rolled>=L.column.drove){let s=drove.get(j.col);if(!s)drove.set(j.col,s=new Set());s.add(d.k)}},
    extra(d,j){const s=j.col&&drove.get(j.col);return s?.has(d.k)?L.extra(s.size-1):0},
    tidy(){for(const c of drove.keys())if(!of(c).length)drove.delete(c)}
  }
}
