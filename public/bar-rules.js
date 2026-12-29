// B2213: the bar in Kesk-Ameerika tänav, the fourth kind of a player's own business (docs/business.md). Pure rules for the server
// (server/business.mjs), the page (bar.js, plugins/nurk), the simulation (dev/bar-year.mjs) and the tests. Every rate is in business-rates.js (baar).
// A café lives by its shelf, a bar by its evening: what kind it is, who performs, what is poured, how many are let in, how loud it gets and
// whether somebody stands at the door. Drinks need no store: what is sold is paid for. Whether the guests are glad (gladness) follows from
// how these go together, and that makes the name. After ten the people upstairs want to sleep. Things go wrong now and then (surprises
// with trouble: true in bar-lines.js): the owner sees to it on the spot, or by phone, or the staff do in the end.
// Nothing is drawn by lot, so that what the app says is so. Same shape as cafe-rules.js: settle(), acts, note(kind, cents, count).
import {rates,H,DAY} from './business-rates.js'
import * as Staff from './business-staff.js'
import * as Parts from './business-parts.js'
import {say} from './business-rules.js'
import {drinks,nights,acts as artists,moods,surprises} from './bar-lines.js'
import {dayOf,mix,dayNumber,weekday,tomorrow,charge,add,list,signKind,dayProfit} from './firm-rules.js'
const {has}=Parts
export {rates,H,DAY,drinks,nights,artists,moods,dayNumber,tomorrow,list,signKind,dayProfit}
export const id='baar',room='nurk',R=rates.baar
export const goodKeys=Object.keys(R.drinks),nightKeys=Object.keys(nights),artistKeys=Object.keys(artists),fullKeys=Object.keys(R.full),doorKeys=['koik','viis']
const own=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k)
export const isGood=k=>own(R.drinks,k)
export const priceOf=(b,g)=>R.drinks[g].fair
export const feeOf=a=>Math.round(artists[a].fee*100*R.price/5400)

// ---- The evening.
const lot=['tavaline','palk','torm','tavaline','eksam','kontsert','sport','kokku','vaikne']
export function moodOf(n){const of=n=>lot[mix(n,131)%lot.length],k=of(n);return k!=='tavaline'&&k===of(n-1)?'tavaline':k}
const curve=[.08,.13,.17,.2,.2,.14,.08]                  // when they come, from the hour it opens
const week={jutt:[1.12,1.05,1.05,1.05,1.05,.88,.85],mang:[.8,.95,1.25,1.3,1.2,.7,.65],tants:[.55,.5,.6,.7,.9,1.5,1.55]} // Sunday first
const loudness={jutt:[.24,.04,-.5],mang:[.1,.2,-.42],tants:[-.42,.08,.32]},thirst=[.93,1,1.08]
export const placesOf=b=>R.places+b.more*R.more.places
export const limitOf=b=>Math.floor(placesOf(b)*R.full[b.full])
export const rentOf=b=>R.rent+b.more*R.more.rent
// Three who are free on an evening, the same for everybody and each day others.
export const offers=n=>artistKeys.map((a,i)=>[mix(n,i*19+3),a]).sort((x,y)=>x[0]-y[0]).slice(0,3).map(q=>q[1])
// What is planned for an evening: the kind stays what it was last, a performer is asked for each evening anew.
export const eveOf=(b,n)=>{const q=b.eve?.[n];return {night:q?.night||b.usual,act:q?.act||''}}
// How many times more or less come for this kind of evening on this day; tired: they had it only just now.
export const pullOf=(b,night,n)=>week[night][weekday(n)]*(moods[moodOf(n)].pulls[night]||1)*(1-R.tired*Math.min(R.tiredMost,b.tired?.[night]||0))
export const drawOf=(b,act,night)=>act?1+artists[act].draw*(artists[act].fit[night]-.12)+(has(b,'lava')?rates.lava.draw*artists[act].fit[night]:0):1
// Guests an hour who would come.
export function flow(b,n,h,rain=0){
  if(h<R.open||h>=R.shut)return 0
  const {night,act}=eveOf(b,n)
  return R.crowd*curve[h-R.open]*pullOf(b,night,n)*drawOf(b,act,night)*(R.name[0]+R.name[1]*b.fame/100)*(1+b.more*R.spread)*(b.door==='viis'?R.door.crowd:1)*(1-(1-R.rain)*rain)
}
// How many are in at an hour of an evening when nothing goes wrong: what the app foretells and what the room shows.
export function inside(b,n,h){let q=0;const most=limitOf(b),k=Math.exp(-H/R.stay);for(let i=R.open;i<=Math.min(h,R.shut-1);i++)q=Math.min(most,q*k+flow(b,n,i)*(1-k)*R.stay/H);return h>=R.open&&h<R.shut?q:0}
export const evening=(b,n)=>{let s=0,q=0;const most=limitOf(b),k=Math.exp(-H/R.stay);for(let h=R.open;h<R.shut;h++){const come=Math.min(flow(b,n,h),Math.max(0,most-q*k)*1.15);s+=come;q=Math.min(most,q*k+come*(1-k)*R.stay/H)}return Math.round(s)}
const thirstOf=(b,night)=>b.taps.reduce((s,g)=>s+drinks[g].likes[night],0)/R.taps
export const plays=(b,now)=>{const {h,n,day}=at(now);return h>=R.show[0]&&h<R.show[1]&&b.paid===day?eveOf(b,n).act:''}
// How glad one guest is, -1..1. d: how much of the room is taken; k: the share of drinks that were poured in time.
export function gladness(b,{night,act},{d,k=1,trouble=false,calm=false,on=!!act}){
  let m=on?(artists[act].fit[night]-.42)*.6:act?-.05:-.1
  m+=loudness[night][b.loud]
  m+=night==='tants'?d<.3?-.28:d<.55?0:d<=1.02?.2:-.18:night==='jutt'?d>.55?.14-(d-.55)*6:.14:d>.95?-(d-.95)*1.8:d<.2?-.1:.08
  m-=(1-k)*.9;m+=(b.door==='viis'?R.door.mood:0)+(b.glow||0)+(trouble?R.trouble:0)+(calm?R.calmMood:0)
  return Math.max(-1,Math.min(1,m))
}
// How much of the bar the neighbours hear, against R.quiet.
export const noiseOf=(b,act,d)=>([.2,.52,1][b.loud]*(.7+.3*Math.min(1,d))+(act?artists[act].loud*.1:0))*(has(b,'isol')?R.isol:1)

