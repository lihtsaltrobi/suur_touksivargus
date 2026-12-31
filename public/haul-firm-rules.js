// B2115: a player's own haulage firm, one more kind of a business (docs/business.md): garages in towns, lorries, drivers, and lines on
// which a lorry goes every so many days. Pure rules for the server (server/business.mjs), the page (haul-firm.js), the simulation
// (dev/haul-firm-year.mjs) and the tests. Rates are in business-rates.js (veod); the towns are haul-places.js, their distances
// haul-roads.js. A line belongs to a garage and leads to another haul yard: a longer one pays more, and keeps a lorry and a driver for the
// day. A lorry wears with every kilometre: whoever does not have it serviced waits for it to break down on the road. More towns are more
// rows of `garages`. Same shape as waste-firm-rules.js: settle(), acts, note(kind, cents, count).
import {rates,H,DAY} from './business-rates.js'
import * as Staff from './business-staff.js'
import * as Parts from './business-parts.js'
import {say} from './business-rules.js'
import {garages,clients,lorries,prices,surprises} from './haul-firm-lines.js'
import {places as towns,byId as townOf,roads} from './haul-places.js'
import {dayOf,mix,dayNumber,charge,signKind as signs,list} from './firm-rules.js'
const {has}=Parts
export {rates,H,DAY,garages,clients,lorries,prices,towns,townOf,dayNumber,list}
export const id='veod',R=rates.veod
export const garageKeys=Object.keys(garages),lorryKeys=Object.keys(R.lorries),priceKeys=Object.keys(R.price3)
const own=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k),none=()=>{},at=t=>{const d=dayOf(t);return {day:d,n:dayNumber(d),h:Staff.hourOf(t)}}

// ---- The lines: 'muuga-tartu' {from, to, m: one way, ferry, every: how many days apart}.
export const lines=garageKeys.flatMap(from=>towns.filter(q=>q.id!==from).map(q=>({id:from+'-'+q.id,from,to:q.id,...roads(from,q.id)})))
lines.forEach((l,i)=>{l.i=i;l.every=1+mix(i,57)%3})
export const byId=Object.fromEntries(lines.map(l=>[l.id,l])),isLine=p=>own(byId,p)
export const usual=p=>R.pay.start+R.pay.km*byId[p].m/1000+(byId[p].ferry?R.pay.ferry:0)
export const payOf=(p,price)=>Math.round(usual(p)*R.price3[price].pays/100)*100
export const rivalOf=(p,n)=>Math.round(usual(p)*R.rival[mix(Math.floor((n+byId[p].i)/7),byId[p].i*19+3)%R.rival.length]/100)*100
export const agrees=(b,p,price,n)=>payOf(p,price)<=rivalOf(p,n)*(1+(b.fame-50)/100*R.loyal)
export const fineOf=p=>Math.round(usual(p)*R.fine/100)*100
export const helpOf=(b,p)=>Math.round(payOf(p,dealAt(b,p)?.price||'tava')*R.help/100)*100
export const offers=(b,n)=>lines.filter(l=>b.garages.includes(l.from)&&!b.deals.some(d=>d.p===l.id)&&!(b.after[l.id]>n)).map(l=>[mix(n,l.i*29+11),l.id]).sort((x,y)=>x[0]-y[0]).map(q=>q[1]).slice(0,R.offers)

// ---- The firm. lorries: [{i, type, home, wear (0…), km, down (until), gift}]; deals: [{p, price, due (day), late, done}];
// trips: [{i, m, who, p, at, ts: [there, unloaded, back, ready], k, pay, broke}].
export const fresh=(now,seen=now)=>({kind:'veod',till:R.cash,clock:now,seen,rest:false,owed:0,day:dayOf(now),seed:Math.floor(seen/1000)%1e6+29,people:[],gone:[],left:null,fame:rates.fame,kit:[],chance:null,lastChance:'',gap:now+DAY,
  care:'varakult',garages:['muuga'],lorries:[{i:1,type:'vana',home:'muuga',wear:20,km:0,down:0,gift:1}],next:2,deals:[],trips:[],nr:1,after:{},slips:0,total:0,lost:null,broke:null,today:{trips:0,late:0,paid:0,km:0},was:null})
