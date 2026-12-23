// B1698: health insurance by work, the three-day rule and the Töötukassa. Pure rules, shared by the server that keeps
// the record of each identity (server/tookassa.mjs), the page (tookassa.js, employ.js) and the tests.
//
// Insured is who has a job or is registered as unemployed. Everybody starts employed at Industry62. The boss lets one go
// for taking the car (bosscar-rules.js) or for RULES.idle game days without work. Without a job, RULES.runs finished runs
// of the same board job (work-rules.js) give a contract there, under the same rule; or one registers at a Töötukassa
// and signs in there every two game days.
// All of it counts time in the game only: a day counts when the player was there for `fair` of it and still there when it
// ended, and the visits' clock stands still while they are away. So nobody loses anything by not playing.
import {dayMs,cityEpoch} from './clock.js'
import {byId} from './work-rules.js'
import {wait} from './bosscar-rules.js'

export const home='industry62'
// fair: a working day, eight hours of the city's clock (15 real minutes). gap: how long one may be gone (a reload, a deploy)
// for the day to go on. early: how long before its end a visit may be made. step: the longest stretch one look may add.
export const RULES={fair:dayMs/3,idle:3,runs:3,visit:2*dayMs,early:dayMs,benefit:20,gap:120e3,step:15e3}
// The board jobs that give a contract; the courier's parcels are Industry62's own.
export const contracts=['taxi','care','windows','leaflets']
export const works=['desk','courier',...contracts]
export const mailMost=6
// City days turn at midnight; the epoch is a noon.
export const dayOf=(now,epoch=cityEpoch)=>Math.floor((now-epoch)/dayMs+.5)

// job: '' without one. day, played, worked: today. idle: days in a row without work. runs: finished ones since the job
// went. fired, times: from Industry62, when and how often. reg: null, or the time in the game left to the next visit and
// whether the reminder went. at: the last look. mail: the last messages, {k, job, at}.
export const fresh=()=>({job:home,day:0,played:0,worked:false,idle:0,runs:{},fired:0,times:0,reg:null,at:0,mail:[]})
const kinds=['warn1','warn2','idle','car','contract','remind','lapsed','hired']
const jobOk=j=>j===home||contracts.includes(j)
const num=(v,most,d=0)=>Number.isFinite(v)&&v>=0?Math.min(v,most):d
export function revive(s){
  const o=fresh()
  if(!s||typeof s!=='object')return o
  if(s.job===''||jobOk(s.job))o.job=s.job
  o.day=Math.floor(num(s.day,1e9));o.played=num(s.played,dayMs);o.worked=s.worked===true
  o.idle=Math.floor(num(s.idle,RULES.idle-1));o.fired=num(s.fired,1e15);o.times=Math.floor(num(s.times,1e9));o.at=num(s.at,1e15)
  if(s.runs&&typeof s.runs==='object')for(const id of contracts)if(Number.isInteger(s.runs[id])&&s.runs[id]>0)o.runs[id]=Math.min(s.runs[id],RULES.runs-1)
  if(!o.job&&s.reg&&typeof s.reg==='object'&&s.reg.left>0)o.reg={left:num(s.reg.left,RULES.visit),told:s.reg.told===true}
  if(Array.isArray(s.mail))o.mail=s.mail.filter(m=>m&&kinds.includes(m.k)&&(m.job===''||jobOk(m.job))&&Number.isFinite(m.at)).slice(-mailMost).map(({k,job,at})=>({k,job,at}))
  return o
}
// The first record of an identity from before: who was fired (progress key 'tookoht') is without a job, the rest employed.
export function first(old,now){
  const s=fresh()
  s.day=dayOf(now)
  if(old?.fired>0){s.job='';s.fired=Math.min(old.fired,now);s.times=Math.floor(num(old.times,1e9,1))||1}
  return s
}
export const cover=s=>s.job?'job':s.reg?'reg':'' // why one is insured, '' not
export const insured=s=>!!cover(s)