// ---- The firm. eve: day number -> {night, act}; usual: the kind of evening when nothing is said; taps: what is poured; loud 0..2.
// in: guests now; mood: how glad they are; cross: 0..1 how far the neighbours' patience is gone; tonight: the sums of the evening for the page and the book.
const blank=()=>({came:0,turned:0,lost:0,glad:0,hours:0,fines:0,sold:0,broken:0})
export const fresh=(now,at=now)=>({kind:'baar',till:R.cash,clock:now,seen:at,rest:false,owed:0,day:dayOf(now),seed:Math.floor(at/1000)%1e6+9,people:[],gone:[],left:null,fame:rates.fame,kit:[],chance:null,lastChance:'',gap:now+DAY,
  eve:{},usual:'jutt',taps:['kali','kask','kuusk'],loud:1,full:'paras',door:'koik',more:0,in:0,mood:0,cross:0,glow:0,opened:'',paid:'',noAct:'',slot:0,
  tired:{jutt:0,mang:0,tants:0},part:{},tonight:blank(),was:null,guests:{n:0,by:{}},total:0})
const none=()=>{},at=t=>{const d=dayOf(t);return {day:d,n:dayNumber(d),h:Staff.hourOf(t)}}
function newDay(b,day){
  const n=dayNumber(b.day),{night,act}=eveOf(b,n),q=b.tonight
  if(q.hours>0){b.was={day:b.day,night,act:b.paid===b.day?act:'',...q,loud:b.loud,fame:Math.round(b.fame)};for(const k of nightKeys)b.tired[k]=k===night?Math.min(R.tiredMost,(b.tired[k]||0)+1):Math.max(0,(b.tired[k]||0)-R.rested)}
  const now=dayNumber(day);b.eve=Object.fromEntries(Object.entries(b.eve).filter(([k])=>+k>=now))
  b.tonight=blank();b.day=day;b.in=0;b.mood=0;b.glow=0;b.slot=0;b.cross=0;b.guests={n:0,by:{}}
}
// When something may go wrong: twice an evening, hours as a number.
export const slotAt=(b,n,i)=>i?21+(mix(b.seed+n,91)%90)/60:18.4+(mix(b.seed+n,37)%95)/60
export const riskOf=b=>(R.risk+(b.door==='koik'?R.riskOpen:0)+(b.full==='puupusti'?R.riskFull:0)+(b.loud===2?R.riskLoud:0))*(b.door==='viis'?R.door.risk:1)
const troubles=b=>Object.keys(surprises).filter(k=>k!=='naaber'&&(!surprises[k].act||b.paid===b.day))
const trouble=(b,id,t)=>{b.chance={id,until:t+R.stands,at:t};b.lastChance=id}
export const inTrouble=(b,now)=>{const c=Parts.waiting(b,now);return c&&surprises[c.id]?.trouble?c:null}
const STEP=10*60e3
export function settle(b,now,rainAt=()=>0,note=none){
  while(b.clock<now){
    if(b.rest){b.clock=now;break}
    const t=b.clock,till=b.seen+rates.rest,next=Math.min(now,(Math.floor(t/STEP)+1)*STEP,Math.max(t+1,till)),dt=next-t,{day,n,h}=at(t)
    if(b.day!==day)newDay(b,day)
    b.owed+=rentOf(b)*dt/DAY
    if(b.owed>=100){const c=Math.floor(b.owed);b.owed-=c;charge(b,'rent',c,note)}
    if(b.people.length)Staff.feel(b,dt,t)
    Parts.forget(b,dt,R.fameDays)
    if(h>=R.open&&h<R.shut)pour(b,t,dt,n,h,rainAt(t),note);else b.in=0
    b.clock=next
    if(next>=till){b.rest=true;b.owed=0;b.in=0}
  }
  if(now>=b.clock&&!b.rest){const d=dayOf(now);if(b.day!==d)newDay(b,d)}
  return b
}
function pour(b,t,dt,n,h,wet,note){
  const here=b.people.filter(q=>Staff.onDuty(b,q,t,b.day));if(!here.length){b.in=0;return}
  const eve=eveOf(b,n),hour=h+(t%H)/H
  // The performer is paid when they step on the stage: no money, no show.
  if(eve.act&&h>=R.show[0]&&b.paid!==b.day&&b.noAct!==b.day){const fee=feeOf(eve.act);if(b.till>=fee){b.paid=b.day;charge(b,'act',fee,note)}else b.noAct=b.day}
  const on=b.paid===b.day&&h<R.show[1],act=on?eve.act:''
  // The last of them stands at the door and pours only between two guests.
  const crew=here,gate=b.door==='viis'?here.length-1:-1,calm=here.some(q=>Staff.who(b,q).good==='neat')
  const ways=crew.map((q,i)=>Staff.pull(b,q,dt,wet)*(i===gate?R.door.pours:1)*(Staff.who(b,q).bad==='forgets'?.88:1)*(h>=R.hush?Staff.who(b,q).good==='night'?1.35:.92:1)/R.pour*(has(b,'kraanid')?rates.kraanid.speed:1)),can=ways.reduce((s,v)=>s+v,0)*(b.in>placesOf(b)*.88?R.crush:1)
  // They come, as many as may be in, and go.
  const most=limitOf(b),want=flow(b,n,h,wet)*dt/H;b.in*=Math.exp(-dt/(R.stay*(1+R.leave*Math.min(0,b.mood)))) // nobody stays long where it is no fun
  const come=Math.min(want,Math.max(0,most-b.in));b.in+=come;b.tonight.came+=come;b.tonight.turned+=want-come
  if(want>come)Parts.known(b,-(want-come)*.05)
  // What they drink.
  const like=thirstOf(b,eve.night),each=R.thirst*thirst[b.loud]*Math.min(1.12,like)*b.in*dt/H,sum=b.taps.reduce((s,g)=>s+drinks[g].likes[eve.night],0)
  let load=0;for(const g of b.taps)load+=each*drinks[g].likes[eve.night]/sum*R.drinks[g].slow
  const k=load?Math.min(1,can/load):1;b.tonight.lost+=each*(1-k)
  const art=crew.some(q=>Staff.who(b,q).good==='hands')
  for(const g of b.taps){
    add(b.part,g,each*drinks[g].likes[eve.night]/sum*k)
    const m=Math.floor(b.part[g]);if(!m)continue
    b.part[g]-=m;b.till+=m*(R.drinks[g].fair-R.drinks[g].cost);note('sales',m*R.drinks[g].fair,m);note('goods',-m*R.drinks[g].cost,m);b.tonight.sold+=m;b.total+=m
    if(art&&R.drinks[g].slow>1.5)Parts.known(b,m*.03)
  }
  // Something goes wrong; the one who sees to it is the owner, or in the end the staff.
  if(b.chance&&t>=b.chance.until){if(surprises[b.chance.id]?.trouble)Parts.known(b,R.sore);b.chance=null}
  while(b.slot<2&&hour>=slotAt(b,n,b.slot)){
    const i=b.slot++;if(b.chance||(mix(b.seed+n*2+i,61)%1000)/1000>=riskOf(b)*(calm?R.calm:1))continue
    const l=troubles(b).filter(k=>k!==b.lastChance);trouble(b,l[mix(b.seed+n*2+i,17)%l.length],t)
  }
  const d=b.in/placesOf(b),m=gladness(b,eve,{d,k,on,calm,trouble:!!b.chance&&surprises[b.chance.id]?.trouble})
  b.mood=m;b.tonight.glad+=m*b.in*dt/H;b.tonight.hours+=b.in*dt/H;Parts.known(b,m*b.in*dt/H*R.joy)
  // Those upstairs: first somebody comes down in slippers, the next time the municipal police write a fine.
  if(h>=R.hush){
    b.cross+=Math.max(0,noiseOf(b,act,d)-R.quiet)*R.cross*dt/H
    if(b.cross>=1){b.cross-=1;if(!b.tonight.fines++&&!b.chance)trouble(b,'naaber',t);else if(b.tonight.fines>1){charge(b,'fine',R.fine,note);Parts.known(b,R.fineName)}}
  }
  const made=load*k/R.job
  for(let i=0;i<crew.length;i++){
    const q=crew[i],bill=(kind,c)=>charge(b,kind,c,note);Staff.begin(b,q,b.day,bill);q.work+=can?made*(ways[i]/can):0
    while(q.work>=1){q.work--;Staff.didOne(b,q,note,bill);if(Staff.who(b,q).bad==='clumsy'&&q.all%4===0){b.tonight.broken++;charge(b,'glass',250,note)}}
  }
}

