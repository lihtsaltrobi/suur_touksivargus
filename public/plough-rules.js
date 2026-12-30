// B2106: the clearing firm in Mustamäe, one more kind of a player's own business (docs/business.md): from the shovel (lumi-rules.js) to
// machines and people. Pure rules for the server (server/business.mjs, server/plough.mjs), the page (plough.js), the simulation
// (dev/plough-year.mjs) and the tests. Every rate is in business-rates.js (sahk), the places and the blade in plough-ground-rules.js.
// The firm lives by its contracts: what falls from the sky is the same for everybody and told three days ahead, each customer wants it gone
// by an hour, and somebody with a machine has to be there. A machine costs its rent on dry days too; half of it comes off its price.
// Nothing but the kind of a slip is drawn by lot, so that what the app says is so. Same shape as bar-rules.js: settle(), acts, note(kind, cents, count).
import {rates,H,DAY} from './business-rates.js'
import * as Staff from './business-staff.js'
import * as Parts from './business-parts.js'
import {say} from './business-rules.js'
import {customers,sorts,stuff,machines,paces,surprises} from './plough-lines.js'
import {places,byId,isPlace,world as worldOf} from './plough-ground-rules.js'
import {dayOf,mix,dayNumber,charge,signKind as signs,list} from './firm-rules.js'
const {has}=Parts
export {rates,H,DAY,customers,sorts,stuff,machines,paces,places,byId,isPlace,dayNumber,list}
export const id='sahk',R=rates.sahk
export const machineKeys=Object.keys(R.machines),paceKeys=Object.keys(R.pace),termKeys=['kord','paev'],MINE=-1
const own=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k),none=()=>{},at=t=>{const d=dayOf(t);return {day:d,n:dayNumber(d),h:Staff.hourOf(t)}}

// ---- The sky. season: 'winter', 'spring', 'summer' or 'autumn', as the game has it (season.js).
export const stuffOf=season=>season==='winter'?'lumi':season==='autumn'?'leht':'liiv'
// What comes on a day and at which hour, the same for everybody; never two storms in a row.
export function fallOf(n,k){
  const of=n=>{const r=mix(n,k==='lumi'?77:k==='leht'?79:81)%100,i=R.fall[k].findIndex(v=>r<v);return i<0?3:i}
  const a=of(n);return {amount:a===3&&of(n-1)===3?1:a,hour:4+mix(n,53)%13}
}
export const payOf=(b,p,k,a)=>Math.round(R.sorts[byId[p].kind].pay*R.amount[a]*R.pays[k]*(R.name[0]+R.name[1]*b.fame/100)*(has(b,'soolak')?rates.soolak.pay:1)/50)*50
export const dayPay=(b,p,k)=>Math.round(R.sorts[byId[p].kind].pay*R.pays[k]*R.day*(R.name[0]+R.name[1]*b.fame/100)*(has(b,'soolak')?rates.soolak.pay:1)/50)*50
export const helpOf=(b,p,k,a)=>Math.round(R.sorts[byId[p].kind].pay*R.amount[a]*R.pays[k]*R.help/100)*100
// Six of the places look for somebody on a day; one that was given up or lost does not for a while.
export const offers=(b,n)=>places.map((s,i)=>[mix(n,i*23+5),s.id]).sort((x,y)=>x[0]-y[0]).slice(0,6).map(q=>q[1]).filter(p=>!b.deals.some(d=>d.p===p)&&!(b.after[p]>n))
export const priceOf=m=>R.machines[m.type].price-Math.min(m.paid,R.machines[m.type].price*R.creditMost)