// Each of these changes the record and returns the messages it brings, [{k, job}].
function tell(s,k,now,job=s.job){
  const m={k,job,at:now}
  s.mail=[...s.mail,m].slice(-mailMost)
  return m
}
const lose=s=>{s.job='';s.idle=0;s.runs={};s.reg=null}
const take=(s,job)=>{s.job=job;s.idle=0;s.worked=true;s.runs={};s.reg=null} // the day one is hired counts as worked
// One look at a player who is in the game now (not away): the time since the last one, and the day when it turned.
export function tick(s,now){
  const out=[],d=dayOf(now),since=now-s.at
  if(d!==s.day){
    // A day the player was not there to the end of does not count, whatever came before.
    if(d===s.day+1&&since<=RULES.gap&&s.job&&!s.worked&&s.played>=RULES.fair){
      s.idle++
      if(s.idle<RULES.idle)out.push(tell(s,'warn'+s.idle,now))
      else{
        const job=s.job
        lose(s);if(job===home){s.fired=now;s.times++}
        out.push(tell(s,'idle',now,job))
      }
    }
    s.day=d;s.played=0;s.worked=false
  }
  const dt=since>0&&since<=RULES.step?since:0
  s.at=now;s.played+=dt
  if(s.reg){
    s.reg.left-=dt
    if(s.reg.left<=0){s.reg=null;out.push(tell(s,'lapsed',now))}
    else if(!s.reg.told&&s.reg.left<=RULES.early){s.reg.told=true;out.push(tell(s,'remind',now))}
  }
  return out
}
// A finished piece of work: a desk ticket, a parcel, a run of a board job.
export function work(s,what,now){
  if(!works.includes(what))return []
  if(s.job){s.worked=true;s.idle=0;return []}
  if(!contracts.includes(what))return []
  s.runs[what]=(s.runs[what]||0)+1
  if(s.runs[what]<RULES.runs)return []
  take(s,what)
  return [tell(s,'contract',now)]
}
// The boss's car. Only his own people can be fired for it.
export function carTaken(s,now){
  if(s.job!==home)return []
  lose(s);s.fired=now;s.times++
  return [tell(s,'car',now,home)]
}
export const left=(s,now)=>s.fired?Math.max(0,s.fired+wait-now):0
export function rehire(s,now){
  if(s.job===home||left(s,now))return false
  take(s,home);s.fired=0;tell(s,'hired',now)
  return true
}
export function register(s){
  if(s.job||s.reg)return false
  s.reg={left:RULES.visit,told:false}
  return true
}
// A visit: 'none' when not registered, 'early' when it is not time yet, else 'ok' and the benefit is due.
export function visit(s){
  if(!s.reg)return 'none'
  if(s.reg.left>RULES.early)return 'early'
  s.reg={left:RULES.visit,told:false}
  return 'ok'
}
// When the next visit is due: 2 the day after tomorrow, 1 tomorrow, 0 today.
export const due=s=>!s.reg?null:s.reg.left>RULES.early?2:s.reg.left>RULES.early/3?1:0
// What the page gets: no clocks it could misread, only what to show.
export const view=(s,now)=>({job:s.job,cover:cover(s),due:due(s),idle:s.idle,worked:s.worked,runs:{...s.runs},wait:s.job===home?0:left(s,now),mail:s.mail.map(m=>({...m}))})

// ---- The words.
export const jobName=j=>j===home?'Industry62':byId[j]?.title.toLowerCase()||''
const dueText=['täna','homme','ülehomme']
export function coverText(v){
  if(v.cover==='job')return v.job===home?'on (tööl)':'on (tööl: '+jobName(v.job)+')'
  return v.cover==='reg'?'on (töötu, järgmine visiit '+dueText[v.due]+')':'puudub'
}
export const line=v=>'Ravikindlustus: '+coverText(v)
export const from=m=>m.k==='remind'||m.k==='lapsed'?'Töötukassa':m.job===home?'Ülemus':'Tööandja ('+jobName(m.job)+')'
export function message({k,job}){
  const own=job===home
  switch(k){
    case 'warn1':return own?'Terve päev ja mitte ühtegi piletit. Arvuti küsis, kas sa oled puhkusel. Lahenda üks pilet või vii üks pakk ära.'
      :'Terve päev ja mitte ühtegi otsa. Kas kõik on korras? Tee üks töö ära ja leping kehtib edasi.'
    case 'warn2':return own?'Teine päev. Su tool hakkab teistele meeldima. Kui sa homme ka midagi ei tee, saab selle praktikant. Üks pilet või pakk päästab.'
      :'Teine päev. Homme on viimane võimalus. Üks tehtud töö päästab lepingu.'
    case 'idle':return own?'Kolm päeva, null tööd. Praktikant tänab tooli eest. Oled vallandatud ja ravikindlustus lõppes.'
      :'Kolm päeva, null tööd. Leping on lõppenud ja ravikindlustus ka.'
    case 'car':return 'See oli minu auto. Oled vallandatud ja ravikindlustus lõppes. Töötukassas saab end arvele võtta.'
    case 'contract':return 'Kolm tööd tehtud, paber on allkirjastatud. Oled nüüd tööl ja ravikindlustus kehtib.'
    case 'hired':return 'Tere tulemast tagasi. Ravikindlustus kehtib. Auto võtmed on nüüd minu taskus.'
    case 'remind':return 'Homme on visiidi tähtaeg. Tule letti, muidu lõpeb arvelolek ja koos sellega ravikindlustus.'
    case 'lapsed':return 'Visiit jäi ära, arvelolek on lõppenud. Ravikindlustust enam ei ole. Uuesti saab arvele samas letis.'
  }
  return ''
}

