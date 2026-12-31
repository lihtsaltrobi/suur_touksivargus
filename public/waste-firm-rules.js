// B2108: a player's own waste firm in Lasnamäe, one more kind of a business (docs/business.md): from Kolm Kotti's bin lorry (waste-rules.js)
// to one's own. Pure rules for the server (server/business.mjs, server/waste.mjs), the page (waste-firm.js), the simulation
// (dev/waste-firm-year.mjs) and the tests. Rates are in business-rates.js (jaatmed), places and streets in waste-firm-places.js.
// Everything is counted in bins. A customer's bins are full after so many days and have to be emptied on that day; a round goes from the
// yard over the customers to the tip and home. What a round brings and costs hangs on who lies on it, how full the lorry is and who drives.
// Kolm Kotti, the firm of the job, bids under whoever asks a lot. Same shape as plough-rules.js: settle(), acts, note(kind, cents, count).
import {rates,H,DAY} from './business-rates.js'
import * as Staff from './business-staff.js'
import * as Parts from './business-parts.js'
import {say} from './business-rules.js'
import {customers,sorts,lorries,loads,prices,stuff,surprises} from './waste-firm-lines.js'
import {places,byId,isPlace,yard,gate,metres,tour,way,binAt,inYard} from './waste-firm-places.js'
import {dayOf,mix,dayNumber,charge,signKind as signs,list} from './firm-rules.js'
const {has}=Parts
export {rates,H,DAY,customers,sorts,lorries,loads,prices,stuff,places,byId,isPlace,yard,dayNumber,list,metres,tour,way,binAt}
export const id='jaatmed',R=rates.jaatmed
export const MINE=-1,FRIEND=-2,lorryKeys=Object.keys(R.lorries),loadKeys=Object.keys(R.load),priceKeys=Object.keys(R.price3),stuffKeys=Object.keys(R.sells)
const own=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k),none=()=>{},at=t=>{const d=dayOf(t);return {day:d,n:dayNumber(d),h:Staff.hourOf(t)}},index=Object.fromEntries(places.map((p,i)=>[p.id,i]))

// ---- The market: what a customer pays, what Kolm Kotti asks, what waste is worth today. The same for everybody.
export const usual=p=>byId[p].bins*R.kinds[byId[p].kind].pay*R.area[byId[p].district]
export const payOf=(p,price)=>Math.round(usual(p)*R.price3[price].pays/100)*100
export const rivalOf=(p,n)=>Math.round(usual(p)*R.rival[mix(Math.floor((n+index[p])/7),index[p]*19+3)%R.rival.length]/100)*100
export const agrees=(b,p,price,n)=>payOf(p,price)<=rivalOf(p,n)*(1+(b.fame-50)/100*R.loyal)
export const fineOf=p=>R.kinds[byId[p].kind].fine
export const helpOf=(b,p)=>Math.round(payOf(p,dealAt(b,p)?.price||'tava')*R.help/100)*100
export const offers=(b,n)=>places.map((s,i)=>[mix(n,i*29+11),s.id]).sort((x,y)=>x[0]-y[0]).map(q=>q[1]).filter(p=>!b.deals.some(d=>d.p===p)&&!(b.after[p]>n)).slice(0,R.offers)
// The price of a day goes from one height to another over four days, so that one sees which way it goes.
export function sellOf(k,n){
  const i=stuffKeys.indexOf(k),of=q=>(mix(q,i*7+101)%1000)/999,q=Math.floor((n+i)/4),f=((n+i)%4)/4
  return Math.round(R.sells[k]*(1-R.swing+2*R.swing*(of(q)*(1-f)+of(q+1)*f)))
}
export const priceWord=(k,n)=>{const v=sellOf(k,n)/R.sells[k];return v>1.15?'hea hind':v<.85?'kehv hind':'tavaline hind'}

