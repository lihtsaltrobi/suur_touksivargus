// B2088: the café in Vana-Kalamaja, the third kind of a player's own business (docs/business.md). Pure rules for the server (server/business.mjs),
// the page (cafe.js, plugins/kohvik), the simulation (dev/cafe-year.mjs) and the tests. Every rate is in business-rates.js (cafe).
// The counter holds some kinds of food at one of three prices. The baker comes each morning and fills the shelf up to what the owner wrote
// down (plan); what is not sold in time is thrown away. Who comes, when and for what follows from the hour, the day of the week, what
// goes on in town (known the day before), the rain, the price and the good name. Nothing is drawn by lot, so that what the app says is so.
// Same shape as business-rules.js: settle() brings the firm up to now, the acts change it, both tell note(kind, cents, count).
import {rates,H,DAY} from './business-rates.js'
import * as Staff from './business-staff.js'
import * as Parts from './business-parts.js'
import {dayOf,say} from './business-rules.js'
import {goods,events,regulars} from './cafe-lines.js'
const {has}=Parts
export {rates,H,DAY,goods,events,regulars}
export const id='kohvik',room='kohvik',R=rates.cafe
export const goodKeys=Object.keys(R.goods),levels=Object.keys(R.level),eventKeys=Object.keys(events)
export const isGood=k=>typeof k==='string'&&Object.hasOwn(R.goods,k)
export const isLevel=k=>typeof k==='string'&&Object.hasOwn(R.level,k)
export const priceAt=(g,level)=>Math.round(R.goods[g].fair*R.level[level].pays/10)*10
export const priceOf=(b,g)=>priceAt(g,b.menu[g])

// ---- The day.
const mix=(a,b)=>{let h=Math.imul((a|0)^0x9e3779b9,0x85ebca6b)^Math.imul((b|0)+0x3c6ef372,0xc2b2ae35);h=Math.imul(h^h>>>15,0x2c1b3c6d);h=Math.imul(h^h>>>12,0x297a2d39);return (h^h>>>15)>>>0}
export const dayNumber=day=>Math.round(Date.parse(day+'T00:00Z')/DAY)
const weekend=n=>{const d=((n+4)%7+7)%7;return d===0||d===6}
// What goes on in town on a day, the same for everybody; two days never bring the same but the plain one.
const lot=['tavaline','jooks','tuul','laat','tavaline','tramm','koosolek','vaikne','juubel']
export function eventOf(n){const of=n=>lot[mix(n,77)%lot.length],k=of(n);return k!=='tavaline'&&k===of(n-1)?'tavaline':k}
const curve={work:[.06,.13,.12,.08,.07,.12,.11,.07,.07,.07,.05,.03,.02],free:[.01,.03,.07,.12,.14,.13,.12,.11,.1,.08,.05,.03,.01]}
// How many of ten customers want a thing: in the morning, at noon, in the afternoon.
const wants={kohv:[.42,.22,.34],sai:[.34,.08,.16],voi:[.16,.3,.1],supp:[0,.42,.06],kook:[.04,.1,.36],limo:[.04,.16,.2],pann:[.2,.1,.06]}
const freeDay={kook:1.3,sai:.7,pann:2.1,supp:.8}
export const hourShare=(n,h)=>h<R.open||h>=R.shut?0:curve[weekend(n)?'free':'work'][h-R.open]
// How the price weighs: the dear one is taken by those who heard good of the place, and in the morning by nearly everybody in a hurry.
const byPrice=(level,fame,h)=>level==='odav'?R.cheap:level==='tava'?1:Math.min(1,R.dear[0]+(R.dear[1]-R.dear[0])*Math.max(0,fame-20)/80+(h<10?.08:0))
export const regularsOf=b=>regulars.filter((_,i)=>(b.regs?.[i]||0)>=R.regular.joy).length
export const comers=b=>(R.name[0]+R.name[1]*b.fame/100)*(1+b.more*R.more.crowd)*(1+regularsOf(b)*R.regular.crowd)
// Customers an hour for one thing on the counter.
export function flowOf(b,g,n,h,rain=0){
  const share=hourShare(n,h);if(!share)return 0
  const e=events[eventOf(n)],free=weekend(n),part=h<11?0:h<14?1:2
  return R.crowd*(free?R.weekend:1)*(e.crowd||1)*share*comers(b)*(has(b,'terrass')?1+rates.terrass.crowd*(1-rain):1)*(1-(1-R.rain)*rain)
    *wants[g][part]*(free&&freeDay[g]||1)*(e.wants[g]||1)*(g==='supp'?1+(R.rainSoup-1)*rain:g==='limo'?1-(1-R.rainLimo)*rain:1)*byPrice(b.menu[g],b.fame,h)
}
export const flow=(b,n,h,rain=0)=>{let s=0;for(const g in b.menu)s+=flowOf(b,g,n,h,rain);return s}
// What a whole day asks for: what the owner plans by. A dry day; the shelf and the queue are left out.
export const dayWants=(b,g,n)=>{let s=0;const q=b.menu[g]?b:{...b,menu:{...b.menu,[g]:'tava'}};for(let h=R.open;h<R.shut;h++)s+=flowOf(q,g,n,h);return s}

