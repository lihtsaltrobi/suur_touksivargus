// B903: a campaign bus and pushy street sellers. Pure rules so node tests can import them:
// where the bus is at a given time, how a canvasser notices, chases and catches the player,
// and the "Libe nagu angerjas" side task (slip past canvassers, paid once a Tallinn day).
// Only made-up parties (photo-rules.js, B923) and made-up pension funds (parody-names.js).
import {finish,late} from './build-steps.js'
import {project} from './projection.js'
import {parties,dayOf} from './photo-rules.js'
import {pensions} from './parody-names.js'
export {parties,dayOf}

const at=(name,lon,lat)=>{const [x,z]=project([lon,lat]);return {name,x,z}}
// The bus moves between these squares; pension sellers stand at the busy spots.
export const squares=[at('Vabaduse väljak',24.7445,59.4343),at('Viru väljak',24.7543,59.4368),at('Telliskivi',24.7286,59.44)]
export const spots=[at('Kino Kosmos',24.7495,59.43),at('Stockmanni ristmik',24.7586,59.4326)]
export const slot=240000,drive=25000,crawl=35 // 4 min per square; 25 s rolling in and out over 35 m
export const notice=8,catchAt=1.5,lose=12,pace=3.4,dodgeSpeed=6,rest=30000
export const goal=5,prize=25

export const slogans={
  tousk:['Tõuks igale kodanikule!','Kõnniteed tõuksidele, trepid kaotame ära!','Hääleta kiiresti, enne kui aku saab tühjaks!'],
  seapraad:['Seapraad koolilõunaks, hapukapsas tasuta!','Iga päev on praadipäev!','Krõbe koorik on rahva õigus!'],
  kass:['Iga katus vajab kassi!','Nurr on parem kui müra!','Vanalinna hiired, olge valvel!'],
  ratas:['Rattatee igasse elutuppa!','Pedaalid käima, maksud alla!','Jalgratas on rahva auto!'],
}
// What a canvasser shouts when they spot you.
export const calls={
  party:['Hei, sina seal! Kas sul üks minut on?','Noor inimene, kas tead, kelle poolt hääletad?','Võta voldik, see on tasuta!','Ainult üks allkiri, palun!'],
  pension:['Kas oled oma pensionile mõelnud?','Tere! Mõni küsimus su tuleviku kohta!','Kas sa tead, et sul jääb raha kaotsi?','Ainult viis minutit, ma luban!'],
}

// The bus timeline, the same on every client: which square, which party, and the phase.
export function busAt(now){
  const n=Math.floor(now/slot),t=now-n*slot
  const square=squares[n%squares.length],party=parties[n%parties.length]
  // Arrives in the first drive ms, leaves in the last; between them it is parked (offset 0).
  const offset=t<drive?-crawl*(1-t/drive)**2:t>slot-drive?crawl*((t-slot+drive)/drive)**2:0
  return {n,square,party,offset,moving:offset!==0}
}
// Pension sellers' fund for a spot on a given slot.
export const fundAt=(i,n)=>{const k=Object.keys(pensions);return {id:k[(i+n)%k.length],name:pensions[k[(i+n)%k.length]]}}