// ---- The firm. lorries: [{i, type, down (until), gift}]; deals: [{p, price, due (day), late, done, m (0 any lorry), bid: {until, at}, quiet (day)}];
// rounds: [{i, m, who (n of the staff, MINE, FRIEND), ids, k (steps done), ts (when each step is over), broke, load, bins, paid}].
export const fresh=(now,seen=now)=>({kind:'jaatmed',till:R.cash,clock:now,seen,rest:false,owed:0,day:dayOf(now),seed:Math.floor(seen/1000)%1e6+17,people:[],gone:[],left:null,fame:rates.fame,kit:[],chance:null,lastChance:'',gap:now+DAY,
  lorries:[{i:1,type:'vana',down:0,gift:1}],next:2,deals:[],rounds:[],nr:1,after:{},load:'paras',sort:false,open:false,store:{paber:0,metall:0,taara:0},slips:0,total:0,lost:null,today:{bins:0,late:0,paid:0,m:0},was:null})
export const dealAt=(b,p)=>b.deals.find(d=>d.p===p),lorryAt=(b,m)=>b.lorries.find(l=>l.i===m)
export const roundOf=(b,m)=>b.rounds.find(r=>r.m===m),roundWith=(b,p)=>b.rounds.find(r=>r.ids.includes(p)&&!isDone(r,p)),roundBy=(b,who)=>b.rounds.find(r=>r.who===who)
export const holdOf=(b,l)=>Math.floor(R.lorries[l.type].hold*(has(b,'press')?rates.press.hold:1))
export const heapOf=b=>has(b,'katus')?rates.katus.heap:R.heap
// A customer nobody came to in time has more in the bins.
export const binsOf=(d,n)=>byId[d.p].bins+(n>d.due?1:0),binsIn=(b,ids,n)=>ids.reduce((s,p)=>s+binsOf(dealAt(b,p)||{p,due:n},n),0)
export const dueOn=(b,n)=>b.deals.filter(d=>d.due<=n&&!roundWith(b,d.p)).map(d=>d.p)
// Which of these go on one round of a lorry: in the shortest order, those that are late first of all, as long as they fit.
export function fits(b,l,ids,n){
  const most=Math.floor(holdOf(b,l)*R.load[b.load]),late=p=>n>(dealAt(b,p)?.due??n),got=[];let load=0
  for(const p of [...tour(ids).ids].sort((x,y)=>late(y)-late(x))){const k=binsOf(dealAt(b,p)||{p,due:n},n);if(load+k<=most||!got.length){got.push(p);load+=k}}
  return tour(got).ids
}
// How likely a lorry with so many bins breaks down on its round.
export const riskOf=(b,l,bins)=>Math.min(.9,(R.lorries[l.type].breaks+Math.max(0,bins/holdOf(b,l)-1)*R.over)*(has(b,'tookoda')?rates.tookoda.breaks:1)*(b.people.some(q=>Staff.who(b,q).good==='hands')?.5:1))
export const steps=r=>r.ids.length*2+3
const isDone=(r,p)=>r.ts?r.k>r.ids.indexOf(p)*2+1:!!r.did?.includes(p)