export const dealAt=(b,p)=>b.deals.find(d=>d.p===p),lorryAt=(b,m)=>b.lorries.find(l=>l.i===m)
export const tripOf=(b,m)=>b.trips.find(r=>r.m===m),tripWith=(b,p)=>b.trips.find(r=>r.p===p),tripBy=(b,who)=>b.trips.find(r=>r.who===who)
export const roomOf=(b,g)=>R.slots-b.lorries.filter(l=>l.home===g).length
export const dueOn=(b,n)=>b.deals.filter(d=>d.due<=n&&!tripWith(b,d.p)).map(d=>d.p)
// How likely a lorry breaks down on a line: hardly ever when it is looked after.
export const riskOf=(b,l,m)=>Math.min(.85,R.risk.least+Math.max(0,l.wear-R.risk.from)/100*R.risk.more*(.5+m/2e5))
export const wearOf=(l,m,q)=>2*m/1000*R.lorries[l.type].wears*(q?.good==='hands'?.6:1)
export const serviceCost=(b,l)=>Math.round((R.service.start+l.wear*R.service.point)*(has(b,'tookoda')?rates.tookoda.repair:1)/100)*100
// How long a trip takes a driver, one way and at each end.
export const spell=(b,l,p,v=1)=>{const o=byId[p],go=(o.m/(R.lorries[l.type].speed/3.6)*1000+(o.ferry?R.sea:0))/v,load=R.load*(has(b,'korrapidaja')?rates.korrapidaja.load:1);return {go,load,all:2*go+2*load}}

function newDay(b,day,note){
  const n=dayNumber(day)
  if(b.today.trips||b.today.late)b.was={day:b.day,...b.today}
  b.today={trips:0,late:0,paid:0,km:0};b.day=day
  for(const d of [...b.deals])if(d.due<n&&!tripWith(b,d.p)){
    d.late+=R.price3[d.price].sore;b.today.late++;charge(b,'fine',fineOf(d.p),note);Parts.known(b,R.lateFame)
    if(d.late>=R.lates)lose(b,d)
  }
  for(const p of Object.keys(b.after))if(b.after[p]<=n)delete b.after[p]
}
function lose(b,d){b.deals.splice(b.deals.indexOf(d),1);b.after[d.p]=dayNumber(b.day)+R.gone;b.lost={p:d.p,at:b.clock};Parts.known(b,R.lostFame)}
const STEP=10*60e3
export function settle(b,now,rainAt=none,note=none){
  while(b.clock<now){
    if(b.rest){b.clock=now;break}
    const t=b.clock,till=b.seen+rates.rest,next=Math.min(now,(Math.floor(t/STEP)+1)*STEP,Math.max(t+1,till)),dt=next-t,{day,n}=at(t),wet=Math.max(0,Math.min(1,rainAt(t)||0))
    if(b.day!==day)newDay(b,day,note)
    b.owed+=R.rent*b.garages.length*dt/DAY
    if(b.owed>=100){const c=Math.floor(b.owed);b.owed-=c;charge(b,'rent',c,note)}
    if(b.people.length)Staff.feel(b,dt,t)
    Parts.forget(b,dt,R.fameDays)
    if(b.chance&&t>=b.chance.until){const c=b.chance;b.chance=null;if(surprises[c.id]?.trouble){charge(b,'damage',R.damage,note);Parts.known(b,R.sore)}}
    for(const r of [...b.trips])goOn(b,r,t,note)
    // A lorry that stands goes to the workshop by itself once it is as worn as the owner lets it get.
    for(const l of b.lorries)if(l.wear>=R.care[b.care]&&!(l.down>t)&&!tripOf(b,l.i)&&b.till>=serviceCost(b,l))mended(b,l,t,note)
    crew(b,t,n,wet>.4?1:0,note)
    b.clock=next
    if(next>=till)close(b)
  }
  if(now>=b.clock&&!b.rest){const d=dayOf(now);if(b.day!==d)newDay(b,d,note)}
  return b
}
function close(b){b.rest=true;b.owed=0;b.trips=[];b.chance=null}

