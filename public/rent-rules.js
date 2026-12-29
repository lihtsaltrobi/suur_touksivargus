// B2089: letting a home out, repairing it and selling it on. Pure: the server (server/rent.mjs) decides by it, dev/rent-year.mjs plays years of it.
// Any home of plugins/maakler/rules.js will do: its class, size and place are in its price, its rooms in its plan. A home's state b:
//   seed, rooms [{k, c: condition 0-100, q: 0 as it came, 1 repaired well, 2 cheaply}], c0 (what it was bought in),
//   put (euros of repairs from the owner's purse), spent (all of them), mode '' | 'list' | 'let' | 'sale', since, rent (cents a day), set (when one may change it),
//   asked {n: [what]}, gone [n], talk (what the neighbours say), tenant, last (who left), days (rent days had).
// tenant: n, at, day (the last day begun), until, rent, r (rent as a share of a fair one), mood, owed, promise, again, hush, pet, more, ev {id, room, at, until, told}.
// A day is counted from the hour somebody moved in; what a day brings follows from the seed, so whoever looks later sees the same.
import {rates,H,DAY} from './business-rates.js'
import {plan} from './plugins/maakler/rules.js'
import {countPaid,priceOf} from './plugins/home/price-rules.js'
import {catalog} from './plugins/home/items.js'
import {names,surnames,jobs,says,hello,events,pets,buyers} from './rent-lines.js'

export const R=rates.kodu,axes=['pays','cares','stays','quiet']
export {H,DAY}
export const mix=(a,b)=>{let h=Math.imul((a|0)^0x9e3779b9,0x85ebca6b)^Math.imul((b|0)+0x3c6ef372,0xc2b2ae35);h=Math.imul(h^h>>>15,0x2c1b3c6d);h=Math.imul(h^h>>>12,0x297a2d39);return (h^h>>>15)>>>0}
const textSeed=s=>{let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))|0;return h}
const roll=(...n)=>n.reduce((h,k)=>mix(h,k),17)/4294967296
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))