function newDay(b,day,note){
  const n=dayNumber(day)
  if(b.today.bins||b.today.late)b.was={day:b.day,...b.today}
  b.today={bins:0,late:0,paid:0,m:0};b.day=day
  for(const d of [...b.deals])if(d.due<n&&!roundWith(b,d.p)){
    d.late++;b.today.late++;charge(b,'fine',fineOf(d.p),note);Parts.known(b,R.lateFame)
    if(d.late>=R.lates)lose(b,d,'late')
  }
  // Kolm Kotti asks round, one customer at a time.
  if(!b.deals.some(d=>d.bid)){const d=b.deals.find((d,i)=>!(d.quiet>n)&&(mix(b.seed+n,index[d.p]*13+5)%1e4)/1e4<R.price3[d.price].bid*3**(1-b.fame/50));if(d)d.bid={until:b.clock+R.bid.stands,at:b.clock}}
  for(const p of Object.keys(b.after))if(b.after[p]<=n)delete b.after[p]
}
function lose(b,d,why){b.deals.splice(b.deals.indexOf(d),1);b.after[d.p]=dayNumber(b.day)+R.gone;b.lost={p:d.p,at:b.clock,why};Parts.known(b,R.lostFame)}
const STEP=10*60e3
export function settle(b,now,rainAt=none,note=none){
  while(b.clock<now){
    if(b.rest){b.clock=now;break}
    const t=b.clock,till=b.seen+rates.rest,next=Math.min(now,(Math.floor(t/STEP)+1)*STEP,Math.max(t+1,till)),dt=next-t,{day,n}=at(t),wet=Math.max(0,Math.min(1,rainAt(t)||0))
    if(b.day!==day)newDay(b,day,note)
    b.owed+=R.rent*dt/DAY
    if(b.owed>=100){const c=Math.floor(b.owed);b.owed-=c;charge(b,'rent',c,note)}
    if(b.people.length)Staff.feel(b,dt,t)
    Parts.forget(b,dt,R.fameDays)
    if(wet&&b.store.paber&&!has(b,'katus'))b.store.paber*=1-R.wet*wet*dt/H
    for(const d of [...b.deals])if(d.bid&&t>=d.bid.until)lose(b,d,'kolk')
    if(b.chance&&t>=b.chance.until){const c=b.chance;b.chance=null;if(surprises[c.id]?.trouble){charge(b,'damage',R.damage,note);Parts.known(b,R.sore)}}
    for(const r of [...b.rounds]){if(r.who<0){if(t>=r.at+R.own.away)letGo(b,r,note)}else goOn(b,r,t,note)}
    crew(b,t,n,wet>.4?1:0,note)
    b.clock=next
    if(next>=till)close(b)
  }
  if(now>=b.clock&&!b.rest){const d=dayOf(now);if(b.day!==d)newDay(b,d,note)}
  return b
}
function close(b){b.rest=true;b.owed=0;b.rounds=[];b.chance=null;for(const d of b.deals)delete d.bid}

