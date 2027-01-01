// B2412: the page "Mina" of the phone: what one has done, as pictures. Pure: mina.js draws it, tests/mina.test.mjs counts.
// Every figure the game keeps of a player has one row here and by it a place; a new one without a place fails the test.
import {counted} from './stats-rules.js'
import {ways} from './travel-rules.js'

// [id, name, icon, whether it has a page of its own here; else the app that is the page]
export const pages=[['tee','Teekond','route'],['maine','Maine','star','maine'],['raha','Raha','coin'],['kogud','Kogud','explorer'],['teod','Teod','check'],['kohad','Rekordid','scores','scores'],['aeg','Aeg','clock']]
// How a way is drawn: its icon, and the colours from the house, one each.
export const strip={jala:['run','#6fe0a6'],ujudes:['drop','#7fd4ff'],ratas:['ratas','#ffca28'],auto:['car','#ff9288'],uhis:['taxi','#c9a2ff'],paat:['boat','#3f9fe8'],ohk:['heli','#f2f5fa']}
// [id, page, name, icon]. Deeds (counted of stats-rules.js), ways (travel-rules.js) and the rest.
export const deedsShown=[['jobs','Tööd','work'],['careful','Viisakad sõidud','heart'],['taara','Taara Ennule','drop'],['kevadtuled','Kevadtuled','house'],['kaarsild','Kaarsillad','street'],
  ['npc','Jalakäijad pikali','face'],['police','Politseinikud pikali','otsitav'],['given','Mängijad pikali','friends'],['taken','Sind pikali','aed'],['crashes','Avariid','autod'],['wrecks','Lõhutud sõidukid','alerts'],['arrests','Vahistamised','plate']]
export const figures=[
  ...deedsShown.map(([id,name,icon])=>({id,page:'teod',name,icon})),
  ...ways.map(([id,name])=>({id,page:'tee',name,icon:strip[id]?.[0]})),
  {id:'today',page:'aeg',name:'Täna',icon:'clock'},{id:'week',page:'aeg',name:'Sel nädalal',icon:'clock'},{id:'all',page:'aeg',name:'Kokku',icon:'clock'},
  {id:'five',page:'maine',name:'Viis suunda',icon:'star'},{id:'log',page:'maine',name:'Viimased teod',icon:'star'},
  {id:'street',page:'teod',name:'Tänavarepp',icon:'street'},{id:'foes',page:'teod',name:'Vastased',icon:'weapon'},
  {id:'cash',page:'raha',name:'Taskus',icon:'coin'},{id:'bank',page:'raha',name:'Pangas',icon:'bankapp'},{id:'earned',page:'raha',name:'Teenitud 7 päevaga',icon:'coin'},
]
// What is kept and has no row: names of what nobody would find.
export const homeless=()=>[...counted,...ways.map(([k])=>k)].filter(k=>!figures.some(f=>f.id===k&&pages.some(p=>p[0]===f.page)))

// The strip of the way gone: the share of each by its square root, so that a walk is seen beside a flight; the longest first, none under 6 %.
export function shares(far){
  const l=ways.map(([k])=>[k,far[k]||0]).filter(([,m])=>m>0).sort((a,b)=>b[1]-a[1]),sum=l.reduce((n,[,m])=>n+Math.sqrt(m),0)
  if(!sum)return []
  const w=l.map(([k,m])=>[k,Math.max(.06,Math.sqrt(m)/sum)]),all=w.reduce((n,[,s])=>n+s,0)
  return w.map(([k,s])=>[k,s/all])
}
// The last seven days of what was earned, the oldest first: [{d, n, name}], days without anything too. list: [{d: whole days of 1970, n}].
const names=['N','R','L','P','E','T','K'] // day 0 was a Thursday
export const weekOf=(list,now)=>{const today=Math.floor(now/864e5);return Array.from({length:7},(_,i)=>{const d=today-6+i;return {d,n:(list||[]).find(e=>e.d===d)?.n||0,name:names[d%7]}})}
// Whole numbers short enough for a big figure: 950, 12 400, 1,2 mln.
export const short=n=>{n=Math.round(n||0);return n<1e6?String(n).replace(/\B(?=(\d{3})+$)/g,' '):(Math.floor(n/1e5)/10).toFixed(1).replace('.',',').replace(',0','')+' mln'}
// Time as a big figure: 45 min, 7 h, 128 h.
export const hours=ms=>{const m=Math.floor(Math.max(0,ms||0)/6e4);return m<60?m+' min':Math.floor(m/60)+' h'}
// Medals: how many boards one leads, is second and third on. all: {game: {mine: {rank}}} of scores.js.
export const medals=all=>{const n=[0,0,0];for(const a of Object.values(all||{}))if(a?.mine?.rank<=3)n[a.mine.rank-1]++;return n}
export const foesOf=(book,hot=()=>false)=>[...new Set([...Object.keys(book.lost),...Object.keys(book.beat)])].map(name=>({name,lost:(book.lost[name]||[0,0])[1],beat:(book.beat[name]||[0,0])[1],hot:hot(name)})).sort((a,b)=>b.hot-a.hot||b.lost+b.beat-a.lost-a.beat)
// One word under each big number of the first page.
export const under={aeg:'mängus',raha:'rahas',tee:'läbitud',teod:'tööd',kohad:'võidud',kogud:'leitud'}
export const words=text=>text.split(/\s+/).filter(w=>/\p{L}{2,}/u.test(w)).length
export const MOST=40 // words on the first page