// ---- The offices, each in its real house: Tallinn (2571, 1371), Tartu (117996, 115228) and Pärnu (-12289, 117313) from
// OSM (© OpenStreetMap contributors, ODbL 1.0, Geofabrik 2026-12-16), Narva from the address on the office's own page
// (Kosmonaudi 4: 196469, -241). x and z here are a point in that house from which the page's rule (places.js frontageFor)
// takes a wall with level ground and space for the room inside, clear of the shops next door (interiors.js measure). In
// Tallinn the ground falls along all of house 80, so the door is on the yard side of the wing beside it (80d), 43 m from
// the map's point. The sign is a neutral one, not the office's own mark.
export const kind='tootukassa',site='https://www.tootukassa.ee/et/kontaktid/esindused'
export const offices=[
  {id:-1698001,x:2598,z:1363,city:'Tallinn',address:'Tartu mnt 80, Tallinn'},
  {id:-1698002,x:118001,z:115223,city:'Tartu',address:'Riia 2, Tartu'},
  {id:-1698003,x:-12284,z:117298,city:'Pärnu',address:'Hommiku 1, Pärnu'},
  {id:-1698004,x:196476,z:-250,city:'Narva',address:'Kosmonaudi 4, Narva'},
].map(o=>({...o,kind,name:'Töötukassa',type:'riigiasutus',board:'TÖÖTUKASSA',sign:['#23475c','#ffffff','box'],site,source:'OpenStreetMap',date:'2026-12-16'}))
export const reach=45 // m from the office's point: the door is on its house's wall, up to 26 m off, and the room behind it
export const atOffice=q=>offices.some(o=>q.room==='place-'+o.id||q.room==='city'&&Math.hypot(q.x-o.x,q.z-o.z)<=reach)

// The adviser: a dry official, never at the expense of who came.
export const adviser={title:'Nõustaja',idle:'type',
  lines:['Järgmine, palun.','Number on aparaadist, järjekord on elust.','Printer on täna heas tujus.','Allkiri siia. Ja siia.','Süsteem mõtleb. Mina ootan.','Kohv on otsas, vorme jätkub.'],
  hello:'Tere. Võtke istet.',
  topics:[{q:'Mida siin teha saab?',a:'Arvele tulla, visiidil käia ja töö leida. Kolmandal on kõige lühem järjekord.'},
    {q:'Kui tihti käima peab?',a:'Iga kahe päeva tagant. Päev varem tuleb meeldetuletus telefoni, juhuse hooleks me midagi ei jäta.'},
    {q:'Miks siin nii vaikne on?',a:'Vaikus on hea märk. Järelikult läks keegi tööle.'}]}
export const talk={
  job:v=>'Teil on töökoht: '+jobName(v.job)+'. Ravikindlustus kehtib. Kõik on korras, see on siin haruldane lause.',
  none:'Tere. Kas võtame teid töötuna arvele? Kiirabi on siis tasuta ja visiit on iga kahe päeva tagant.',
  reg:v=>v.due===2?'Olete arvel. Järgmine visiit on ülehomme, täna pole vaja midagi allkirjastada.':'Olete arvel ja visiidi aeg on käes. Üks allkiri ja toetus €'+RULES.benefit+'.',
  registered:'Olete arvel ja ravikindlustus kehtib. Järgmine visiit ülehomme.',
  visited:paid=>'Visiit on kirjas'+(paid?', toetus €'+paid+' on makstud':'')+'. Järgmine visiit ülehomme.',
}