// ---- The firm. machines: [{i, type, own, paid (cents off its price), down (until)}]; deals: [{p, terms, until (day), who ('' anybody, MINE the owner, n), late, done}];
// jobs: [{p, k, a, at, due, all, left (ms of work), who (0, n of the staff, MINE), m, late}]; mine: the machine the owner is out with.
export const fresh=(now,seen=now)=>({kind:'sahk',till:R.cash,clock:now,seen,rest:false,owed:0,day:dayOf(now),season:'winter',fell:0,seed:Math.floor(seen/1000)%1e6+13,people:[],gone:[],left:null,fame:rates.fame,kit:[],chance:null,lastChance:'',gap:now+DAY,
  machines:[],next:1,deals:[],jobs:[],after:{},pace:'hoolas',mine:null,slips:0,total:0,lost:null,today:{done:0,late:0,paid:0},was:null})
export const jobAt=(b,p)=>b.jobs.find(j=>j.p===p)
export const dealAt=(b,p)=>b.deals.find(d=>d.p===p)
export const busy=(b,m)=>b.mine?.m===m.i||b.jobs.some(j=>j.who>0&&j.m===m.i)
export const doneOf=j=>1-j.left/j.all
function newDay(b,day,note){
  const n=dayNumber(day)
  if(b.today.done||b.today.late)b.was={day:b.day,...b.today}
  for(const d of b.deals){
    if(d.terms==='paev'&&d.from<n){const c=dayPay(b,d.p,stuffOf(b.season));b.till+=c;b.today.paid+=c;note('fixed',c,1)}
    if(n>=d.until){d.until=n+R.term;d.late=0;if(d.next){d.terms=d.next;delete d.next}}
  }
  b.today={done:0,late:0,paid:0};b.day=day
  for(let i=b.machines.length-1;i>=0;i--){const m=b.machines[i];if(!m.own)rentFor(b,m,note)||giveBack(b,m)}
  for(const p of Object.keys(b.after))if(b.after[p]<=n)delete b.after[p]
}
// The rent of a day, half of it off the price. A till that cannot pay loses the machine.
function rentFor(b,m,note){const q=R.machines[m.type];if(b.till-q.rent<-rates.floor)return false;charge(b,'machine',q.rent,note);m.paid+=Math.round(q.rent*R.credit);return true}
function giveBack(b,m){b.machines=b.machines.filter(q=>q!==m);if(b.mine?.m===m.i)b.mine=null;for(const j of b.jobs)if(j.m===m.i&&j.who>0){j.who=0;j.m=0}}
function newJob(b,d,k,a,t){
  const q=R.sorts[byId[d.p].kind],all=Math.round(q.work*R.works[a]),j=jobAt(b,d.p)
  if(!j)return void b.jobs.push({p:d.p,k,a,at:t,due:t+q.due,all,left:all,who:0,m:0,late:0})
  // More of it on what is there: the hour stays, the work grows.
  if(j.who===MINE)return
  const to=Math.min(3,Math.max(j.a,a)+(j.a===a?1:0)),more=Math.round(q.work*R.works[to]);j.left=Math.min(more,j.left+more-j.all+Math.round((j.all-j.left)*.6));j.all=more;j.a=to;j.k=k
}
const STEP=10*60e3
export const snowing=(k,t)=>{const {n,h}=at(t),f=fallOf(n,k);return f.amount&&h>=f.hour&&h<f.hour+2*f.amount?f.amount:0}
export function settle(b,now,rainAt=none,note=none,season=null){
  if(season)b.season=season(now)
  while(b.clock<now){
    if(b.rest){b.clock=now;break}
    const t=b.clock,till=b.seen+rates.rest,next=Math.min(now,(Math.floor(t/STEP)+1)*STEP,Math.max(t+1,till)),dt=next-t,{day,n,h}=at(t),k=stuffOf(b.season)
    if(b.day!==day)newDay(b,day,note)
    b.owed+=R.rent*dt/DAY
    if(b.owed>=100){const c=Math.floor(b.owed);b.owed-=c;charge(b,'rent',c,note)}
    if(b.people.length)Staff.feel(b,dt,t)
    Parts.forget(b,dt,R.fameDays)
    const f=fallOf(n,k)
    if(b.fell<n&&h>=f.hour){b.fell=n;if(f.amount)for(const d of b.deals)newJob(b,d,k,f.amount,t)}
    if(b.mine&&t>=b.mine.at+R.own.away)letGo(b)
    hours(b,t,note)
    crew(b,t,dt,snowing(k,t)>1?1:0,note)
    b.clock=next
    if(next>=till)close(b)
  }
  if(now>=b.clock&&!b.rest){const d=dayOf(now);if(b.day!==d)newDay(b,d,note)}
  return b
}
// Long without the owner: what is rented goes back, the customers wait.
function close(b){b.rest=true;b.owed=0;b.jobs=[];b.mine=null;b.chance=null;b.machines=b.machines.filter(m=>m.own);for(const q of b.people)delete q.eat}
function letGo(b){for(const j of b.jobs)if(j.who===MINE)j.who=0;b.mine=null}
function hours(b,t,note){
  for(const j of [...b.jobs]){
    const d=dealAt(b,j.p);if(!d){b.jobs.splice(b.jobs.indexOf(j),1);continue}
    if(t>=j.due&&!j.late){
      j.late=1;d.late++;b.today.late++;charge(b,'fine',R.sorts[byId[j.p].kind].fine,note);Parts.known(b,R.lateFame)
      if(d.late>=R.lates){b.deals.splice(b.deals.indexOf(d),1);b.jobs.splice(b.jobs.indexOf(j),1);b.after[j.p]=dayNumber(b.day)+R.again;b.lost={p:j.p,at:t};Parts.known(b,R.lostFame)}
    }else if(j.late&&t>=j.due+DAY)b.jobs.splice(b.jobs.indexOf(j),1) // somebody else has done it
  }
}
// A machine for a job: in deep snow the one that is not slowed by it.
const machineFor=(b,j,t)=>b.machines.filter(m=>!(m.down>t)&&!busy(b,m)).sort((x,y)=>R.machines[y.type].speed[j.a]-R.machines[x.type].speed[j.a])[0]
function crew(b,t,dt,wet,note){
  if(b.chance&&t>=b.chance.until){const c=b.chance;b.chance=null;if(c.id==='kebab')delete b.people.find(q=>q.n===c.n)?.eat;else if(surprises[c.id]?.trouble){charge(b,'damage',R.damage,note);Parts.known(b,R.sore)}}
  for(const q of b.people){
    if(q.eat){if(t<q.eat)continue;delete q.eat}
    if(!Staff.onDuty(b,q,t,b.day))continue
    let j=b.jobs.find(j=>j.who===q.n)
    if(!j){
      const may=b.jobs.filter(j=>!j.who&&['',q.n].includes(dealAt(b,j.p).who)).sort((x,y)=>(dealAt(b,y.p).who===q.n)-(dealAt(b,x.p).who===q.n)||x.late-y.late||x.due-y.due)
      for(const o of may){const m=machineFor(b,o,t);if(m){j=o;j.who=q.n;j.m=m.i;break}}
      if(!j)continue
      Staff.begin(b,q,b.day,(kind,c)=>charge(b,kind,c,note));slip(b,q,j,t,'kebab',note);if(q.eat)continue
    }
    const m=b.machines.find(m=>m.i===j.m);if(!m){j.who=0;continue}
    const p=Staff.who(b,q);j.left-=Staff.pull(b,q,dt,wet)*R.machines[m.type].speed[j.a]*R.pace[b.pace].speed*(has(b,'lai')?rates.lai.speed:1)*(p.bad==='forgets'?R.forgets:1)
    if(j.left<=0){
      finish(b,j,t,note,1);Staff.begin(b,q,b.day,(kind,c)=>charge(b,kind,c,note));Staff.didOne(b,q,note,(kind,c)=>charge(b,kind,c,note));slip(b,q,j,t,'',note)
    }
  }
}
// One of the staff does something silly: the owner hears of it and sees to it, or it costs. Drawn from the firm's own seed, so that looking changes nothing.
function slip(b,q,j,t,only,note){
  const i=b.slips++,p=Staff.who(b,q),r=(mix(b.seed+i,61)%10000)/1e4,m=R.slip*R.pace[b.pace].slip*(p.good==='neat'?R.neat:1)*(p.bad==='clumsy'?R.clumsy:1)*(has(b,'vilkur')?rates.vilkur.slip:1)
  if(r>=(only?m*.35:m))return
  const kind=only||(mix(b.seed+i,17)%2?'mattis':'peenar')
  if(kind==='kebab'){if(b.chance)return;q.eat=t+R.eats;b.chance={id:kind,until:q.eat,at:t,n:q.n,p:j.p};b.lastChance=kind;return}
  if(b.chance&&surprises[b.chance.id]?.trouble)return void charge(b,'damage',R.damage,note)
  b.chance={id:kind,until:t+R.stands,at:t,n:q.n,p:j.p};b.lastChance=kind
}
// A place is clear. share: how much of the pay it is worth.
function finish(b,j,t,note,share){
  const d=dealAt(b,j.p),m=b.machines.find(m=>m.i===j.m);let c=0
  b.jobs.splice(b.jobs.indexOf(j),1);b.total++;b.today.done++
  if(d){d.done++;if(d.terms==='kord'){c=Math.round(payOf(b,j.p,j.k,j.a)*(j.late?R.half:1)*share/10)*10;b.till+=c;b.today.paid+=c;note('sales',c,1)}}
  if(!j.late)Parts.known(b,.9)
  charge(b,'fuel',R.fuel*j.a,note)
  if(m?.own){
    charge(b,'upkeep',R.upkeep,note)
    const care=b.people.some(q=>Staff.who(b,q).good==='hands')?.4:1
    if((mix(b.seed+b.total,29)%1000)/1000<R.breaks*care){m.down=t+R.down;charge(b,'repair',R.repair,note)}
  }
  return c
}