// ---- The rounds of the staff.
function crew(b,t,n,wet,note){
  for(const q of b.people){
    if(!Staff.onDuty(b,q,t,b.day)||roundBy(b,q.n))continue
    const due=dueOn(b,n);if(!due.length)return
    for(const l of [...b.lorries].sort((x,y)=>holdOf(b,y)-holdOf(b,x))){
      if(l.down>t||roundOf(b,l.i))continue
      const may=due.filter(p=>!dealAt(b,p).m||dealAt(b,p).m===l.i);if(!may.length)continue
      Staff.begin(b,q,b.day,(kind,c)=>charge(b,kind,c,note));start(b,l,q,fits(b,l,may,n),t,n,wet);break
    }
  }
}
function start(b,l,q,ids,t,n,wet){
  const bins=ids.map(p=>binsOf(dealAt(b,p),n)),all=bins.reduce((s,v)=>s+v,0),i=b.nr++,who=Staff.who(b,q),ts=[];let was='yard',now=t
  const pull=k=>{const c=q.count;q.count+=k;const v=Staff.pull(b,q,1,wet)*(who.bad==='forgets'?R.forgets:1);q.count=c;return v},go=(a,z)=>metres(a,z)/(R.lorries[l.type].speed/3.6)*1000
  ids.forEach((p,k)=>{ts.push(now+=go(was,p));ts.push(now+=bins[k]*R.bin/pull(k));was=p})
  ts.push(now+=go(was,'tip'));ts.push(now+=R.tip+(b.sort?all*R.sort.time/pull(ids.length):0));ts.push(now+go('tip','yard'))
  // Whether it breaks down, and where: the more on it, the later on the way.
  const broke=(mix(b.seed+i,43)%1e4)/1e4<riskOf(b,l,all)?Math.max(0,ids.length-1-mix(b.seed+i,71)%2):-1
  b.rounds.push({i,m:l.i,who:q.n,ids,bins,at:t,k:0,ts:ts.map(Math.round),load:0,sort:b.sort,...broke>=0&&{broke}})
}
function goOn(b,r,t,note){
  const q=b.people.find(q=>q.n===r.who),pay=(kind,c)=>charge(b,kind,c,note)
  if(!q)return void letGo(b,r,note)
  while(r.k<r.ts.length&&r.ts[r.k]<=t){
    const k=r.k++,i=k>>1
    if(k<r.ids.length*2){
      if(!(k%2))continue
      const p=r.ids[i];empty(b,r,p,r.bins[i],t,note);Staff.didOne(b,q,note,pay);slip(b,q,p,t,note)
      if(r.broke===i){breaks(b,r,t,note);return}
    }else if(k===r.ids.length*2+1){
      dump(b,r,r.sort?1:0,note);if(r.sort)for(let j=0;j<Math.floor(r.bins.reduce((s,v)=>s+v,0)/R.sort.jobs);j++)Staff.didOne(b,q,none,pay)
    }
  }
  if(r.k>=r.ts.length)over(b,r,note)
}
const over=(b,r,note)=>{const m=tour(r.ids).m;b.today.m+=m;charge(b,'fuel',Math.round(R.fuel*m/1000*(R.lorries[lorryAt(b,r.m)?.type]?.fuel||1)),note);b.rounds=b.rounds.filter(o=>o!==r)}
// A customer's bins are empty.
function empty(b,r,p,bins,t,note){
  const d=dealAt(b,p),n=at(t).n;r.load+=bins;b.today.bins+=bins;b.total++;if(!d)return 0
  const late=n>d.due,c=Math.round(payOf(p,d.price)*(late?R.half:1)/100)*100
  b.till+=c;b.today.paid+=c;note('sales',c,1);d.done++;d.due=n+byId[p].every;if(!late){d.late=Math.max(0,d.late-R.mends);Parts.known(b,R.price3[d.price].name)}
  r.paid=(r.paid||0)+c;return c
}
// At the tip: a bin's gate money; sorted, less of it, and what is worth something goes home to the yard's heaps.
function dump(b,r,sorted,note){
  if(!r.load)return
  charge(b,'gate',Math.round(r.load*R.gate*(1-sorted*(1-R.sort.gate))),note)
  if(sorted){const share=sorted*r.load/r.bins.reduce((s,v)=>s+v,0);r.ids.forEach((p,i)=>{for(const k of stuffKeys)b.store[k]=Math.min(heapOf(b),b.store[k]+R.gives[byId[p].kind][k]*r.bins[i]*share)})}
  r.load=0
}
function breaks(b,r,t,note){
  const l=lorryAt(b,r.m);if(l)l.down=t+R.down;charge(b,'repair',Math.round(R.repair*(has(b,'tookoda')?rates.tookoda.repair:1)),note);b.broke={m:r.m,at:t};dump(b,r,0,note);over(b,r,note)
}
export function letGo(b,r,note=none){dump(b,r,0,note);over(b,r,note)}
// One of the staff does something silly: the owner hears of it and sees to it, or it costs. Drawn from the firm's own seed.
function slip(b,q,p,t,note){
  const i=b.slips++,s=Staff.who(b,q),r=(mix(b.seed+i,61)%1e4)/1e4
  if(r>=R.slip*(s.good==='neat'?R.neat:1)*(s.bad==='clumsy'?R.clumsy:1))return
  if(b.chance&&surprises[b.chance.id]?.trouble)return void charge(b,'damage',R.damage,note)
  const kind=['kabiin','umber','tugitool'][mix(b.seed+i,17)%3];b.chance={id:kind,until:t+R.stands,at:t,n:q.n,p};b.lastChance=kind
}