// ---- The firm. menu: thing -> price level; plan: thing -> so many each morning; stock: thing -> [[pieces, last day it may be sold]].
export const fresh=(now,at=now)=>({kind:'cafe',till:R.cash,clock:now,seen:at,rest:false,owed:0,day:dayOf(now),seed:Math.floor(at/1000)%1e6+5,people:[],gone:[],left:null,fame:rates.fame,kit:[],chance:null,lastChance:'',gap:now+DAY,
  menu:{kohv:'tava',sai:'tava',voi:'tava',supp:'tava',kook:'tava'},plan:{kohv:30,sai:15,voi:18,supp:15,kook:16},stock:{kohv:[[24,dayNumber(dayOf(now))+R.goods.kohv.life]],voi:[[8,dayNumber(dayOf(now))+1]],kook:[[8,dayNumber(dayOf(now))+1]]},
  part:{},coming:[],more:0,regs:regulars.map(()=>0),came:regulars.map(()=>''),baked:'',asked:'',sold:{},missed:{},waste:{},queue:0,was:null,served:0,shifts:0,lastShift:0,guests:{n:0,by:{}},total:0})
export const stockOf=(b,g)=>(b.stock[g]||[]).reduce((s,l)=>s+l[0],0)
export const lifeOf=(b,g)=>R.goods[g].life+(has(b,'kylm')&&(g==='voi'||g==='supp'||g==='kook')?rates.kylm.days:0)
export const rentOf=b=>R.rent+b.more*R.more.rent
const none=()=>{}
function charge(b,kind,cents,note,n=1){
  const c=Math.max(0,Math.min(cents,b.till+rates.floor));if(!c)return 0
  b.till-=c;note(kind,-c,n);return c
}
const add=(q,k,n=1)=>{q[k]=(q[k]||0)+n}
function put(b,g,n,day){const off=day+lifeOf(b,g)-1,l=b.stock[g]||=[],last=l.at(-1);if(last&&last[1]===off)last[0]+=n;else l.push([n,off])}
// The oldest goes first.
function take(b,g){const l=b.stock[g];if(!l?.length)return false;if(--l[0][0]<=0)l.shift();return true}
// The baker fills the shelf up to what is written down, as far as the money goes: goods are not sold on credit.
function bake(b,note,day){
  for(const g in b.menu){
    const each=R.goods[g].cost,m=Math.min((b.plan[g]||0)-stockOf(b,g),Math.floor(b.till/each));if(m<1)continue
    b.till-=m*each;note('goods',-m*each,m);put(b,g,m,day)
  }
}
function throwOut(b,note,day,evening){
  for(const g in b.stock){
    const l=b.stock[g];let n=0;while(l.length&&(l[0][1]<day||evening&&l[0][1]===day)){n+=l[0][0];l.shift()}
    if(n){add(b.waste,g,n);note('waste',0,n);b.lost=(b.lost||0)+n*R.goods[g].cost}
    if(!l.length)delete b.stock[g]
  }
}
function sell(b,g,note,name=1){
  if(!take(b,g))return false
  const c=priceOf(b,g);b.till+=c;note('sales',c,1);add(b.sold,g);b.total++;Parts.known(b,R.level[b.menu[g]].name*name);return true
}
function newDay(b,day){
  b.was={day:b.day,sold:b.sold,missed:b.missed,waste:b.waste,queue:Math.round(b.queue),fame:Math.round(b.fame)}
  b.sold={};b.missed={};b.waste={};b.queue=0;b.day=day;b.shifts=0;b.guests={n:0,by:{}}
}
const at=t=>{const d=dayOf(t);return {day:d,n:dayNumber(d),h:Staff.hourOf(t)}}
// Up to now, in steps of ten minutes on the clock. rainAt(t): 0..1.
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
    if(b.coming.length)b.coming=b.coming.filter(([g,m,when])=>{if(when>t)return true;put(b,g,m,n);return false})
    if(h>=R.morning&&h<12&&b.baked!==day&&b.people.length){b.baked=day;throwOut(b,note,n);bake(b,note,n)}
    if(h>=R.shut)throwOut(b,note,n,true)
    if(h>=R.open&&h<R.shut)serve(b,t,next,n,h,rainAt(t),note)
    b.clock=next
    if(next>=till){b.rest=true;b.owed=0}
  }
  if(now>=b.clock&&!b.rest){const d=dayOf(now);if(b.day!==d)newDay(b,d)}
  return b
}
function serve(b,t,next,n,h,wet,note){
  if(!stockTotal(b))return // an empty shelf: nobody works and nobody is paid
  const dt=next-t,here=b.people.filter(q=>Staff.onDuty(b,q,t,b.day));if(!here.length)return
  const ways=here.map(q=>Staff.pull(b,q,dt,wet)*(Staff.who(b,q).bad==='forgets'?.88:1)/R.serve*(has(b,'masin')?rates.masin.speed:1)),can=ways.reduce((s,v)=>s+v,0)
  const want=flow(b,n,h,wet)*dt/H;if(!want)return
  const k=Math.min(1,can/want),bill=(kind,c)=>charge(b,kind,c,note)
  if(k<1){const lost=want*(1-k);b.queue+=lost;Parts.known(b,-lost*R.queue)}
  const neat=here.some(q=>Staff.who(b,q).good==='neat')?1.45:1,art=here.some(q=>Staff.who(b,q).good==='hands')
  for(const g in b.menu){
    add(b.part,g,flowOf(b,g,n,h,wet)*dt/H*k)
    while(b.part[g]>=1){b.part[g]--;if(!sell(b,g,note,neat*(art&&g==='kohv'?1.6:1))){add(b.missed,g);note('missed',0,1);Parts.known(b,-R.miss)}}
  }
  for(let i=0;i<b.regs.length;i++){ // the regulars, once a day, at their hour
    const r=regulars[i];if(r.hour!==h||b.came[i]===b.day)continue
    b.came[i]=b.day
    if(b.menu[r.wants]&&(r.rich||b.menu[r.wants]!=='kallis')&&sell(b,r.wants,note))b.regs[i]=Math.min(R.regular.most,b.regs[i]+1)
    else b.regs[i]=Math.max(0,b.regs[i]-R.regular.cross)
  }
  for(let i=0;i<here.length;i++){
    const q=here[i];Staff.begin(b,q,b.day,bill);q.work+=want*k*(ways[i]/can)/R.job
    while(q.work>=1){
      q.work--;Staff.didOne(b,q,note,bill)
      if(Staff.who(b,q).bad==='clumsy'&&q.all%5===0){const g=Object.keys(b.stock).sort((x,y)=>stockOf(b,y)-stockOf(b,x))[0];if(g&&take(b,g)){add(b.waste,g);note('waste',0,1);b.lost=(b.lost||0)+R.goods[g].cost}}
    }
  }
}