// ---- What the server does for the owner who drives themselves (server/plough.mjs): never a message of the page.
// They begin on a place: whoever of the staff was there goes on to the next one.
export function begins(b,p,now){
  const j=jobAt(b,p);if(!j||!b.mine||b.rest)return null
  if(j.who!==MINE){j.who=MINE;j.m=b.mine.m}
  b.mine.at=now;return j
}
export const leaves=(b,p)=>{const j=jobAt(b,p);if(j?.who===MINE)j.who=0}
// The place is handed over. q: result() of plough-ground-rules.js.
export function handOver(b,p,{share,blocked,hits},now,note=none){
  const j=jobAt(b,p);if(!j||j.who!==MINE||!b.mine)return {error:'Seda tööd enam ei ole'}
  if(!(share>=R.done))return {error:'Siin on veel tööd: puhas on '+Math.floor(share*100)+'%'}
  const q=R.own,full=blocked?.length??blocked,c=finish(b,j,now,note,Math.max(.4,1-q.blocked*full));Parts.known(b,q.fame+q.hitFame*hits+q.blockedFame*full)
  const harm=hits?charge(b,'damage',q.hit*hits,note):0
  b.mine.at=now;return {ok:true,pay:c,harm,late:j.late,fixed:dealAt(b,p)?.terms==='paev'}
}