// ---- What the server does for whoever drives themselves (server/waste.mjs): never a message of the page.
export function takes(b,{m,ids,who=MINE,name=''},now){
  if(b.rest)return {error:shut}
  const l=m?lorryAt(b,m):b.lorries.find(l=>!(l.down>now)&&!roundOf(b,l.i)),n=at(now).n
  if(!l||l.down>now)return {error:l?'Auto on remondis':'Kõik autod on väljas'}
  if(roundOf(b,l.i))return {error:'See auto on juba ringil'}
  if(who===MINE&&roundBy(b,MINE))return {error:'Sul on juba ring pooleli'}
  const due=dueOn(b,n),list=Array.isArray(ids)?[...new Set(ids)].filter(p=>due.includes(p)):fits(b,l,due,n);if(!list.length)return {error:'Kellegi kastid ei ole praegu täis'}
  if(binsIn(b,list,n)>holdOf(b,l)*R.cram)return {error:'Nii palju ei mahu autosse ka jalaga surudes'}
  const go=tour(list).ids,r={i:b.nr++,m:l.i,who,ids:go,bins:go.map(p=>binsOf(dealAt(b,p),n)),at:now,k:0,did:[],load:0,sort:b.sort,...name&&{name}};b.rounds.push(r);return {ok:true,round:r}
}
export const mineAt=(b,i)=>b.rounds.find(r=>r.i===i&&r.who<0)
export function emptied(b,i,p,now,note=none){
  const r=mineAt(b,i);if(!r||!r.ids.includes(p)||r.did.includes(p))return {error:'Juba tehtud'}
  r.did=[...r.did,p];r.at=now;Parts.known(b,R.own.fame);return {ok:true,pay:empty(b,r,p,r.bins[r.ids.indexOf(p)],now,note)}
}
// The load is in the pit: one finds half of what is worth something; a friend gets their share, whole euros, from what the round brought.
// friends: how many of the crew are not the owner; worth: what turned up in the bins, whole euros.
export function brings(b,i,now,note=none,friends=0,worth=0){
  const r=mineAt(b,i);if(!r)return {error:'Seda ringi enam ei ole'}
  const bins=r.load,l=lorryAt(b,r.m),bad=l&&(mix(b.seed+r.i,43)%1e4)/1e4<riskOf(b,l,bins);dump(b,r,r.sort?R.sort.own:0,note)
  if(worth>0){const c=Math.min(worth,40)*100;b.till+=c;note('gift',c,1)}
  const each=friends?Math.floor((r.paid||0)*R.friend/friends/100):0,share=each&&b.till>=each*friends*100?each:0;if(share)charge(b,'friend',share*friends*100,note)
  if(bad){l.down=now+R.down;b.broke={m:l.i,at:now};charge(b,'repair',Math.round(R.repair*(has(b,'tookoda')?rates.tookoda.repair:1)),note)}
  over(b,r,note);return {ok:true,paid:r.paid||0,bins,share,broke:!!bad}
}