// ---- The trips. The late ones first, then the one that pays most; the least worn lorry of that garage goes.
function mended(b,l,t,note){const c=serviceCost(b,l);b.till-=c;note('repair',-c,1);l.wear=0;l.down=t+R.service.time*(has(b,'tookoda')?rates.tookoda.time:1)}
function crew(b,t,n,wet,note){
  for(const q of b.people){
    if(!Staff.onDuty(b,q,t,b.day)||tripBy(b,q.n))continue
    if(q.day===b.day&&q.count&&Staff.hourOf(t)>=R.lastOut)continue // nobody sets out on a second long way in the evening
    const due=dueOn(b,n).sort((x,y)=>dealAt(b,x).due-dealAt(b,y).due||usual(y)-usual(x));if(!due.length)return
    for(const p of due){
      const l=b.lorries.filter(l=>l.home===byId[p].from&&!(l.down>t)&&!tripOf(b,l.i)).sort((x,y)=>x.wear-y.wear)[0];if(!l)continue
      Staff.begin(b,q,b.day,(kind,c)=>charge(b,kind,c,note));start(b,l,q,p,t,wet);break
    }
  }
}
function start(b,l,q,p,t,wet){
  const i=b.nr++,who=Staff.who(b,q),v=Staff.pull(b,q,1,wet)*(who.bad==='forgets'?R.forgets:1),{go,load}=spell(b,l,p,Math.max(.4,v))
  const broke=(mix(b.seed+i,43)%1e4)/1e4<riskOf(b,l,byId[p].m),ts=[t+load,t+load+go,t+2*load+go,t+2*load+2*go]
  if(broke)for(let k=1;k<4;k++)ts[k]+=R.fix // it stands by the road until the mechanic comes: late, but it gets there
  b.trips.push({i,m:l.i,who:q.n,p,at:t,k:0,ts:ts.map(Math.round),...broke&&{broke:1}})
}
function goOn(b,r,t,note){
  const q=b.people.find(q=>q.n===r.who),l=lorryAt(b,r.m);if(!q||!l)return void letGo(b,r)
  while(r.k<r.ts.length&&r.ts[r.k]<=t){
    const k=r.k++
    if(k===1&&r.broke){b.broke={m:l.i,at:t,p:r.p};l.wear=Math.min(150,l.wear+10);charge(b,'repair',Math.round(R.repair*(has(b,'tookoda')?rates.tookoda.repair:1)),note);Parts.known(b,-1)}
    if(k===2){brought(b,r,t,note);slip(b,q,r.p,t)}
    if(k===3){
      const m=byId[r.p].m,km=2*m/1000;l.wear=Math.min(150,l.wear+wearOf(l,m,Staff.who(b,q)));l.km+=Math.round(km);b.today.km+=Math.round(km)
      charge(b,'fuel',Math.round(R.lorries[l.type].fuel*km),note);b.trips=b.trips.filter(o=>o!==r)
      const parts=Math.max(1,Math.round(m/R.part));for(let j=0;j<parts;j++)Staff.didOne(b,q,j?none:note,(kind,c)=>charge(b,kind,c,note)) // a long line is more than one job
    }
  }
}
function brought(b,r,t,note){
  const d=dealAt(b,r.p),n=at(t).n;b.today.trips++;b.total++;if(!d)return
  const late=n>d.due,c=Math.round(payOf(r.p,d.price)*(late?R.half:1)/100)*100
  b.till+=c;b.today.paid+=c;note('sales',c,1);d.done++;d.due=Math.max(n,d.due)+byId[r.p].every;r.pay=c;if(!late){d.late=Math.max(0,d.late-R.mends);Parts.known(b,R.price3[d.price].name)}
}
// Nobody drives it home any more: the lorry comes back by itself with whoever is at hand, what was not brought waits.
export function letGo(b,r){b.trips=b.trips.filter(o=>o!==r)}
function slip(b,q,p,t){
  const i=b.slips++,s=Staff.who(b,q),r=(mix(b.seed+i,61)%1e4)/1e4
  if(b.chance||r>=R.slip*(s.good==='neat'?R.neat:1)*(s.bad==='clumsy'?R.clumsy:1))return
  const kind=['valelinn','kitsed'][mix(b.seed+i,17)%2];b.chance={id:kind,until:t+R.stands,at:t,n:q.n,p};b.lastChance=kind
}