// Polyline helpers: the arc length of the nearest point, and the pose at an arc length.
export function nearest(line,x,z){
  let best=Infinity,s=0,run=0
  for(let i=1;i<line.length;i++){
    const p=line[i-1],a=p[0],b=p[1],dx=line[i][0]-a,dz=line[i][1]-b,len=Math.hypot(dx,dz)
    const f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(len*len||1))),d=Math.hypot(x-a-dx*f,z-b-dz*f)
    if(d<best){best=d;s=run+f*len}
    run+=len
  }
  return {s,d:best,length:run}
}
// The best street for a place q {name,x,z} among the tiles' ways, or null. none: the lists of ways that had nothing for it (their
// length then): B1982: only those that are new or longer are gone through again. All of them were, for every place without a
// street yet, in one picture each second.
// B1982: streetSteps() is the same in steps: some hundred tiles of ways took up to 0.2 s when one came near for the first time.
export const streetBy=(q,tiles,none)=>finish(streetSteps(q,tiles,none))
export function* streetSteps(q,tiles,none=new WeakMap()){
  let best=null
  for(const {ways} of tiles){
    if(!ways||none.get(ways)===ways.length)continue
    let any=false
    if(late())yield
    for(const way of ways){
      if(late())yield
      if(way.width<(way.name===q.name?2:4)||way.line.length<2)continue
      const n=nearest(way.line,q.x,q.z)
      const score=n.d-way.width*3-(way.name===q.name?60:0) // a square's own paving is the best stage
      if(n.d<90){any=true;if(!best||score<best.score)best={way,n,score}}
    }
    if(!any)none.set(ways,ways.length)
  }
  return best
}
export function along(line,s){
  let run=0
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],dx=line[i][0]-a,dz=line[i][1]-b,len=Math.hypot(dx,dz)
    if(run+len>=s||i===line.length-1){
      const f=len?Math.max(0,Math.min(1,(s-run)/len)):0
      return {x:a+dx*f,z:b+dz*f,a:Math.atan2(dx,dz)}
    }
    run+=len
  }
  return {x:line[0][0],z:line[0][1],a:0}
}

// A canvasser: home spot, current spot, mode idle | chase | back, and a rest time before noticing again.
export const canvasser=(x,z,kind,o={})=>({x,z,hx:x,hz:z,kind,mode:'idle',until:0,...o})
export const dodging=pl=>pl.speed>=dodgeSpeed
// One step. pl = {x,z,speed,free} (free: on foot in the city, no panel open). Returns an event:
// 'notice' (starts walking at you), 'caught' (reached you while you walked), 'dodged' (you got away).
export function step(c,pl,dt,now){
  const dx=pl.x-c.x,dz=pl.z-c.z,d=Math.hypot(dx,dz)
  if(c.mode==='idle'){
    if(pl.free&&now>=c.until&&d<notice){c.mode='chase';return 'notice'}
    return null
  }
  if(c.mode==='chase'){
    if(!pl.free){c.mode='back';c.until=now+rest;return null}
    if(d>lose){c.mode='back';c.until=now+rest;return 'dodged'}
    if(d<catchAt&&!dodging(pl)){c.mode='back';c.until=now+rest;return 'caught'}
    if(d>1.1){const k=Math.min(d-1.1,pace*dt)/d;c.x+=dx*k;c.z+=dz*k}
    return null
  }
  const hx=c.hx-c.x,hz=c.hz-c.z,h=Math.hypot(hx,hz)
  if(h<.2){c.x=c.hx;c.z=c.hz;c.mode='idle'}else{const k=Math.min(h,pace*.6*dt)/h;c.x+=hx*k;c.z+=hz*k}
  return null
}
// Talking (E) sends them home satisfied: no catch, no dodge.
export const talked=(c,now)=>{c.mode='back';c.until=now+rest*2}

// The side task, per player name: dodges today, whether today's prize is paid, and handouts kept.
export const fresh=()=>({day:'',n:0,paid:false,bag:[]})
export function revive(o){
  const s=fresh()
  if(!o||typeof o!=='object')return s
  if(typeof o.day==='string')s.day=o.day.slice(0,10)
  if(Number.isInteger(o.n))s.n=Math.max(0,Math.min(goal,o.n))
  s.paid=o.paid===true
  if(Array.isArray(o.bag))s.bag=o.bag.filter(q=>typeof q==='string').slice(-20).map(q=>q.slice(0,60))
  return s
}
const today=(s,day)=>{if(s.day!==day){s.day=day;s.n=0;s.paid=false}}
// Counts one event; returns the money to pay now (the prize once per day, else 0).
export function tally(s,ev,day){
  today(s,day)
  if(s.paid)return 0
  if(ev==='caught')s.n=0
  if(ev==='dodged'&&++s.n>=goal){s.paid=true;return prize}
  return 0
}
export const counter=(s,day)=>s.day===day&&!s.paid&&s.n>0?'Põikle kampaaniamüüjatest mööda · '+s.n+'/'+goal:''
export const keep=(s,item)=>{s.bag=[...s.bag,item].slice(-20)}