// ---- What the owner does.
const no=error=>({error}),short=(b,c)=>no('Kassas ei jätku raha · vaja '+say(c)+', kassas '+say(b.till)),shut='Praegu on kinni · ava uuesti'
// The first lorry came with the firm: it is worth its scrap.
export const partOf=l=>l.gift?R.scrap:Math.floor(R.lorries[l.type].price*rates.back)
export const acts={
  // A contract. The bins are full when one signs, so there is work at once.
  sign(b,{p,price},now){
    if(b.rest)return no(shut)
    if(!isPlace(p)||!own(R.price3,price))return no('?')
    const {n}=at(now);if(dealAt(b,p))return no('See leping on sul juba')
    if(b.deals.length>=R.deals)return no('Rohkem kui '+R.deals+' lepingut ei jõua keegi')
    if(!offers(b,n).includes(p))return no('See klient praegu vedajat ei otsi')
    if(!agrees(b,p,price,n))return no('Kolm Kotti küsib vähem: '+say(rivalOf(p,n)))
    b.deals.push({p,price,due:n,late:0,done:0,m:0,quiet:n+3});return {ok:true}
  },
  drop(b,{p},now,luck,note=none){
    const d=dealAt(b,p);if(!d)return no('Seda lepingut ei ole')
    if(roundWith(b,p))return no('Auto on praegu teel sinna')
    if(b.till<R.drop)return short(b,R.drop)
    b.till-=R.drop;note('fine',-R.drop,1);b.deals.splice(b.deals.indexOf(d),1);b.after[p]=at(now).n+R.again;return {ok:true}
  },
  // Kolm Kotti has bid under it. match: a step cheaper; talk: on the spot (the server looks where one stands), the price stays.
  match(b,{p},now){const d=dealAt(b,p);if(!d?.bid)return no('Kolm Kotti läks juba ära');d.price='odav';delete d.bid;d.quiet=at(now).n+R.bid.again;return {ok:true}},
  talk(b,{p},now,luck,note=none){const d=dealAt(b,p);if(!d?.bid)return no('Kolm Kotti läks juba ära');charge(b,'damage',R.bid.talk,note);Parts.known(b,R.bid.fame);delete d.bid;d.quiet=at(now).n+R.bid.again;return {ok:true,p}},
  // A glad customer pays a step more.
  raise(b,{p},now){
    const d=dealAt(b,p),to=d&&priceKeys[priceKeys.indexOf(d.price)+1];if(!to||d.bid)return no('?')
    if(d.done<R.raise||d.late>=1)return no('Enne vii kastid '+R.raise+' korda õigel päeval ära')
    if(!agrees(b,p,to,at(now).n))return no('Kolm Kotti küsib vähem: '+say(rivalOf(p,at(now).n)))
    d.price=to;d.done=0;return {ok:true}
  },
  lorry(b,{p,m}){const d=dealAt(b,p);if(!d||m!==0&&!lorryAt(b,m))return no('?');d.m=m;return {ok:true}},
  load(b,{to}){if(!own(R.load,to))return no('?');b.load=to;return {ok:true}},
  sort(b,{on}){b.sort=on===true;return {ok:true}},
  open(b,{on}){b.open=on===true;return {ok:true}},
  help(b,{p},now,luck,note=none){
    const d=dealAt(b,p);if(!d||d.due>at(now).n)return no('Seal on kastid tühjad')
    if(roundWith(b,p))return no('Auto on juba teel sinna')
    const c=helpOf(b,p);if(b.till<c)return short(b,c)
    b.till-=c;note('help',-c,1);const r={load:0};empty(b,r,p,binsOf(d,at(now).n),now,note);return {ok:true}
  },
  buy(b,{type,price},now,luck,note=none){
    if(b.rest)return no(shut)
    if(!own(R.lorries,type))return no('?')
    if(type==='elekter'&&!b.volt)return no('Elektriautot ei ole kusagil laadida') // B2111: the story's boiler
    if(b.lorries.length>=R.most)return no('Õues on ruumi '+R.most+' autole')
    const c=R.lorries[type].price;if(price!==c)return no('Hind on muutunud · nüüd '+say(c));if(b.till<c)return short(b,c)
    b.till-=c;note('more',-c,1);const l={i:b.next++,type,down:0};b.lorries.push(l);return {ok:true,m:l.i}
  },
  part(b,{m},now,luck,note=none){
    const l=lorryAt(b,m);if(!l)return no('?')
    if(roundOf(b,m))return no('Auto on praegu ringil')
    if(b.lorries.length<2)return no('Viimast autot ära müü')
    const c=partOf(l);b.till+=c;note('more',c,1);b.lorries=b.lorries.filter(o=>o!==l);for(const d of b.deals)if(d.m===m)d.m=0;return {ok:true}
  },
  // The whole heap at the price of the day; price: what the page showed.
  trade(b,{k,price},now,luck,note=none){
    if(!own(R.sells,k))return no('?')
    const c=sellOf(k,at(now).n),n=Math.floor(b.store[k]);if(!n)return no('Hunnik on tühi')
    if(price!==c)return no('Hind on muutunud · nüüd '+say(c))
    b.store[k]-=n;b.till+=n*c;note('stuff',n*c,n);return {ok:true,got:n*c}
  },
  wake(b,o,now){
    if(b.till<0)return no('Kassa on võlgu '+say(-b.till)+' · pane enne raha juurde')
    b.rest=false;b.clock=now;b.day=at(now).day;for(const d of b.deals){d.late=0;d.due=at(now).n}for(const q of b.people)q.told=0;return {ok:true}
  },
  ...Staff.acts,...Parts.acts,
  fire(b,o,now,luck,note=none){const r=Staff.acts.fire(b,o);if(r.ok){const q=roundBy(b,o.n);if(q)letGo(b,q,note)}return r},
  meet:(b,o,now,luck,note=none)=>Parts.acts.meet(b,o,now,luck,note,{does(b,what){
    if(what==='paid')charge(b,'damage',R.paid,note)
    if(what==='coffee')charge(b,'damage',R.coffee,note)
    if(what==='paper')b.store.paber=Math.max(0,b.store.paber-20)
  }})
}
export const turnUp=(b,now,luck)=>Parts.surprise(b,now,luck,['raise','kunstnik','sormus',...b.store.paber>=20?['kool']:[],...b.deals.length>2?['kolk']:[]])
export const inTrouble=(b,now)=>{const c=Parts.waiting(b,now);return c&&surprises[c.id]?.trouble?c:null}