// ---- What the owner does.
const no=error=>({error}),short=(b,c)=>no('Kassas ei jätku raha · vaja '+say(c)+', kassas '+say(b.till)),shut='Praegu on kinni · ava uuesti'
export const partOf=l=>l.gift?R.scrap:Math.floor(R.lorries[l.type].price*rates.back*Math.max(.4,1-l.wear/200))
export const garagePrice=b=>R.garage*b.garages.length
export const acts={
  // A line. The first load waits at once.
  sign(b,{p,price},now){
    if(b.rest)return no(shut)
    if(!isLine(p)||!own(R.price3,price))return no('?')
    const {n}=at(now);if(dealAt(b,p))return no('See liin on sul juba')
    if(b.deals.length>=R.deals)return no('Rohkem kui '+R.deals+' liini ei jõua keegi')
    if(!offers(b,n).includes(p))return no('See klient praegu vedajat ei otsi')
    if(!agrees(b,p,price,n))return no('Teised vedajad küsivad '+say(rivalOf(p,n)))
    b.deals.push({p,price,due:n,late:0,done:0});return {ok:true}
  },
  drop(b,{p},now,luck,note=none){
    const d=dealAt(b,p);if(!d)return no('Seda liini ei ole')
    if(tripWith(b,p))return no('Rekka on praegu teel')
    if(b.till<R.drop)return short(b,R.drop)
    b.till-=R.drop;note('fine',-R.drop,1);b.deals.splice(b.deals.indexOf(d),1);b.after[p]=at(now).n+R.again;return {ok:true}
  },
  raise(b,{p},now){
    const d=dealAt(b,p),to=d&&priceKeys[priceKeys.indexOf(d.price)+1];if(!to)return no('?')
    if(d.done<R.raise||d.late>=1)return no('Enne vii koorem '+R.raise+' korda õigel päeval kohale')
    if(!agrees(b,p,to,at(now).n))return no('Teised vedajad küsivad '+say(rivalOf(p,at(now).n)))
    d.price=to;d.done=0;return {ok:true}
  },
  // Another haulier takes it once, for more than the client pays.
  help(b,{p},now,luck,note=none){
    const d=dealAt(b,p);if(!d||d.due>at(now).n)return no('Seal ei oota praegu midagi')
    if(tripWith(b,p))return no('Rekka on juba teel')
    const c=helpOf(b,p);if(b.till<c)return short(b,c)
    b.till-=c;note('help',-c,1);brought(b,{p},now,note);return {ok:true}
  },
  care(b,{to}){if(!own(R.care,to))return no('?');b.care=to;return {ok:true}},
  service(b,{m},now,luck,note=none){
    const l=lorryAt(b,m);if(!l)return no('?')
    if(tripOf(b,m))return no('Rekka on praegu teel')
    if(l.down>now)return no('Rekka on juba hoolduses')
    if(l.wear<5)return no('Rekka on korras')
    const c=serviceCost(b,l);if(b.till<c)return short(b,c)
    mended(b,l,now,note);return {ok:true}
  },
  buy(b,{type,price,home},now,luck,note=none){
    if(b.rest)return no(shut)
    if(!own(R.lorries,type)||!b.garages.includes(home))return no('?')
    if(roomOf(b,home)<1)return no('Selles garaažis on ruumi '+R.slots+' rekkale')
    const c=R.lorries[type].price;if(price!==c)return no('Hind on muutunud · nüüd '+say(c));if(b.till<c)return short(b,c)
    b.till-=c;note('more',-c,1);const l={i:b.next++,type,home,wear:type==='vana'?20:0,km:0,down:0};b.lorries.push(l);return {ok:true,m:l.i}
  },
  move(b,{m,home}){
    const l=lorryAt(b,m);if(!l||!b.garages.includes(home))return no('?')
    if(tripOf(b,m))return no('Rekka on praegu teel')
    if(l.home===home)return {ok:true}
    if(roomOf(b,home)<1)return no('Seal ei ole ruumi')
    l.home=home;return {ok:true}
  },
  part(b,{m},now,luck,note=none){
    const l=lorryAt(b,m);if(!l)return no('?')
    if(tripOf(b,m))return no('Rekka on praegu teel')
    if(b.lorries.length<2)return no('Viimast rekkat ära müü')
    const c=partOf(l);b.till+=c;note('more',c,1);b.lorries=b.lorries.filter(o=>o!==l);return {ok:true}
  },
  garage(b,{home,price},now,luck,note=none){
    if(b.rest)return no(shut)
    if(!own(garages,home)||b.garages.includes(home))return no('?')
    const c=garagePrice(b);if(price!==c)return no('Hind on muutunud · nüüd '+say(c));if(b.till<c)return short(b,c)
    b.till-=c;note('more',-c,1);b.garages=[...b.garages,home];return {ok:true}
  },
  wake(b,o,now){
    if(b.till<0)return no('Kassa on võlgu '+say(-b.till)+' · pane enne raha juurde')
    b.rest=false;b.clock=now;b.day=at(now).day;for(const d of b.deals){d.late=0;d.due=at(now).n}for(const q of b.people)q.told=0;return {ok:true}
  },
  ...Staff.acts,...Parts.acts,
  fire(b,o){const r=Staff.acts.fire(b,o);if(r.ok){const q=tripBy(b,o.n);if(q)letGo(b,q)}return r},
  meet:(b,o,now,luck,note=none)=>Parts.acts.meet(b,o,now,luck,note,{does(b,what){charge(b,'damage',what==='paid'?R.paid:R.coffee,note)}})
}
export const turnUp=(b,now,luck)=>Parts.surprise(b,now,luck,['raise','opilane','ajaleht'])
export const inTrouble=(b,now)=>{const c=Parts.waiting(b,now);return c&&surprises[c.id]?.trouble?c:null}