// ---- What the owner does.
const no=error=>({error}),short=(b,c)=>no('Kassas ei jätku raha · vaja '+say(c)+', kassas '+say(b.till))
const shut='Kohvik on kinni · ava see enne'
export const soonCost=(b,g,n)=>Math.round(R.goods[g].cost*R.soon.dearer)*n
export const comingOf=(b,g)=>b.coming.reduce((s,q)=>s+(q[0]===g?q[1]:0),0)
// The customer the owner has before the counter: one or two things of what there is. count: which one in the café's life.
export function wishOf(b){
  const l=goodKeys.filter(g=>b.menu[g]&&stockOf(b,g)>0);if(!l.length)return null
  const h=mix(b.seed+31,b.served),a=l[h%l.length],c=l[(h>>>8)%l.length];return {n:b.served,model:(h>>>16)&1,turn:(h>>>18)%3,look:h%997,goods:a===c?[a]:[a,c]}
}
export const acts={
  // A thing on the counter or off it, and at which price. level: null takes it off; what is on the shelf is sold no more, but stays.
  menu(b,{g,level}){
    if(b.rest)return no(shut)
    if(!isGood(g))return no('?')
    if(level===null){if(!b.menu[g])return {ok:true};if(Object.keys(b.menu).length<2)return no('Midagi peab letis olema');delete b.menu[g];delete b.part[g];return {ok:true}}
    if(!isLevel(level))return no('?')
    if(!b.menu[g]&&Object.keys(b.menu).length>=R.menu)return no('Letti mahub '+R.menu+' asja. Võta enne midagi ära.')
    b.menu[g]=level;if(b.plan[g]==null)b.plan[g]=12;return {ok:true}
  },
  // So many of a thing the baker fills up to each morning.
  plan(b,{g,n}){
    if(!isGood(g)||!Number.isSafeInteger(n)||n<0||n>R.shelf)return no('Riiulile mahub 0–'+R.shelf)
    b.plan[g]=n;b.asked=b.day;return {ok:true}
  },
  // Sent for now: dearer, here in half an hour.
  soon(b,{g,n,price},now,luck,note=none){
    if(b.rest)return no(shut)
    if(!isGood(g)||!b.menu[g]||!Number.isSafeInteger(n)||n<1)return no('?')
    if(stockOf(b,g)+comingOf(b,g)+n>R.shelf)return no('Riiulile mahub '+R.shelf)
    const c=soonCost(b,g,n);if(price!==c)return no('Hind on muutunud · nüüd '+say(c))
    if(b.till<c)return short(b,c)
    b.till-=c;note('goods',-c,n);b.coming.push([g,n,now+R.soon.wait]);return {ok:true}
  },
  more(b,o,now,luck,note=none){
    if(b.rest)return no(shut)
    if(b.more>=R.more.most)return no('Rohkem laudu ei mahu')
    if(b.till<R.more.price)return short(b,R.more.price)
    b.till-=R.more.price;note('more',-R.more.price,1);b.more++;return {ok:true}
  },
  // The owner behind the counter hands a customer what was asked for. n: which customer; goods: as they were picked.
  serve(b,{n,goods:list},now,luck,note=none){
    if(b.rest)return no(shut)
    const {h}=at(now);if(h<R.open||h>=R.shut)return no('Kohvik on lahti kella '+R.open+'–'+R.shut)
    if(b.shifts>=R.counter.day)return no('Tänaseks aitab, jalad on väsinud')
    const w=wishOf(b);if(!w)return no('Riiul on tühi')
    if(n!==w.n)return no('See klient on juba teenindatud')
    if(now-b.lastShift<R.counter.gap)return no('Oota hetk')
    if(!Array.isArray(list)||list.length!==w.goods.length||w.goods.some(g=>!list.includes(g)))return no('Klient tahtis midagi muud')
    let got=0;for(const g of w.goods){got+=priceOf(b,g);sell(b,g,note)}
    b.served++;b.shifts++;b.lastShift=now;Parts.known(b,R.counter.name);return {ok:true,got,left:R.counter.day-b.shifts}
  },
  wake(b,o,now){
    if(b.till<0)return no('Kassa on võlgu '+say(-b.till)+' · pane enne raha juurde')
    b.rest=false;b.clock=now;for(const q of b.people)q.told=0;return {ok:true}
  },
  ...Staff.acts,...Parts.acts,
  meet:(b,o,now,luck,note=none)=>Parts.acts.meet(b,o,now,luck,note,{tidy:b=>Object.keys(b.menu).every(g=>stockOf(b,g)>2),does(b,what){
    if(what==='group')for(const g in b.menu)for(let i=0;i<4&&stockOf(b,g)>0;i++)sell(b,g,note)
  }})
}
// Another player buys something to eat (server/business.mjs guest): the owner's price, from the shelf, by the day's limits. who: the buyer.
// A purse has whole euros only, so what the board says is rounded up; all of it is the till's.
export const guestPrice=(b,g)=>Math.ceil(priceOf(b,g)/100)
export function guest(b,who,{g,price},now,note=none){
  const {h}=at(now),s=b.guests
  if(b.rest||h<R.open||h>=R.shut||!b.people.some(q=>Staff.onDuty(b,q,now,b.day)))return no('Kohvik on praegu kinni')
  if(!isGood(g)||!b.menu[g])return no('Seda siin ei ole')
  if(price!==guestPrice(b,g))return no('Hind on muutunud · nüüd €'+guestPrice(b,g))
  if((s.by[who]||0)>=R.guests.each)return no('Täna oled siin juba söönud. Tule homme jälle!')
  if(s.n>=R.guests.day)return no('Täna on köök teiste külalistega kinni')
  if(!take(b,g))return no('See on otsas')
  b.till+=price*100;note('guest',price*100,1);b.total++;s.n++;s.by[who]=(s.by[who]||0)+1;return {ok:true,price}
}
export const turnUp=(b,now,luck)=>Parts.surprise(b,now,luck,['raise','kriitik','muusik','kass',...stockTotal(b)>=12?['ekskursioon']:[]])
export const stockTotal=b=>Object.keys(b.menu).reduce((s,g)=>s+stockOf(b,g),0)

