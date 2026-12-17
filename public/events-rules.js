// B897: player-organised shared events. Shared by the phone's Sündmused app and the server,
// which validates every field again, stores the events and counts the RSVPs.
import {project} from './projection.js'

export const plan={title:40,text:140,ahead:24*3600e3,late:60e3,lens:[30,60,120,180],perName:3,gap:60e3,max:60}
export const types=[
  {id:'pidu',name:'Pidu',icon:'🎉',color:0xff5fa2},
  {id:'liikumine',name:'Jooks / rattasõit',icon:'🚴',color:0x3ddc97},
  {id:'piknik',name:'Piknik',icon:'🧺',color:0x9bd85a},
  {id:'kontsert',name:'Kontsert',icon:'🎸',color:0x7fd6ff},
  {id:'paraad',name:'Paraad / rongkäik',icon:'🏳️‍🌈',color:0xff9a3c},
  {id:'malumang',name:'Mälumäng',icon:'❓',color:0x8f7bff},
  {id:'muu',name:'Muu',icon:'★',color:0xffd166},
]
export const typeOf=id=>types.find(t=>t.id===id)
const at=(id,name,lon,lat)=>{const [x,z]=project([lon,lat]);return {id,name,x,z}}
// Public spots a player can pick; 'here' takes the organiser's own position on the server.
export const places=[
  at('vabaduse','Vabaduse väljak',24.7445,59.4343),
  at('raekoja','Raekoja plats',24.7453,59.4372),
  at('toompark','Toompark',24.7390,59.4385),
  at('kadriorg','Kadrioru park',24.7905,59.4380),
  at('lauluvaljak','Lauluväljak',24.8122,59.4433),
  at('telliskivi','Telliskivi Loomelinnak',24.7286,59.44),
  at('pirita','Pirita rand',24.829,59.468),
  at('stroomi','Stroomi rand',24.689,59.4455),
  {id:'rapla',name:'Rapla klubi (Ööklubi Madhouse)',x:3873,z:48183}, // by concerts.js club; copied so the server skips art.js,
]
export const placeOf=id=>places.find(q=>q.id===id)
// Ready-made ideas, shown three at a time; choosing one only fills the form.
export const ideas=[
  {type:'paraad',place:'vabaduse',title:'Vikerkaare rongkäik · Pride-paraad',text:'Kõik on oodatud! Vikerkaarelipud, muusika ja rahulik rongkäik ümber Vabaduse väljaku.'},
  {type:'liikumine',place:'kadriorg',title:'Öine rattasõit ümber Kadrioru',text:'Tuled peale ja aeglane ring läbi pargi. Tõuks sobib ka.'},
  {type:'piknik',place:'toompark',title:'Piknik Toompargis',text:'Too tekk ja midagi head. Kohtume Snelli tiigi ääres.'},
  {type:'malumang',place:'rapla',title:'Mälumäng Rapla klubis',text:'Võistkonnad kuni neli inimest. Küsimused Eestist ja mängust.'},
  {type:'pidu',place:'pirita',title:'Rannapidu Pirital',text:'Muusika, võrkpall ja päikeseloojang.'},
  {type:'liikumine',place:'stroomi',title:'Hommikujooks Stroomi rannas',text:'Viis kilomeetrit rahulikus tempos, kõik jõuavad kohale.'},
  {type:'kontsert',place:'telliskivi',title:'Tänavakontsert Telliskivis',text:'Võta pill kaasa! Lava on kõigile avatud.'},
  {type:'kontsert',place:'lauluvaljak',title:'Ühislaulmine lauluväljakul',text:'Laulame koos tuntud laule. Sõnad on telefonis.'},
  {type:'pidu',place:'raekoja',title:'Tantsupidu Raekoja platsil',text:'Tantsime keskaegsete majade vahel kuni hilisõhtuni.'},
]
export const ideaPage=(n,size=3)=>Array.from({length:size},(_,i)=>ideas[(n*size+i)%ideas.length])

// Control characters out, whitespace folded; too long is an error, not a silent cut.
export const clean=s=>typeof s==='string'?s.replace(/\p{C}/gu,' ').replace(/\s+/g,' ').trim():''
const len=s=>[...s].length
export const key=name=>clean(name).toLowerCase()

// Check a create request. here: the organiser's position, used when place is 'here'.
export function validate(o,now,here){
  if(!o||typeof o!=='object')return 'Bad request'
  if(!typeOf(o.type))return 'Unknown type'
  const title=clean(o.title),text=clean(o.text??'')
  if(!title)return 'Title missing'
  if(len(title)>plan.title)return 'Title too long'
  if(len(text)>plan.text)return 'Description too long'
  let place
  if(o.place==='here'){
    if(!here||!Number.isFinite(here.x)||!Number.isFinite(here.z))return 'Not in the city'
    const near=places.map(q=>({q,d:Math.hypot(q.x-here.x,q.z-here.z)})).sort((a,b)=>a.d-b.d)[0]
    place={id:'here',name:near.d<600?near.q.name+' lähedal':'Kohtumispunkt kaardil',x:Math.round(here.x),z:Math.round(here.z)}
  }else{place=placeOf(o.place);if(!place)return 'Unknown place'}
  if(!Number.isSafeInteger(o.at)||o.at<now-plan.late||o.at>now+plan.ahead)return 'Start within the next 24 h'
  if(!plan.lens.includes(o.len))return 'Bad length'
  const clock=o.clock==='city'?'city':'real'
  if(clock==='city'&&!(typeof o.cityAt==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(o.cityAt)))return 'Bad city time'
  return {type:o.type,title,text,place:place.id,where:place.name,x:place.x,z:place.z,at:o.at,len:o.len,clock,cityAt:clock==='city'?o.cityAt:''}
}
export const endOf=e=>e.at+e.len*60e3
// The next moment a wall clock shows hh:mm, from the minutes it shows now (0..1439) and ms per minute.
export function nextAt(now,shown,hhmm,msPerMinute=60e3){
  const m=/^(\d\d):(\d\d)$/.exec(hhmm||'');if(!m)return null
  const want=+m[1]*60+ +m[2],ahead=((want-shown)%1440+1440)%1440
  return Math.round(now+ahead*msPerMinute)
}
export function tallinnMinutes(now){
  const [h,m]=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Tallinn',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now).split(':').map(Number)
  return h*60+m+(now%60e3)/60e3
}
export const tallinnTime=t=>new Intl.DateTimeFormat('et-EE',{timeZone:'Europe/Tallinn',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(t)
export function countdown(e,now){
  if(e.cancelled)return 'Tühistatud'
  if(now>=endOf(e))return 'Läbi'
  if(now>=e.at)return 'Käib praegu'
  const min=Math.ceil((e.at-now)/60e3)
  return min<60?'algab '+min+' min pärast':'algab '+Math.floor(min/60)+' h '+min%60+' min pärast'
}