// ---- What closing brings, whole euros.
const paidFor=b=>b.garages.reduce((s,g,i)=>s+i*R.garage,0)
export const closing=b=>Math.max(0,Math.floor((R.price*100*rates.back+paidFor(b)*rates.back+Parts.kitWorth(b)+b.lorries.reduce((s,l)=>s+partOf(l),0)+b.till)/100))
export const worth=b=>Math.max(0,closing(b)-Math.max(0,Math.floor(b.till/100)))
export const mayClose=()=>''
// Nobody is told which trip will break down.
export const blind=b=>({...b,trips:b.trips.map(({broke,...r})=>r)})
// Where a trip is at a time: {at: a town} standing (loading or unloading), or {from, to, f} between two; null when it is over.
export function whereTrip(r,t){
  const k=r.ts.findIndex(e=>t<e);if(k<0)return null
  const {from,to}=byId[r.p],s=k?r.ts[k-1]:r.at
  return k%2?{from:k===1?from:to,to:k===1?to:from,f:Math.max(0,(t-s)/(r.ts[k]-s||1))}:{at:k?to:from}
}
export function whereIs(b,q,now){
  if(b.rest)return null
  const r=tripBy(b,q.n);if(r)return {...whereTrip(r,now),i:r.i,p:r.p}
  return Staff.onDuty(b,q,now,b.day)?{at:b.garages[0],free:true}:null
}
export const seen=(b,now=b.clock)=>({kind:'veod',kit:b.kit,seed:b.seed,rest:b.rest,garages:b.garages,people:b.people.map(q=>({n:q.n,off:q.off,mood:rates.mood})),lorries:b.lorries.map(l=>({i:l.i,type:l.type,home:l.home,out:!!tripOf(b,l.i),down:l.down>now}))})
export const snap=b=>({rest:b.rest,chance:b.chance?.id||'',due:dueOn(b,dayNumber(b.day)),late:b.deals.filter(d=>d.late>=1).length,lost:b.lost?.at||0,broke:b.broke?.at||0})
export const newsOf=(was,b,now)=>b.rest&&!was.rest?'rest':(b.lost?.at||0)!==was.lost?'lost':(b.broke?.at||0)!==was.broke?'broke':b.chance&&b.chance.id!==was.chance&&surprises[b.chance.id]?.trouble&&now<b.chance.until?'trouble':b.deals.filter(d=>d.late>=1).length>was.late?'late':''