// ---- What the owner does.
const no=error=>({error}),short=(b,c)=>no('Kassas ei jätku raha · vaja '+say(c)+', kassas '+say(b.till))
const shut='Baar on kinni · ava see enne'
// May one still change what an evening is? Until the performer steps on the stage.
export const mayPlan=(b,n,now)=>{const q=at(now);return n===q.n?q.h<R.show[0]:n===q.n+1}
export const acts={
  // An evening, today's or tomorrow's: its kind and who performs ('' for records only).
  eve(b,{n,night,act},now){
    if(b.rest)return no(shut)
    if(!Number.isSafeInteger(n)||!mayPlan(b,n,now))return no(n===at(now).n?'Õhtu juba käib. Muuda homset.':'Planeerida saad tänast ja homset')
    if(!own(nights,night)||act!==''&&(!own(artists,act)||!offers(n).includes(act)))return no('Seda esinejat sel õhtul ei saa')
    b.eve[n]={night,act};b.usual=night;return {ok:true}
  },
  // A drink on a tap instead of another.
  tap(b,{i,g}){
    if(b.rest)return no(shut)
    if(!isGood(g)||!Number.isInteger(i)||i<0||i>=R.taps)return no('?')
    if(b.taps.includes(g))return b.taps[i]===g?{ok:true}:no('Seda juba valatakse')
    b.taps=b.taps.map((q,k)=>k===i?g:q);delete b.part[g];return {ok:true}
  },
  loud(b,{to}){if(b.rest)return no(shut);if(![0,1,2].includes(to))return no('?');b.loud=to;return {ok:true}},
  full(b,{to}){if(b.rest)return no(shut);if(!own(R.full,to))return no('?');b.full=to;return {ok:true}},
  door(b,{to}){if(b.rest)return no(shut);if(!doorKeys.includes(to))return no('?');b.door=to;return {ok:true}},
  // The owner on the stage opens the evening, once: the right words for the kind of evening do more.
  intro(b,{k},now){
    if(b.rest)return no(shut)
    const {h,n}=at(now);if(!own(nights,k))return no('?')
    if(!isOpen(b,now))return no('Õhtu algab kell '+R.open)
    if(h>=R.hush)return no('Õhtu on juba ammu avatud')
    if(b.opened===b.day)return no('Täna oled juba kõnelenud')
    const right=eveOf(b,n).night===k,f=right?1:R.intro.off;b.opened=b.day;b.glow+=R.intro.glow*f;Parts.known(b,R.intro.name*f);return {ok:true,right}
  },
  more(b,o,now,luck,note=none){
    if(b.rest)return no(shut)
    if(b.more>=R.more.most)return no('Rohkem ruumi siin majas ei ole')
    if(b.till<R.more.price)return short(b,R.more.price)
    b.till-=R.more.price;note('more',-R.more.price,1);b.more++;return {ok:true}
  },
  wake(b,o,now){
    if(b.till<0)return no('Kassa on võlgu '+say(-b.till)+' · pane enne raha juurde')
    b.rest=false;b.clock=now;for(const q of b.people)q.told=0;return {ok:true}
  },
  ...Staff.acts,...Parts.acts,
  meet:(b,o,now,luck,note=none)=>Parts.acts.meet(b,o,now,luck,note,{does(b,what){
    if(what==='cheer')b.glow+=R.cheer
    if(what==='hush'){b.loud=Math.max(0,b.loud-1);b.cross=0}
    if(what==='peace')b.cross=-.6
  }})
}
// Another player buys a drink (server/business.mjs guest). A purse has whole euros only, so the price is rounded up; all of it is the till's.
export const guestPrice=(b,g)=>Math.ceil(priceOf(b,g)/100),gone='Seda baari enam ei ole',mine='See on sinu enda baar'
export function guest(b,who,{g,price},now,note=none){
  const s=b.guests
  if(!isOpen(b,now))return no('Baar on praegu kinni')
  if(!isGood(g)||!b.taps.includes(g))return no('Seda siin täna ei valata')
  if(price!==guestPrice(b,g))return no('Hind on muutunud · nüüd €'+guestPrice(b,g))
  if((s.by[who]||0)>=R.guests.each)return no('Täna aitab. Vesi on tasuta.')
  if(s.n>=R.guests.day)return no('Täna on lett teiste külalistega kinni')
  const c=R.drinks[g].cost;b.till+=price*100-c;note('guest',price*100,1);note('goods',-c,1);b.total++;s.n++;s.by[who]=(s.by[who]||0)+1;return {ok:true,price}
}
export const turnUp=(b,now,luck)=>Parts.surprise(b,now,luck,['raise'])