// ---- What the owner does.
const no=error=>({error}),short=(b,c)=>no('Kassas ei jätku raha · vaja '+say(c)+', kassas '+say(b.till)),shut='Praegu on kinni · ava uuesti'
export const acts={
  // A contract: a sum for each time or for each day. The place is dirty when one signs, so there is work at once.
  sign(b,{p,terms},now){
    if(b.rest)return no(shut)
    if(!isPlace(p)||!termKeys.includes(terms))return no('?')
    const {n}=at(now);if(dealAt(b,p))return no('See leping on sul juba')
    if(b.deals.length>=R.deals)return no('Rohkem kui '+R.deals+' lepingut ei jõua keegi')
    if(!offers(b,n).includes(p))return no('See klient praegu lükkajat ei otsi')
    const d={p,terms,from:n,until:n+R.term,who:'',late:0,done:0};b.deals.push(d);newJob(b,d,stuffOf(b.season),1,now);return {ok:true}
  },
  drop(b,{p},now,luck,note=none){
    const d=dealAt(b,p);if(!d)return no('Seda lepingut ei ole')
    if(b.till<R.drop)return short(b,R.drop)
    b.till-=R.drop;note('fine',-R.drop,1);b.deals.splice(b.deals.indexOf(d),1);b.jobs=b.jobs.filter(j=>j.p!==p);b.after[p]=at(now).n+R.again;return {ok:true}
  },
  // From the next term on the other way of paying.
  terms(b,{p,terms}){const d=dealAt(b,p);if(!d||!termKeys.includes(terms))return no('?');if(d.terms===terms)delete d.next;else d.next=terms;return {ok:true}},
  who(b,{p,n}){
    const d=dealAt(b,p);if(!d||n!==''&&n!==MINE&&!b.people.some(q=>q.n===n))return no('?')
    d.who=n;const j=jobAt(b,p);if(j&&j.who>0&&n!==''&&j.who!==n){j.who=0;j.m=0}return {ok:true}
  },
  pace(b,{to}){if(!own(R.pace,to))return no('?');b.pace=to;return {ok:true}},
  help(b,{p},now,luck,note=none){
    const j=jobAt(b,p);if(!j)return no('Seal on juba puhas')
    if(j.who===MINE)return no('Sa lükkad seda praegu ise')
    const c=helpOf(b,p,j.k,j.a);if(b.till<c)return short(b,c)
    b.till-=c;note('help',-c,1);j.m=0;finish(b,j,now,note,1);return {ok:true}
  },
  rent(b,{type},now,luck,note=none){
    if(b.rest)return no(shut)
    if(!own(R.machines,type))return no('?')
    if(b.machines.length>=R.most)return no('Õues on ruumi '+R.most+' masinale')
    const c=R.machines[type].rent;if(b.till<c)return short(b,c)
    const m={i:b.next++,type,own:0,paid:0,down:0};b.machines.push(m);rentFor(b,m,note);return {ok:true,m:m.i}
  },
  give(b,{m}){
    const q=b.machines.find(q=>q.i===m);if(!q||q.own)return no('?')
    if(b.mine?.m===m)return no('Too masin enne õue tagasi')
    giveBack(b,q);return {ok:true}
  },
  // The machine is the firm's own; price: what the page showed.
  own(b,{m,price},now,luck,note=none){
    const q=b.machines.find(q=>q.i===m);if(!q||q.own)return no('?')
    const c=priceOf(q);if(price!==c)return no('Hind on muutunud · nüüd '+say(c));if(b.till<c)return short(b,c)
    b.till-=c;note('more',-c,1);q.own=1;q.paid=0;return {ok:true,m}
  },
  part(b,{m},now,luck,note=none){
    const q=b.machines.find(q=>q.i===m);if(!q?.own)return no('?')
    if(busy(b,q))return no('Masin on praegu tööl')
    const c=Math.floor(R.machines[q.type].price*rates.back);b.till+=c;note('more',c,1);giveBack(b,q);return {ok:true}
  },
  // The owner takes one out of the yard (server/plough.mjs puts it there to be driven) and brings it back.
  drive(b,{m},now){
    if(b.rest)return no(shut)
    const q=b.machines.find(q=>q.i===m);if(!q)return no('Seda masinat ei ole')
    if(q.down>now)return no('Masin on remondis')
    if(b.jobs.some(j=>j.who>0&&j.m===m))return no('Töötaja on sellega väljas')
    if(b.mine&&b.mine.m!==m)letGo(b)
    b.mine={m,at:now};return {ok:true,m,type:q.type}
  },
  park(b){letGo(b);return {ok:true}},
  wake(b,o,now){
    if(b.till<0)return no('Kassa on võlgu '+say(-b.till)+' · pane enne raha juurde')
    b.rest=false;b.clock=now;b.fell=at(now).n;for(const d of b.deals){d.late=0;d.from=at(now).n;d.until=d.from+R.term}for(const q of b.people)q.told=0;return {ok:true}
  },
  ...Staff.acts,...Parts.acts,
  fire(b,o){const r=Staff.acts.fire(b,o);if(r.ok){for(const j of b.jobs)if(j.who===o.n){j.who=0;j.m=0}for(const d of b.deals)if(d.who===o.n)d.who=''}return r},
  meet:(b,o,now,luck,note=none)=>{
    const c=b.chance,q=c&&b.people.find(q=>q.n===c.n)
    const r=Parts.acts.meet(b,o,now,luck,note,{does(b,what){
      if(what==='paid')charge(b,'damage',R.paid,note)
      if(what==='coffee')charge(b,'damage',R.coffee,note)
      if(what==='slow'&&q)q.eat=Math.min(q.eat||now,now+45*60e3)
    }})
    if(r.ok&&q?.eat&&o.way!=='far')delete q.eat
    return r
  }
}
export const turnUp=(b,now,luck)=>Parts.surprise(b,now,luck,['raise','pirukas','filmija','luuletus'])
export const inTrouble=(b,now)=>{const c=Parts.waiting(b,now);return c&&surprises[c.id]?.trouble?c:null}

