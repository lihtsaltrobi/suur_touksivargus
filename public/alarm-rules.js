// B1525: the city's emergency alert. When a player does something truly wild that the SERVER saw itself (a robbery
// it settled over a big sum, the diamond heist it let through, a knockout streak it judged, the sea boss caught),
// a made-up crisis agency sends everyone a cell-broadcast style alert with that player's name and the city siren
// wails for a while. At most one alert per alarm.global for the whole city and one per alarm.perPlayer for a
// player. Pure rules for the server (server/alarm.mjs), the phone (alarm.js) and the tests; no real agency.
import {newsName} from './news-rules.js'
import {boss} from './seaboss-rules.js'
import {agency} from './parody-names.js'

export {agency}
export const title='HÄDAOHUTEADE'
// global/perPlayer: the rate limits (ms). rob: the least euros the server moved in one robbery. ko: n knockouts by
// one player within window. siren: how long the city siren wails (s); show: how long the banner stays (ms);
// text: the alert's length in code points; keep: alerts a phone remembers.
export const alarm={global:15*60e3,perPlayer:60*60e3,rob:500,ko:{n:4,window:3*60e3},siren:20,show:15e3,text:240,keep:20}

const euros=n=>n.toLocaleString('et-EE').replace(/\s/g,' ')+' €'
const cut=(s,n)=>{const c=[...String(s).replace(/\s+/g,' ').trim()];return c.length>n?c.slice(0,n-1).join('').trimEnd()+'…':c.join('')}

// The texts. Names stay in the nominative (Estonian names cannot be inflected safely): as a subject or after a
// colon. who: the names a text needs.
export const texts={
  rob:{who:['by','on'],list:[
    o=>o.by+' röövis just linlaselt '+o.on+' '+euros(o.n)+'. Palume kodanikel hoida rahakotti sokis ja vältida silmsidet.',
    o=>'Linnas tegutseb suurröövel '+o.by+': '+o.on+' jäi just ilma summast '+euros(o.n)+'. Ärge kandke sularaha. Kandke kartuleid, neid ta ei taha.',
    o=>'Suurrööv! '+o.by+' tühjendas taskud, kannatanu on '+o.on+'. Pangad panid igaks juhuks uksed liimiga kinni. Jääge rahulikuks.'
  ]},
  diamond:{who:['by','on'],list:[
    o=>o.by+' ja '+o.on+' viisid galeriist teemandid. Palume kodanikel kontrollida, kas nende sõrmused on alles.',
    o=>'Teemandirööv! Kahtlusalused '+o.by+' ja '+o.on+' liiguvad linnas säravate taskutega. Ärge vaadake otse taskusse: pimestab.',
    o=>'Galerii on kividest tühi. Süüdlased: '+o.by+' ja '+o.on+'. Valvuril palutakse lõunapausilt naasta.'
  ]},
  ko:{who:['by'],list:[
    o=>o.by+' on nokauteerinud '+o.n+' linlast kolme minutiga. Palume kodanikel kõndida ringiga ja hoida käed taskus.',
    o=>'Tänavatel liigub rusikatorm nimega '+o.by+': '+o.n+' nokauti kolme minutiga. Kiirabi palub võtta järjekorranumbri.',
    o=>o.by+' jagab nokauteid nagu flaiereid, juba '+o.n+' tükki. Varjuge lähimasse kohvikusse ja tellige midagi sooja.'
  ]},
  sea:{who:['by'],list:[
    o=>boss.short+' on tabatud! Kõige rohkem pauke andis '+o.by+'. Rannas võib esineda ootamatut juubeldamist ja kajakate paanikat.',
    o=>o.by+' ja meeskond püüdsid kinni piraadi nimega '+boss.short+'. Palume kodanikel mitte visata mütse kajakate pihta.',
    o=>'Lahel lõppes merelahing. Kangelane: '+o.by+'. '+boss.short+' viidi tagasi Aegna saarevanglasse, kajakad tähistavad valjult.'
  ]}
}
export const kinds=Object.keys(texts)
// The sign-off under every alert, like a real one's "follow the instructions".
export const signoff='Jääge rahulikuks ja peitke oma tõuksid.'

// Is what the server saw wild enough for an alert? o: the server's own numbers (n: euros moved or knockouts).
export function crazy(kind,o={}){
  const n=Number.isSafeInteger(o.n)?o.n:0
  if(kind==='rob')return n>=alarm.rob
  if(kind==='ko')return n>=alarm.ko.n
  if(kind==='diamond')return true
  if(kind==='sea')return o.caught===true
  return false
}
// The alert's text for kind from what the server saw, or null without a name it needs.
export function alertText(kind,o={},rand=Math.random){
  const t=Object.hasOwn(texts,kind)&&texts[kind]
  if(!t)return null
  const clean={by:newsName(o.by),on:newsName(o.on),n:Number.isSafeInteger(o.n)&&o.n>0?o.n:0}
  if(t.who.some(k=>!clean[k]))return null
  const line=t.list[Math.floor(rand()*t.list.length)%t.list.length](clean)
  return {text:cut(line+' '+signoff,alarm.text),who:clean.by}
}

// The siren's pitch: a slow rise and a quicker fall, again and again for secs seconds, as [seconds, hertz] points
// for linear ramps. lo/hi: the hertz at the bottom and top, cycle: one rise and fall in seconds.
export function sweep(secs=alarm.siren,{lo=320,hi=760,cycle=6}={}){
  const out=[[0,lo]]
  for(let t=0;t<secs;t+=cycle)out.push([t+cycle*.6,hi],[t+cycle,lo])
  return out
}
// How loud the siren is at time t of secs (0…1): a two-second swell, then a fade over the last four.
export const sirenLevel=(t,secs=alarm.siren)=>t<0||t>=secs?0:Math.min(1,t/2,(secs-t)/4)
// The alerts this phone remembers: newest first, no repeats, at most alarm.keep.
export function remember(list,a){
  if(!a||!Number.isSafeInteger(a.id)||typeof a.text!=='string')return list
  return [a,...list.filter(b=>b.id!==a.id)].slice(0,alarm.keep)
}