// ---- What closing brings, whole euros.
export const closing=b=>Math.max(0,Math.floor((R.price*100*rates.back+Parts.kitWorth(b)+b.till)/100))
export const worth=b=>Math.max(0,closing(b)-Math.max(0,Math.floor(b.till/100)))
export const mayClose=()=>''
// The page sees all but who the guests were; anybody else what one sees on the spot.
export const blind=b=>({...b,guests:{n:b.guests.n,by:{}}})
export const seen=b=>({kind:'baar',kit:b.kit,seed:b.seed,people:b.people.map(q=>({n:q.n,off:q.off})),rest:b.rest,fame:Math.round(b.fame/10)*10,more:b.more,eve:b.eve,usual:b.usual,taps:b.taps,loud:b.loud,full:b.full,door:b.door,tired:b.tired,paid:b.paid,day:b.day,
  chance:b.chance&&surprises[b.chance.id]?.trouble?{id:b.chance.id,until:b.chance.until}:null})
export const isOpen=(b,now)=>{const {h,day}=at(now);return !b.rest&&h>=R.open&&h<R.shut&&b.people.some(q=>Staff.onDuty(b,q,now,day))}
export const snap=b=>({rest:b.rest,chance:b.chance?.id||'',fines:b.tonight.fines,noAct:b.noAct})
export const newsOf=(was,b,now)=>b.rest&&!was.rest?'rest':b.chance&&b.chance.id!==was.chance&&surprises[b.chance.id]?.trouble&&now<b.chance.until?'trouble':b.tonight.fines>1&&b.tonight.fines>was.fines?'fine':b.noAct!==was.noAct&&b.noAct===b.day?'noact':''