// ---- What closing brings, whole euros. Food is worth nothing to anybody but the customers, nor are the extra tables.
export const closing=b=>Math.max(0,Math.floor((R.price*100*rates.back+Parts.kitWorth(b)+b.till)/100))
export const worth=b=>Math.max(0,closing(b)-Math.max(0,Math.floor(b.till/100)))
export const mayClose=()=>''
// The page sees all but who the guests were.
export const blind=b=>({...b,guests:{n:b.guests.n,by:{}}})
export const seen=b=>({kit:b.kit,seed:b.seed,people:b.people.map(q=>({n:q.n,off:q.off})),rest:b.rest,menu:b.menu,fame:Math.round(b.fame/10)*10,more:b.more,regs:b.regs,stock:Object.fromEntries(Object.keys(b.menu).map(g=>[g,stockOf(b,g)]))})
export const isOpen=(b,now)=>{const {h,day}=at(now);return !b.rest&&h>=R.open&&h<R.shut&&b.people.some(q=>Staff.onDuty(b,q,now,day))}
export const out=b=>Object.keys(b.menu).filter(g=>!stockOf(b,g)&&!comingOf(b,g))
export const snap=b=>({rest:b.rest,out:out(b).length})
export const newsOf=(was,b,now)=>b.rest&&!was.rest?'rest':out(b).length>was.out&&at(now).h<R.shut-4&&b.people.length?'empty':''