// ---- The home: its rooms, condition and what it is worth.
export const kinds=['tuba','elutuba','magamistuba','lastetuba','saun','terrass']
const parts=new Map()
// The rooms with the share of the floor each has.
export function roomsOf(l){
  let list=parts.get(l.id);if(list)return list
  const z=plan(l).zones.filter(q=>kinds.includes(q.kind)),sum=z.reduce((s,q)=>s+q.w*q.d,0)
  list=z.length?z.map(q=>({k:q.kind,x:q.x,z:q.z,w:q.w,d:q.d,part:q.w*q.d/sum})):[{k:'tuba',x:0,z:0,w:l.w,d:l.d,part:1}]
  parts.set(l.id,list);return list
}
export const sizeOf=l=>R.base+R.root*Math.sqrt(l.price/100) // the home's size of money (cents)
export function fresh(l,seed=0){
  const h=textSeed(l.id),c0=l.house?100:clamp((l.cond??R.start[l.cls]??R.other)+mix(h,1)%9-4,10,100)
  return {seed,rooms:roomsOf(l).map((q,i)=>({k:q.k,c:l.house?100:clamp(c0+(i?mix(h,i+2)%7-3:0),5,100),q:0})),c0,put:0,spent:0,mode:'',since:0,rent:0,set:0,asked:{},gone:[],talk:0,tenant:null,last:null,days:0}
}
const mean=(l,f)=>roomsOf(l).reduce((s,q,i)=>s+q.part*f(i),0)
export const condition=(l,b)=>mean(l,i=>b.rooms[i].c)
export const condWord=c=>c>=85?'väga heas korras':c>=65?'korras':c>=45?'kulunud':c>=25?'halvas korras':'päris räämas'
const five=[['magama'],['kook'],['laud'],['istu'],['hoid']]
// What the furniture is worth to a tenant, as a share of the rent; layout: what stands in the home.
export function furnishing(l,layout){
  const items=layout?.items||[],kinds=new Set(items.map(o=>catalog[o.t]?.kind)),paid=Object.entries(countPaid({items})).reduce((s,[t,n])=>s+n*priceOf(t),0)
  return R.furn[0]+five.filter(([k])=>kinds.has(k)).length*R.furn[1]+Math.min(1,paid/(R.luxe[0]+l.price*R.luxe[1]))*R.furn[2]
}
// A fair rent (cents a day) with what makes it.
export function fair(l,b,layout){
  const place=sizeOf(l),cond=R.cond[0]+R.cond[1]*condition(l,b)/100,furn=furnishing(l,layout)
  return {rent:Math.round(place*cond*furn/10)*10,place:Math.round(place),cond,furn}
}
// What a repair of a room costs, whole euros. how: 'hea' or 'odav'; self: done by the owner on the spot.
export function fixCost(l,b,i,how,self){
  const room=b.rooms[i],to=how==='odav'?R.odav.to:100;if(!room||room.c>=to-1)return 0
  return Math.max(1,Math.ceil(sizeOf(l)*R.point*(to-room.c)*roomsOf(l)[i].part*(how==='odav'?R.odav.part:1)*(self?R.self:1)/100))
}
// What the home would bring (euros). o: {paid: what it cost its owner (0: from before deeds had a price), at: when it was bought, left: what the paid furniture that stays behind cost}.
export function worth(l,b,{paid,at,left=0},now){
  const from=paid||l.price,days=Math.max(0,now-at)/DAY,grow=l.price*Math.min(R.growMost,days*R.grow)
  const kept=mean(l,i=>{const q=b.rooms[i],over=Math.max(0,q.c-b.c0);return Math.min(q.c,b.c0)+over*(q.q===2?R.odav.value:1)})
  const v=l.price+grow+(kept-b.c0)*sizeOf(l)*R.point*R.gain/100
  return Math.floor(Math.max(Math.min(v,from+b.spent+grow),from*R.least)+left*R.furniture)
}
export const netOf=(value,share)=>Math.floor(value*share*(1-R.fee))
// Who has come to buy: one every R.offer, for as long as the offer stands; the same whether the home is put up for sale once or ten times.
export function offersOf(l,b,now){
  if(b.mode!=='sale')return []
  const k=Math.floor(now/R.offer),n=Math.round(R.stands/R.offer),out=[]
  for(let s=k;s>k-n;s--)if(s*R.offer>b.since)out.push({s,share:R.offers[0]+R.offers[1]*roll(b.seed,s,5),who:buyers[mix(b.seed+3,s)%buyers.length],until:s*R.offer+R.stands})
  return out
}
export const nextOffer=now=>(Math.floor(now/R.offer)+1)*R.offer

// ---- People. n is all there is to say who somebody is; the kinds (0 the worst, 2 the best; quiet 0 or 1) stay on the server.
const cache=new Map()
export function personOf(seed,n){
  const key=seed+':'+n;let q=cache.get(key);if(q)return q
  const h=mix(seed,n),of=(k,m)=>mix(h,k)%m,chance=k=>mix(h,k)/4294967296,model=of(1,2),turn=mix(seed,Math.floor(n/4))
  const kind={};axes.forEach((a,i)=>{const x=chance(20+i),o=R.odds[a];kind[a]=x<o[0]?0:o.length>1&&x<o[0]+o[1]?1:o.length>1?2:1})
  const said=a=>says[a][kind[a]][of(30+axes.indexOf(a),says[a][kind[a]].length)]
  // Of oneself one tells what stands out most.
  const first=axes.map((a,i)=>({a,far:(a==='quiet'?kind[a]?0:.9:Math.abs(kind[a]-1))+chance(40+i)*.5})).sort((x,y)=>y.far-x.far)[0].a
  // The four of one time have names, faces and work of their own.
  const name=names[model][(turn+(n%4)*3)%10],job=jobs[(turn+(n%4)*5)%jobs.length]
  q={n,model,first:name,name:name+' '+surnames[(turn+(n%4)*7)%surnames.length],job:job[0],thing:job[1],kind,said,tells:first,hello:hello[of(9,hello.length)],
    days:R.days[kind.stays][0]+of(10,R.days[kind.stays][1]-R.days[kind.stays][0]+1),
    profile:{model,skin:of(6,4),hair:model?of(7,8):[0,0,5,0,4][of(7,5)],hairColor:of(8,7),gear:[0,0,4,0][of(12,4)],bag:3,jewel:0,fit:[[10,0,7,1][of(13,4)],[1,3,5,8,9][of(14,5)],of(15,2),[1,2,3][of(16,3)],2,2]}}
  if(cache.size>400)cache.clear();cache.set(key,q);return q
}
export const slotOf=now=>Math.floor(now/R.slot),slotEnd=now=>(slotOf(now)+1)*R.slot
// Who would live here at this rent, now. fairRent: what the home is worth a day as it stands.
export function applicants(l,b,fairRent,now){
  if(b.mode!=='list'||condition(l,b)<R.wreck)return []
  const s=slotOf(now)%1e8,r=b.rent/Math.max(1,fairRent),out=[]
  for(let i=0;i<4;i++){
    const n=s*4+i,ceil=R.ceil[i]+(roll(b.seed,n,3)*2-1)*R.jitter-Math.min(3,b.talk)*R.talk
    if(r<=ceil&&!b.gone.includes(n))out.push(personOf(b.seed,n))
  }
  return out
}