// ---- Where it is in the world: the free side of the haul yard of its first town.
export const spot=g=>{const q=townOf[g],[ox,oz]=q.out;return {name:garages[g].name,street:q.name,x:Math.round((q.x-oz*-9)*10)/10,z:Math.round((q.z+ox*-9)*10)/10,out:q.out}}
export const garageAt=spot('muuga')
export const meetReach=40
export const atPlace=q=>!!q&&q.room==='city'&&garageKeys.some(g=>{const s=townOf[g];return Math.hypot(q.x-s.x,q.z-s.z)<=70})
export const meetAt=(b,q,now)=>{const w=whereIs(b,q,now);return w?.at?townOf[w.at]:null}
export const chancePlace=b=>!b.chance?null:townOf[b.garages[0]]

// ---- Words.
export const lineName=p=>{const l=byId[p];return short3(townOf[l.from])+' – '+short3(townOf[l.to])}
const names={muuga:'Muuga',juri:'Jüri',rakvere:'Rakvere',narva:'Narva',imavere:'Imavere',tartu:'Tartu',parnu:'Pärnu',valga:'Valga',koidula:'Koidula',muhu:'Muhu'},short3=q=>names[q.id]
export const townName=g=>names[g]
export const dayWord=(due,n)=>due<n?'pidi minema '+(due===n-1?'eile':(n-due)+' päeva tagasi'):due===n?'täna':due===n+1?'homme':(due-n)+' päeva pärast'
export function todo(b,now){
  const n=at(now).n,c=inTrouble(b,now),due=dueOn(b,n),worn=b.lorries.find(l=>l.wear>=R.risk.from&&!tripOf(b,l.i)&&!(l.down>now))
  if(b.till<0&&b.rest)return {k:'debt',text:'Raha sai otsa ja firma on kinni. Pane kassasse '+say(-b.till)+' ja ava uuesti.'}
  if(b.rest)return {k:'rest',text:'Sind ei olnud kaua. Rekkad seisavad ja kliendid ootavad.'}
  if(c)return {k:'trouble',text:surprises[c.id].title+'. Mine garaaži või lahenda telefonis.'}
  if(!b.people.length)return {k:'people',text:'Rekka on olemas, juhti ei ole. Ise sõidad Malle juures.'}
  if(!b.deals.length)return {k:'deals',text:'Liine ei ole. Vali esimene: koorem ootab juba.'}
  if(worn)return {k:'worn',m:worn.i,text:'Rekka on kulunud ja võib tee peal seisma jääda. Hooldus on odavam.'}
  if(due.length){const late=due.filter(p=>dealAt(b,p).due<n);return {k:late.length?'late':'due',text:late.length?'Klient ootab eilsest: '+lineName(late[0])+'.':due.length===1?'Täna läheb veel üks koorem.':'Täna läheb veel '+due.length+' koormat.'}}
  if(b.trips.length)return {k:'work',text:b.trips.length===1?'Üks rekka on teel.':b.trips.length+' rekkat on teel.'}
  return {k:'calm',text:'Täna on kõik kohale viidud. Järgmine koorem läheb '+dayWord(Math.min(...b.deals.map(d=>d.due)),n)+'.'}
}
export const kinds={sales:'Veod',gift:'Ootamatused',fuel:'Kütus',repair:'Hooldus ja remont',wage:'Palk',bonus:'Preemiad',hire:'Tööriided',rent:'Garaaži rent',fine:'Trahvid',damage:'Kahjud ja kohvid',help:'Teine vedaja',more:'Rekkad ja garaažid',kit:'Varustus',put:'Panid juurde',take:'Võtsid välja'}
export const signKind=signs
export const dayProfit=l=>l.filter(l=>!signs(l.kind)).reduce((s,l)=>s+l.cents,0)
// How far one is from founding the firm; skill: {exp} from driving (haul-career-rules.js).
export const mayFound=q=>!!q&&q.exp>=R.skill.exp
export const skillWord=q=>'Rekkajuhi kogemust '+Math.min(q?.exp||0,R.skill.exp)+'/'+R.skill.exp
