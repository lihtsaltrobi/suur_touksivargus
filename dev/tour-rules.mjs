// B1979: what the tour (tour.mjs) goes through and how it judges what it hears. Pure, for tests/tour.test.mjs.
import {towns,centres} from '../public/car-mix-rules.js'
import {placeOf} from '../public/events-rules.js'
export const tileOf=(x,z)=>[Math.round(x/300)*300,Math.round(z/300)*300]
const key=s=>tileOf(s.x,s.z).join()
// One stop to a tile: those after it only add their names to it.
export function merged(stops){
  const by=new Map()
  for(const s of stops){const k=key(s),had=by.get(k);if(had)had.also=(had.also||0)+1;else by.set(k,{...s})}
  return [...by.values()]
}
// n of a list, evenly spread through it, the same ones every time.
export const sample=(list,n)=>list.length<=n?[...list]:Array.from({length:n},(_,i)=>list[Math.floor((i+.5)*list.length/n)])
export const cut=(list,n)=>Array.from({length:Math.ceil(list.length/n)},(_,i)=>list.slice(i*n,i*n+n))
// Stops to a part: about a minute of them.
export const STOPS=12
// How the parts of a list look by turns, so that every kind of season, weather and light comes up.
export const looks=[
  {season:'winter',clock:'13:00',weather:'snow'},{season:'summer',clock:'13:00',weather:'clear'},
  {season:'autumn',clock:'23:00',weather:'rain'},{season:'spring',clock:'08:30',weather:'clear'},
  {season:'winter',clock:'22:00',weather:'clear'},{season:'summer',clock:'17:30',weather:'rain'},
]
// The places of the short check (tour.mjs --quick): where most start, and one of each kind of place.
export const quick=[
  ['Raekoja plats',623,120],['kontor',62,300],['Kristiine',-691,1206],['Kalamaja',372,-492],['Lasnamäe',2773,1000],['Kopli',-3784,-2506],
  ['Mustamäe',-1676,1086],['Narva mnt',1600,118],['Ülemiste',2990,1580],['Nõmme',-2544,6118],
].map(([name,x,z])=>({name,x,z}))
const square=quick[0],song=placeOf('lauluvaljak')
const town=name=>{const t=towns.find(t=>t[0]===name);return {name,x:t[1],z:t[2]}}
// The days that bring something of their own, with where it is to be seen.
export const days=[
  {name:'turg-paev',at:'2026-12-23T11:00:00Z',clock:'13:00',weather:'snow'},{name:'turg-oo',at:'2026-12-23T19:00:00Z',clock:'21:00'},
  {name:'aastavahetus',at:'2026-12-31T21:58:00Z',clock:'23:58'},{name:'veebruar',at:'2027-02-24T07:00:00Z',clock:'09:00',weather:'snow'},
  {name:'volbrioo',at:'2027-04-30T18:30:00Z',clock:'21:30'},{name:'jaanioo',at:'2027-06-23T20:00:00Z',clock:'23:00'},
  {name:'laulupidu',at:'2027-07-03T15:00:00Z',clock:'18:00'},{name:'august',at:'2027-08-20T20:00:00Z',clock:'23:00',weather:'rain'},
  {name:'halloween',at:'2027-10-31T18:00:00Z',clock:'20:00',weather:'rain'},
]
const dayStops=()=>[square,{name:'kontor',x:62,z:300},{name:song.name,x:song.x,z:song.z},town('Haapsalu'),town('Pärnu')]
// All parts: {name, at?, season?, clock, weather, stops:[{name,x,z}]} or {…, rooms|missions}.
export function parts({spots,kinds}){
  const out=[],line=(name,stops,from=0)=>cut(stops,STOPS).forEach((stops,i)=>out.push({name:name+'-'+(i+1),...looks[(i+from)%looks.length],stops}))
  line('linnad',merged([...towns.map(([name,x,z])=>({name,x,z})),...centres.map(([x,z],i)=>({name:'suurlinn '+(i+1),x,z}))]))
  line('kohad',merged(spots.map(s=>{const [x,z]=s.player||s.look||[s.cam[0],s.cam[2]];return {name:s.name,x,z}})),1)
  const of=(kind,n)=>sample(kinds[kind]||[],n).map(([label,x,z])=>({name:kind+': '+String(label).split(' · ')[0],x,z}))
  line('liigid',merged([...of('landmarks',20),...of('grades',10),...of('bridges',8),...of('footbridges',4),...of('buildings',6),...of('fuel',6),...of('places',10),...of('roads',8)]),2)
  for(const d of days)out.push({weather:'clear',...d,name:'aeg-'+d.name,stops:dayStops()})
  for(const [i,rooms] of ['mangud-1','mangud-2','poed','majad'].entries())out.push({name:'ruumid-'+rooms,...looks[i%looks.length],rooms})
  out.push({name:'missioonid',...looks[1],missions:true})
  return out
}
// --part by its whole name, or by the beginning of several.
export const pick=(all,names)=>names?.length?all.filter(p=>names.some(n=>p.name===n||p.name.startsWith(n+'-'))):all

// ---- What was heard. Offline the city asks for what only the web has: those answers are no fault.
const away=/^\/(streets|houses|photo|news|media|voice|cover|water|terrain|atlas|hybrid2)\b/
const noise=[/^Failed to load resource/,/GL Driver Message/,/GPU stall due to ReadPixels/,/^performance warning: READ-usage/,/^\[\.WebGL-/,/^(streets|houses|photo|cover|water) (Failed|offline)/]
// 'error' fails the check, 'warn' is only listed, null is of no interest.
export function judge({kind,text='',status,path=''}){
  if(kind==='page')return 'error'
  if(kind==='request')return status>=500||status>=400&&!away.test(path)?'error':null
  if(noise.some(r=>r.test(text)))return null
  return kind==='error'||/^tile\b/.test(text)?'error':'warn'
}
// The same line from the same place once, with how many times: rows {level, text, at, n}.
export function tally(rows,level,text,at){
  const said=text.replace(/\s+/g,' ').slice(0,300),had=rows.find(r=>r.level===level&&r.text===said&&r.at===at)
  if(had)had.n++;else rows.push({level,text:said,at,n:1})
  return rows
}
export const failed=results=>results.some(r=>r.crash||r.rows.some(q=>q.level==='error'))
const pad=(s,n)=>String(s).padEnd(n)
export function summary(results){
  const lines=[pad('osa',22)+pad('peatusi',9)+pad('vigu',6)+pad('hoiatusi',10)+pad('valmis s (kesk/max)',22)+pad('ehitus ms (max)',17)+'aeg s']
  for(const r of results){
    const e=r.rows.filter(q=>q.level==='error').length,w=r.rows.length-e,ms=r.stops.map(s=>s.ms).filter(Number.isFinite).sort((a,b)=>a-b),s=v=>(v/1000).toFixed(1)
    lines.push(pad(r.name,22)+pad(r.stops.length,9)+pad(r.crash?'KATKES':e,6)+pad(w,10)+pad(ms.length?s(ms[ms.length>>1])+' / '+s(ms.at(-1)):'-',22)+pad(Math.max(0,...r.stops.map(s=>s.build||0)),17)+(r.took/1000).toFixed(0))
  }
  const rows=results.flatMap(r=>r.rows.map(q=>({...q,part:r.name}))).sort((a,b)=>(a.level==='warn')-(b.level==='warn'))
  if(rows.length)lines.push('')
  for(const q of rows)lines.push((q.level==='error'?'VIGA   ':'hoiatus ')+q.part+' · '+q.at+(q.n>1?' ×'+q.n:'')+': '+q.text)
  return lines.join('\n')
}