// ---- What closing brings, whole euros.
export const closing=b=>Math.max(0,Math.floor((R.price*100*rates.back+Parts.kitWorth(b)+b.lorries.reduce((s,l)=>s+partOf(l),0)+b.till)/100))
export const worth=b=>Math.max(0,closing(b)-Math.max(0,Math.floor(b.till/100)))
export const mayClose=b=>b.rounds.some(r=>r.who<0)?'Too auto enne ringilt tagasi':''
// Nobody is told which round will break down.
export const blind=b=>({...b,rounds:b.rounds.map(({broke,...r})=>r)})
// Where a round is at a time: {at: a customer, 'tip'} standing, or {from, to, f} between two; null when it is over.
export function whereRound(r,t){
  if(!r.ts)return null
  const k=r.ts.findIndex(e=>t<e);if(k<0)return null
  const all=['yard',...r.ids,'tip','yard'],i=k>>1,s=k?r.ts[k-1]:r.at
  return k%2?{at:all[i+1],i}:{from:all[i],to:all[i+1],f:Math.max(0,(t-s)/(r.ts[k]-s||1)),i}
}
export function whereIs(b,q,now){
  if(b.rest)return null
  const r=roundBy(b,q.n);if(r){const w=whereRound(r,now);return w?.at&&w.at!=='tip'?{at:'place',p:w.at}:{at:'road',i:r.i}}
  return Staff.onDuty(b,q,now,b.day)?{at:'yard'}:null
}
export const seen=(b,now=b.clock)=>({kind:'jaatmed',...b.lopp&&{lopp:b.lopp}, // B2111: how the story ended stands in the yard for everybody
  kit:b.kit,seed:b.seed,rest:b.rest,open:b.open&&!b.rest,store:stuffKeys.map(k=>Math.round(b.store[k]/heapOf(b)*4)),bids:b.deals.filter(d=>d.bid).map(d=>d.p),
  people:b.people.map(q=>({n:q.n,off:q.off,mood:rates.mood,where:whereIs(b,q,now)})),lorries:b.lorries.map(l=>({i:l.i,type:l.type,out:!!roundOf(b,l.i),down:l.down>now}))})
export const meetReach=34
export function meetAt(b,q,now){const w=whereIs(b,q,now);return !w?null:w.at==='place'?byId[w.p].lorry:w.at==='yard'?yard:null}
export function chancePlace(b){const c=b.chance;return !c?null:surprises[c.id]?.at==='place'?byId[c.p]:yard}
export const snap=b=>({rest:b.rest,chance:b.chance?.id||'',due:dueOn(b,dayNumber(b.day)),late:b.deals.filter(d=>d.late>=1).length,lost:b.lost?.at||0,bids:b.deals.filter(d=>d.bid).map(d=>d.p),broke:b.broke?.at||0})
export const newsOf=(was,b,now)=>b.rest&&!was.rest?'rest':(b.lost?.at||0)!==was.lost?'lost':(b.broke?.at||0)!==was.broke?'broke':b.chance&&b.chance.id!==was.chance&&surprises[b.chance.id]?.trouble&&now<b.chance.until?'trouble':b.deals.some(d=>d.bid&&!was.bids.includes(d.p))?'bid':b.deals.filter(d=>d.late>=1).length>was.late?'late':dueOn(b,dayNumber(b.day)).some(p=>!was.due.includes(p))?'due':''