// ---- Time.
const none=()=>{}
const feel=(t,n)=>{t.mood=clamp(t.mood+n,0,100)}
const hurt=(b,i,n)=>{if(b.rooms[i])b.rooms[i].c=Math.max(5,b.rooms[i].c-n)}
export const evCost=(l,id,way)=>{const s={leke:{toru:1.4,teip:.2,kohal:.4},kara:{kook:.15},katki:{paranda:.6,kohal:.3},varv:{jah:.5,kohal:.5}}[id]?.[way];return s?Math.max(1,Math.round(sizeOf(l)*s/100)):0}
export const signCost=l=>Math.max(1,Math.round(sizeOf(l)*R.sign/100))
// What an answer does; '' is none in time. note(kind,cents) is the till and the book.
function settleEvent(l,b,way,now,note){
  const t=b.tenant,e=t.ev,p=personOf(b.seed,t.n),i=e.room,luck=k=>roll(b.seed,t.n,t.day,k)
  t.ev=null
  if(e.id==='late'){
    if(way==='aeg'){t.promise=t.day+2;feel(t,6);return}
    note('rent',way?t.owed:Math.round(t.owed*R.half),1);t.owed=0;feel(t,way==='noua'?-14:way?2:0)
  }else if(e.id==='leke'){
    if(!way){hurt(b,i,14);feel(t,-15)}
    else if(way==='teip'){if(luck(61)<R.back)t.again=t.day+2;t.wet=i}
    else feel(t,way==='kohal'?8:5)
  }else if(e.id==='kara'){
    if(!way)b.talk=Math.min(3,b.talk+1)
    else if(way==='kook')t.hush=t.day+6
    else{t.hush=1e6;feel(t,way==='raagi'?-14:-1)}
  }else if(e.id==='katki'){
    if(!way)hurt(b,i,12);else feel(t,way==='ise'?-18:way==='kohal'?8:6)
  }else if(e.id==='varv'){
    if(way==='jah'||way==='kohal'){const q=b.rooms[i];q.c=Math.min(95,q.c+(way==='kohal'?28:20));if(q.q===2&&way==='kohal')q.q=1;feel(t,way==='kohal'?14:10)}else feel(t,-5)
  }else if(e.id==='loom'){
    if(way==='jah'||way==='hind'){t.pet=e.pet;feel(t,way==='jah'?22:4);if(way==='hind')t.rent=Math.round(t.rent*1.08/10)*10}else feel(t,way?-12:-6)
  }
  void p;void now
}
function newDay(l,b,at,note){
  const t=b.tenant,p=personOf(b.seed,t.n),k=p.kind;t.day++
  const d=t.day,luck=n=>roll(b.seed,t.n,d,n)
  if(d>0)b.rooms.forEach((q,i)=>hurt(b,i,R.wear[k.cares]*(t.pet?R.pet:1)*(q.q===2?R.quick:1)))
  if(t.promise&&d>=t.promise){note('rent',Math.round(t.owed*(luck(1)<R.promise[k.pays]?1:R.half)),0);t.owed=0;t.promise=0}
  const open=(id,o={})=>{t.ev={id,at,until:at+R.wait,room:Math.floor(luck(7)*b.rooms.length),...o};return true}
  // The first day is paid as the keys change hands.
  if(d>0&&!t.ev&&!t.owed&&luck(2)<R.late[k.pays]){t.owed=t.rent;open('late')}else{note('rent',t.rent,1);b.days++}
  feel(t,(R.mood+(1-t.r)*R.cheap-t.mood)*R.drift-(condition(l,b)<R.bad?3:0))
  if(!t.ev&&d>0){
    if(t.again&&d>=t.again){t.again=0;hurt(b,t.wet||0,8);feel(t,-8);open('leke',{room:t.wet||0})}
    else if(luck(3)<R.leak*(condition(l,b)<50?2:1))open('leke')
    else if(!k.quiet&&d>(t.hush||0)&&luck(4)<R.noise)open('kara')
    else if(luck(5)<R.broke[k.cares])open('katki')
    else if(k.cares===2&&!t.painted&&luck(6)<R.paint){const i=b.rooms.reduce((m,q,i)=>q.c<b.rooms[m].c?i:m,0);if(b.rooms[i].c<75){t.painted=1;open('varv',{room:i})}}
    else if(!t.asked&&d<8&&luck(8)<R.petDay){t.asked=1;open('loom',{pet:Object.keys(pets)[Math.floor(luck(9)*2)]})}
  }
  // Whoever has had enough looks for another home; whoever is happy stays on.
  if(t.mood<R.angry)t.until=Math.min(t.until,at+2*DAY),t.why||='tuju'
  else if(!t.why&&t.until-at<=DAY&&t.mood>=R.happy&&t.more<R.mores){t.until+=R.more*DAY;t.more++}
}
// The home up to now. note(kind,cents,n,at): a line of the book, and the till.
export function settle(l,b,now,note=none){
  for(let i=0;i<4000&&b.tenant;i++){
    const t=b.tenant,pay=t.at+(t.day+1)*DAY,ev=t.ev?t.ev.until:Infinity,at=Math.min(pay,ev,t.until)
    if(at>now)break
    const say=(k,c,n)=>note(k,c,n,at)
    if(at===t.until){
      if(t.owed)say('rent',Math.round(t.owed*R.half),0)
      b.last={n:t.n,at,why:t.why||'aeg',days:t.day+1,was:t.c,c:Math.round(condition(l,b))};b.gone=[...b.gone,t.n].slice(-12)
      b.tenant=null;b.mode='list';b.since=at;b.asked={}
    }else if(at===ev)settleEvent(l,b,'',at,say)
    else newDay(l,b,at,say)
  }
  return b
}