// ---- Words.
export const crossWord=(b,now)=>at(now).h<R.hush?'ei maga veel':b.cross>.6?'koputavad lakke':b.cross>.25?'kuulavad':'magavad'
export const gladWord=m=>m>.35?'väga hea':m>.12?'hea':m>-.08?'nii ja naa':'kehv'
export function todo(b,now){
  if(b.till<0&&b.rest)return {k:'debt',text:'Raha sai otsa ja baar on kinni. Pane kassasse '+say(-b.till)+' ja ava uuesti.'}
  if(b.rest)return {k:'rest',text:'Sind ei olnud kaua. Panin baari kinni, et üür ei jookseks.'}
  if(!b.people.length)return {k:'people',text:'Leti taga ei ole kedagi. Ilma nendeta uks õhtul lahti ei lähe.'}
  const {h,n}=at(now),c=inTrouble(b,now),e=eveOf(b,n);if(c)return {k:'trouble',text:surprises[c.id].title+'. Mine kohale või lahenda telefonis.'}
  if(h>=R.hush&&h<R.shut&&isOpen(b,now)&&b.loud>0&&noiseOf(b,plays(b,now),b.in/placesOf(b))>R.quiet+.12)return {k:'loud',text:'Naabrid ei saa magada. Keera vaiksemaks.'}
  if(h<R.show[0]&&!b.eve[n])return {k:'plan',text:'Täna õhtul ei ole veel esinejat. Vali, milline õhtu tuleb.'}
  if(h<R.open)return {k:'night',text:'Baar avab kell '+R.open+'. Täna: '+nights[e.night].name.toLowerCase()+(e.act?', '+artists[e.act].name:'')+'.'}
  if(!isOpen(b,now))return h>=R.shut?{k:'night',text:'Baar on kinni.'}:{k:'late',text:'Keegi ei ole veel tööle jõudnud.'}
  return {k:'open',text:(b.in<1.5?'Külalised alles kogunevad':Math.round(b.in)+' külalist')+', tuju '+gladWord(b.tonight.hours?b.tonight.glad/b.tonight.hours:0)+'.'}
}
export const kinds={sales:'Joogid',guest:'Teised mängijad',gift:'Ootamatused',goods:'Joogikaup',act:'Esinejad',wage:'Palk',bonus:'Preemiad',hire:'Tööriided',rent:'Üür',fine:'MUPO trahv',glass:'Klaasikillud',more:'Kõrvalruum',kit:'Varustus',put:'Panid juurde',take:'Võtsid välja'}
// What an evening taught, one or two sentences; d: b.was.
export function lesson(d){
  if(!d||!d.came)return 'Keegi ei käinud.'
  const m=d.hours?d.glad/d.hours:0,said=[],a=d.act&&artists[d.act]
  if(a)said.push(a.fit[d.night]>=.7?[(a.fit[d.night]-.4)*1.1,a.name+' ja '+nights[d.night].name.toLowerCase()+' käisid hästi kokku.']:a.fit[d.night]<=.35?[.5,a.name+' ei sobinud selle õhtuga.']:[.1,a.name+' oli tubli, aga mitte selle õhtu inimene.'])
  else said.push([.25,'Esinejat ei olnud. Plaat mängis ja plaat ei kummarda.'])
  const l=loudness[d.night][d.loud];if(l<0)said.push([-l*1.4,d.loud?'Muusika oli selle õhtu jaoks liiga vali.':'Muusika oli tantsimiseks liiga vaikne.'])
  if(d.lost>=6)said.push([d.lost/25,'Leti taga ei jõutud: '+Math.round(d.lost)+' jooki jäi valamata.'])
  if(d.turned>=6)said.push([d.turned/25,Math.round(d.turned)+' inimest jäi ukse taha.'])
  if(d.fines>1)said.push([.9,'MUPO käis: naabrid ei saanud magada.']);else if(d.fines)said.push([.4,'Naaber käis all, sussid jalas.'])
  return 'Tuju oli '+gladWord(m)+'. '+said.sort((x,y)=>y[0]-x[0]).slice(0,2).map(q=>q[1]).join(' ')
}

// ---- The place: the ground floor of a house in the quiet part of Uus Maailm, with people's balconies right over it (OpenStreetMap: Kesk-Ameerika 10).
// x, z: the spot before the door, 1.1 m off the wall; a: out to the street.
export const baar={name:'Baar Vaikne Nurk',street:'Kesk-Ameerika 10',x:-5.35,z:1297.95,a:-1.6158,reach:8}
export const atPlace=q=>!!q&&(q.room===room||q.room==='city'&&Math.hypot(q.x-baar.x,q.z-baar.z)<=baar.reach)