// ---- Words.
export const dayWord=(due,n)=>due<n?'pidi olema '+(due===n-1?'eile':(n-due)+' päeva tagasi'):due===n?'täna':due===n+1?'homme':(due-n)+' päeva pärast'
export function todo(b,now){
  const n=at(now).n,c=inTrouble(b,now),due=dueOn(b,n),bid=b.deals.find(d=>d.bid),free=b.lorries.filter(l=>!(l.down>now)&&!roundOf(b,l.i))
  if(b.till<0&&b.rest)return {k:'debt',text:'Raha sai otsa ja firma on kinni. Pane kassasse '+say(-b.till)+' ja ava uuesti.'}
  if(b.rest)return {k:'rest',text:'Sind ei olnud kaua. Autod seisavad ja kliendid ootavad.'}
  if(c)return {k:'trouble',text:surprises[c.id].title+'. Mine kohale või lahenda telefonis.'}
  if(!b.deals.length)return {k:'deals',text:'Kliente ei ole. Vali esimene leping: kastid on seal juba täis.'}
  if(bid)return {k:'bid',p:bid.p,text:'Kolm Kotti pakkus kliendile '+customers[bid.p].name+' vähem. Vasta talle.'}
  const late=due.filter(p=>dealAt(b,p).due<n)
  if(due.length&&!free.length&&!b.rounds.length)return {k:'broke',text:'Auto on remondis ja kastid ootavad. Kolm Kotti aitaks raha eest.'}
  if(due.length)return {k:late.length?'late':'due',text:(late.length?customers[late[0]].name+' ootab eilsest. ':'')+(due.length===1?'Täna on täis ühe kliendi kastid.':'Täna on täis '+due.length+' kliendi kastid.')+(b.people.length?'':' Mine ringile.')}
  if(b.rounds.length)return {k:'work',text:b.rounds.length===1?'Üks auto on ringil.':b.rounds.length+' autot on ringil.'}
  const next=Math.min(...b.deals.map(d=>d.due));return {k:'calm',text:'Kõik kastid on tühjad. Järgmine ring on '+dayWord(next,n)+'.'}
}
export const kinds={sales:'Tühjad kastid',stuff:'Papp, metall ja taara',gift:'Ootamatused',erivedu:'Eriveod',jaam:'Linn ja sorteerimisjaam',gate:'Jaama värav',fuel:'Kütus',repair:'Remont',wage:'Palk',bonus:'Preemiad',friend:'Sõbra osa',hire:'Tööriided',rent:'Õue rent',fine:'Trahvid',damage:'Kahjud ja kohvid',help:'Kolm Koti abi',more:'Autode ost',kit:'Varustus',put:'Panid juurde',take:'Võtsid välja'}
export const signKind=signs
export const dayProfit=lines=>lines.filter(l=>!signs(l.kind)).reduce((s,l)=>s+l.cents,0)
// How far one is from founding the firm; skill: {rounds} driven to the end for Kolm Kotti (server/waste.mjs).
export const mayFound=q=>!!q&&q.rounds>=R.skill.rounds
export const skillWord=q=>'Kolm Koti ringe sõidetud '+Math.min(q?.rounds||0,R.skill.rounds)+'/'+R.skill.rounds
export const atPlace=q=>!!q&&q.room==='city'&&Math.hypot(q.x-yard.x,q.z-yard.z)<=yard.reach
// Beside a customer's bins: to talk to them there.
export const atCustomer=(q,p)=>!!q&&q.room==='city'&&isPlace(p)&&Math.hypot(q.x-byId[p].x,q.z-byId[p].z)<=14
export {gate,inYard}