// ---- Words.
export const list=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' ja '+l.at(-1)
const low=g=>goods[g].name.toLowerCase()
export const tomorrow=now=>dayNumber(dayOf(now))+1
export function todo(b,now){
  if(b.till<0&&b.rest)return {k:'debt',text:'Raha sai otsa ja kohvik on kinni. Pane kassasse '+say(-b.till)+' ja ava uuesti.'}
  if(b.rest)return {k:'rest',text:'Sind ei olnud kaua. Panin kohviku kinni, et üür ei jookseks.'}
  if(!b.people.length)return {k:'people',text:'Leti taga ei ole kedagi. Palka keegi, siis tuleb hommikul ka pagar.'}
  const {h,n}=at(now),gone=out(b)
  if(h>=R.open&&h<R.shut-2&&gone.length)return {k:'empty',text:list(gone.map(low)).replace(/^./,c=>c.toUpperCase())+(gone.length>1?' on otsas. Too juurde või jäta homseks.':' on otsas. Too juurde või jäta homseks.')}
  const e=eventOf(n+1);if(h>=R.shut-6&&e!=='tavaline'&&b.asked!==b.day)return {k:'plan',text:'Homme: '+events[e].name.toLowerCase()+'. Vaata pagari nimekiri üle.'}
  if(h<R.open||h>=R.shut)return {k:'night',text:'Kohvik on kinni ja avab kell '+R.open+'.'}
  if(!isOpen(b,now))return {k:'late',text:'Keegi ei ole veel tööle jõudnud.'}
  return {k:'open',text:'Kohvik on lahti ja inimesed söövad.'}
}
export const kinds={sales:'Müük',guest:'Teised mängijad',gift:'Ootamatused',goods:'Kaup',wage:'Palk',bonus:'Preemiad',hire:'Tööriided',rent:'Üür',more:'Uued lauad',kit:'Varustus',put:'Panid juurde',take:'Võtsid välja'}
export const signKind=k=>k==='put'||k==='take'||k==='kit'||k==='hire'||k==='more'
export const dayProfit=lines=>lines.filter(l=>!signKind(l.kind)).reduce((s,l)=>s+l.cents,0)
// What a day taught, one or two sentences; d: {sold, missed, waste, queue}.
export function lesson(d){
  const sum=q=>Object.values(q).reduce((s,n)=>s+n,0),top=q=>Object.keys(q).filter(isGood).sort((x,y)=>q[y]-q[x])[0],said=[]
  if(!sum(d.sold)&&!sum(d.missed))return 'Keegi ei käinud.'
  const w=Object.keys(d.waste).filter(isGood).reduce((s,g)=>s+d.waste[g]*R.goods[g].cost,0)
  if(sum(d.missed)>=4)said.push([sum(d.missed)*250,goods[top(d.missed)].name+' sai otsa: '+d.missed[top(d.missed)]+' inimest jäi ilma.'])
  if(w>=700)said.push([w,'Prügikasti läks kaupa '+say(w)+' eest, kõige rohkem '+goods[top(d.waste)].many+'.'])
  if(d.queue>=8)said.push([d.queue*250,Math.round(d.queue)+' inimest ei viitsinud järjekorras oodata.'])
  return said.sort((a,b)=>b[0]-a[0]).slice(0,2).map(q=>q[1]).join(' ')||'Kõike oli parasjagu.'
}

// ---- The place: the ground floor of a house in Vana-Kalamaja tänav (OpenStreetMap: Vana-Kalamaja 9a). x, z: the spot before the door, 1.1 m off
// the wall; a: out to the street.
export const cafe={name:'Kohvik Kõrvetis',street:'Vana-Kalamaja 9a',x:190.18,z:-602.32,a:1.3616,reach:8}
export const atPlace=q=>!!q&&(q.room===room||q.room==='city'&&Math.hypot(q.x-cafe.x,q.z-cafe.z)<=cafe.reach)