// ---- What closing brings, whole euros.
export const closing=b=>Math.max(0,Math.floor((R.price*100*rates.back+Parts.kitWorth(b)+b.machines.reduce((s,m)=>s+(m.own?R.machines[m.type].price*rates.back:0),0)+b.till)/100))
export const worth=b=>Math.max(0,closing(b)-Math.max(0,Math.floor(b.till/100)))
export const mayClose=b=>b.mine?'Too masin enne õue tagasi':''
export const blind=b=>b
// Where somebody of the staff is now: {at:'place', p} at work, 'kebab', 'yard', or null at home.
export function whereIs(b,q,now){
  if(b.rest)return null
  if(q.eat&&now<q.eat)return {at:'kebab'}
  if(!Staff.onDuty(b,q,now,b.day))return null
  const j=b.jobs.find(j=>j.who===q.n);return j?{at:'place',p:j.p}:{at:'yard'}
}
export const seen=(b,now=b.clock)=>({kind:'sahk',kit:b.kit,seed:b.seed,rest:b.rest,season:b.season,people:b.people.map(q=>({n:q.n,off:q.off,mood:rates.mood,where:whereIs(b,q,now)})),
  machines:b.machines.map(m=>({i:m.i,type:m.type,out:busy(b,m)}))})
// Where one meets somebody: at work beside the place, at the yard, at the kebab stand; where a surprise waits.
export const kebab={x:0,z:0},meetReach=34
{const [x,z]=worldOf(byId.ehitus,byId.ehitus.len+6,-3);kebab.x=x;kebab.z=z}
export function meetAt(b,q,now){const w=whereIs(b,q,now);return !w?null:w.at==='place'?byId[w.p]:w.at==='kebab'?kebab:yard}
export function chancePlace(b){const c=b.chance;return !c?null:c.id==='kebab'?kebab:surprises[c.id]?.at==='place'?byId[c.p]:yard}
export const snap=b=>({rest:b.rest,chance:b.chance?.id||'',jobs:b.jobs.map(j=>j.p),late:b.jobs.filter(j=>j.late).length,lost:b.lost?.at||0,machines:b.machines.length})
export const newsOf=(was,b,now)=>b.rest&&!was.rest?'rest':(b.lost?.at||0)!==was.lost?'lost':b.chance&&b.chance.id!==was.chance&&surprises[b.chance.id]?.trouble&&now<b.chance.until?'trouble':b.jobs.filter(j=>j.late).length>was.late?'late':b.machines.length<was.machines?'gone':b.jobs.some(j=>!was.jobs.includes(j.p))?'fall':''