// ---- What the owner does. Each act changes b and gives {ok}, {error}; cost: euros to be paid (the server takes them, or nothing happens).
const no=error=>({error})
const eur=n=>'€'+n.toLocaleString('et-EE')
// ctx: {now, fair (cents), here: the owner is in this home themselves, visit: they are at the tenant's}.
export const rentOk=(v,f)=>Number.isSafeInteger(v)&&v>=100&&v%10===0&&v<=Math.max(300,f*R.rentMost)
export const acts={
  fix(l,b,{room,how,price},{here}){
    const i=b.rooms.findIndex(q=>q.k===room)
    if(i<0||how!=='hea'&&how!=='odav')return no('Vali tuba')
    const cost=fixCost(l,b,i,how,here)
    if(!cost)return no('Siin ei ole midagi parandada')
    if(price!==cost)return no('Hind on muutunud · nüüd '+eur(cost))
    b.rooms[i]={k:room,c:how==='odav'?R.odav.to:100,q:how==='odav'?2:1};b.spent+=cost;if(b.tenant)feel(b.tenant,6)
    return {ok:true,cost,repair:true}
  },
  list(l,b,{rent},{now,fair}){
    if(b.mode==='let')return no('Siin juba elab üürnik')
    if(b.mode==='list')return no('Kodu on juba üürile pandud')
    if(!rentOk(rent,fair))return no('Vali üür')
    b.mode='list';b.since=now;b.rent=rent;b.asked={};b.set=slotEnd(now);b.last=null;return {ok:true}
  },
  rent(l,b,{rent},{now,fair}){
    if(b.mode!=='list')return no('Kodu ei ole portaalis')
    if(!rentOk(rent,fair))return no('Vali üür')
    if(now<b.set)return no('Üüri saad muuta, kui tulevad uued soovijad')
    b.rent=rent;b.set=slotEnd(now);return {ok:true}
  },
  unlist(l,b){if(b.mode!=='list'&&b.mode!=='sale')return no('Kodu ei ole portaalis');b.mode='';b.asked={};b.last=null;return {ok:true}},
  ask(l,b,{n,what},{now,fair,here}){
    const p=applicants(l,b,fair,now).find(q=>q.n===n)
    if(!p)return no('See soovija leidis juba teise kodu')
    if(!axes.includes(what)||what===p.tells)return no('Küsi midagi muud')
    const had=b.asked[n]||[];if(had.includes(what))return {ok:true}
    if(!here&&had.length>=R.asks)return no('Rohkem ta telefonis ei räägi · kohapeal räägib')
    b.asked={...b.asked,[n]:[...had,what]};return {ok:true}
  },
  let(l,b,{n},{now,fair},note=none){
    const p=applicants(l,b,fair,now).find(q=>q.n===n)
    if(!p)return no('See soovija leidis juba teise kodu')
    b.mode='let';b.last=null;b.asked={}
    b.tenant={n,at:now,day:-1,until:now+p.days*DAY,rent:b.rent,r:b.rent/fair,mood:65,owed:0,promise:0,again:0,hush:0,pet:'',more:0,ev:null,c:Math.round(condition(l,b))}
    settle(l,b,now,note);return {ok:true,in:p.first,cost:signCost(l)}
  },
  answer(l,b,{ev,way},{now,visit},note=none){
    const e=b.tenant?.ev;if(!e||e.id!==ev)return no('See mure on juba lahendatud')
    const w=events[e.id];if(way==='kohal'?!w.kohal:!Object.hasOwn(w.ways,way))return no('Vali vastus')
    if(way==='kohal'&&!visit)return no('Selleks mine kohale')
    const cost=evCost(l,e.id,way);settleEvent(l,b,way,now,note);return {ok:true,cost,event:e.id}
  },
  end(l,b,o,{now}){
    const t=b.tenant;if(!t)return no('Siin ei ela üürnikku')
    if(t.why==='lopp')return no('Leping on juba üles öeldud')
    t.until=Math.min(t.until,now+R.notice*DAY);t.why='lopp';feel(t,-10);return {ok:true}
  },
  sale(l,b,o,{now}){
    if(b.mode==='let')return no('Siin elab üürnik · müüa saad, kui ta on välja kolinud')
    if(b.mode==='sale')return {ok:true}
    b.mode='sale';b.since=now;b.asked={};b.last=null;return {ok:true}
  }
}
export const moodWord=n=>n>=72?'õnnelik':n>=50?'rahul':n>=30?'nukker':'pahane'
// ---- What a page may see: never what somebody is like, only what they have said.
export function seen(l,b,{now,fair:f,here=false}){
  const t=b.tenant,face=p=>({n:p.n,name:p.name,first:p.first,model:p.model,job:p.job,thing:p.thing,profile:p.profile})
  return {
    rooms:b.rooms.map((q,i)=>({k:q.k,c:Math.round(q.c),q:q.q,hea:fixCost(l,b,i,'hea',here),odav:fixCost(l,b,i,'odav',here)})),
    cond:Math.round(condition(l,b)),mode:b.mode,rent:b.rent,set:b.set,since:b.since,fair:{rent:f.rent,place:f.place,cond:f.cond,furn:f.furn},talk:b.talk,
    ...b.mode==='list'?{fresh:slotEnd(now),people:applicants(l,b,f.rent,now).map(p=>({...face(p),hello:p.hello,tells:p.tells,said:Object.fromEntries([p.tells,...(b.asked[p.n]||[])].map(a=>[a,p.said(a)]))}))}:{},
    ...t?{tenant:{...face(personOf(b.seed,t.n)),rent:t.rent,mood:Math.round(t.mood),since:t.at,until:t.until,why:t.why||'',owed:t.owed,pet:t.pet,ev:t.ev&&{id:t.ev.id,room:b.rooms[t.ev.room]?.k,until:t.ev.until,pet:t.ev.pet,cost:Object.fromEntries([...Object.keys(events[t.ev.id].ways),'kohal'].map(w=>[w,evCost(l,t.ev.id,w)]))}}}:{},
    ...b.last?{last:{first:personOf(b.seed,b.last.n).first,...b.last}}:{}
  }
}
export const book={rent:'Üür',event:'Üürnike mured',repair:'Remont',sale:'Kodu müük',take:'Välja võetud'}