// ---- Words.
export const hoursTo=(t,now)=>{const m=Math.max(0,Math.round((t-now)/60e3));return m<60?m+' min':Math.floor(m/60)+' h'+(m%60>=10&&m<360?' '+m%60+' min':'')}
export function todo(b,now){
  const k=stuffOf(b.season),w=stuff[k],c=inTrouble(b,now)
  if(b.till<0&&b.rest)return {k:'debt',text:'Raha sai otsa ja firma on kinni. Pane kassasse '+say(-b.till)+' ja ava uuesti.'}
  if(b.rest)return {k:'rest',text:'Sind ei olnud kaua. Andsin renditud masinad tagasi ja kliendid ootavad.'}
  if(c)return {k:'trouble',text:surprises[c.id].title+'. Mine kohale või lahenda telefonis.'}
  if(!b.deals.length)return {k:'deals',text:'Kliente ei ole. Vali esimene leping: seal ootab töö kohe.'}
  const late=b.jobs.find(j=>j.late),open=b.jobs.filter(j=>!j.who).sort((x,y)=>x.due-y.due)
  if(!b.machines.length&&b.jobs.length)return {k:'machine',text:'Töö ootab, aga masinat ei ole. Rendi üks päevaks.'}
  if(late&&!late.who)return {k:'late',text:customers[late.p].name+': aeg sai läbi. Pool tasust on veel saada.'}
  if(open.length){const j=open[0];return {k:'job',p:j.p,text:customers[j.p].name+' ootab: aega on '+hoursTo(j.due,now)+(open.length>1?'. Ootab veel '+(open.length-1)+'.':'.')}}
  if(b.jobs.length)return {k:'work',text:b.jobs.length===1?'Üks töö käib.':b.jobs.length+' tööd käib.'}
  const f=fallOf(at(now).n+1,k);return {k:'calm',text:'Kõik on puhas. Homme: '+w.falls[f.amount].toLowerCase()+'.'}
}
export const kinds={sales:'Lükatud kohad',fixed:'Päevatasud',gift:'Ootamatused',machine:'Masinate rent',fuel:'Kütus',upkeep:'Hooldus',repair:'Remont',wage:'Palk',bonus:'Preemiad',hire:'Tööriided',rent:'Õue rent',fine:'Trahvid',damage:'Kahjud',help:'Naaberfirma abi',more:'Masinate ost',kit:'Varustus',put:'Panid juurde',take:'Võtsid välja'}
export const signKind=signs
export const dayProfit=lines=>lines.filter(l=>!signs(l.kind)).reduce((s,l)=>s+l.cents,0)
// How far one is from founding the firm; skill: {paths, regulars} from the shovel (server/lumi.mjs).
export const mayFound=q=>!!q&&q.paths>=R.skill.paths&&q.regulars>=R.skill.regulars
export const skillWord=q=>'Puhtaid teid '+Math.min(q?.paths||0,R.skill.paths)+'/'+R.skill.paths+' · püsikliente '+Math.min(q?.regulars||0,R.skill.regulars)+'/'+R.skill.regulars

// ---- The yard, open ground between the houses of Mustamäe; where somebody stands who has gone for a kebab.
export const yard={name:'Lükkaja õu',street:'Mustamäe',x:-1979.03,z:3530.38,a:-1.148,len:24,wide:16,reach:20}
export const toYard=(x,z)=>{const dx=x-yard.x,dz=z-yard.z,c=Math.cos(yard.a),n=Math.sin(yard.a);return [dx*c+dz*n,dz*c-dx*n]}
export const inYard=(u,v)=>{const c=Math.cos(yard.a),n=Math.sin(yard.a);return [yard.x+u*c-v*n,yard.z+u*n+v*c]}
export const atPlace=q=>!!q&&q.room==='city'&&Math.hypot(q.x-yard.x,q.z-yard.z)<=yard.reach
export const machineSpot=k=>{const [x,z]=inYard(-6+k*4.4,-3.2);return {x,z}}
