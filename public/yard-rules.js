// B2091: the submarine yard at Noblessner, the second kind of a player's own business (docs/business.md). Pure rules for the server
// (server/business.mjs), the page (yard.js, plugins/laevatehas, yard-launch.js), the simulation (dev/yard-year.mjs) and the tests. Every rate
// is in business-rates.js (yard). One ship at a time: an order is taken, steel and an engine are bought, the staff build the hull, put the
// engine in and fit it out, stage by stage; the owner launches it, it goes on its trial and is handed over. Same shape as
// business-rules.js: settle() brings the firm up to now, the acts change it, both tell note(kind, cents, count) what went through the till.
// What nobody knows before the trial (hid, trouble, dice, rolls) is the server's: blind() takes it out of what a page gets.
import {rates,H,DAY} from './business-rates.js'
import * as Staff from './business-staff.js'
import * as Parts from './business-parts.js'
import {dayOf,say,spell} from './business-rules.js'
import {clients,models,sources,surprises} from './yard-lines.js'
import {rows} from './craft-types.js'
import * as Market from './market-goods-rules.js' // B2255
const {has}=Parts
export {rates,H,DAY,clients,models,sources}
export const id='laevatehas',room='laevatehas',R=rates.yard
export const clientKeys=Object.keys(clients),modelKeys=Object.keys(models),paces=Object.keys(R.pace)
export const stages=['hull','engine','fit','ready','afloat','back','mend'] // as they come; 'mend' leads back to 'afloat'
export const building=s=>!!s&&(s.stage==='hull'||s.stage==='engine'||s.stage==='fit'||s.stage==='mend')

const mix=(a,b)=>{let h=Math.imul((a|0)^0x9e3779b9,0x85ebca6b)^Math.imul((b|0)+0x3c6ef372,0xc2b2ae35);h=Math.imul(h^h>>>15,0x2c1b3c6d);h=Math.imul(h^h>>>12,0x297a2d39);return (h^h>>>15)>>>0}
const draw=(a,b)=>mix(a,b)/4294967296

// ---- Who wants a ship today: one of each kind of client, new ones each day. n is all there is to say what an offer is.
const wants={teadus:['vaatleja','vaatleja','aknalaev'],turism:['aknalaev','aknalaev','kuldkala'],miljon:['kuldkala','vaatleja','kuldkala']}
export function offerOf(b,n){
  const client=clientKeys[n%3],c=R.clients[client],seed=mix(b.seed,n),model=wants[client][mix(seed,1)%3],m=R.models[model]
  const tight=.85+.3*draw(seed,2),good=1+(b.fame-rates.fame)/100*R.famePay
  // Whoever is in a hurry pays for it.
  const price=Math.round(m.price*c.pays*good*(1.08-.16*(tight-.85)/.3)*(.95+.1*draw(seed,3))/1000)*1000
  const units=m.hull+m.engine+m.fit
  return {n,client,model,price,first:Math.round(price*c.first/1000)*1000,days:Math.round((1.2+units/30*c.slack*tight)*2)/2,late:Math.round(price*c.late/100)*100,leak:c.leak}
}
export const offers=(b,now)=>{const r=Math.floor(now/DAY)%1e6;return [0,1,2].map(i=>offerOf(b,r*3+i)).filter(o=>!b.taken.includes(o.n))}
// What a supplier asks today: the same for everybody.
export function priceOf(b,what,from,now){
  const m=R.models[b.ship?.model],q=R[what]?.[from];if(!m||!q)return 0
  const k=1-R.sway+2*R.sway*draw(Math.floor(now/DAY)*7+(what==='steel'?0:3),Object.keys(R[what]).indexOf(from)+11)
  return Math.round(m[what]*q.cost*k/500)*500
}

// B2255: the yard's own scrap metal goes to Vanaraua-Villu against his plates: {n: kilos, save: cents off c}.
export const ownSteel=(b,what,from,c)=>what==='steel'&&from==='vana'?Market.cover(b,'raud',c):{n:0,save:0}

// ---- The firm.
export const fresh=(now,at=now)=>({kind:'yard',till:R.cash,clock:now,seen:at,rest:false,owed:0,day:dayOf(now),seed:Math.floor(at/1000)%1e6+3,people:[],gone:[],left:null,fame:rates.fame,kit:[],chance:null,lastChance:'',gap:now+DAY,
  ship:null,taken:[],log:[],built:0,welds:0,weldDay:'',dice:Math.floor(at/77)%1e9,rolls:0})
export const needOf=(s,stage=s.stage)=>stage==='mend'?s.need||0:stage in R.models[s.model]?R.models[s.model][stage]+(stage==='fit'?s.extra||0:0):0
export const lacks=s=>s?.stage==='hull'&&!s.steel?.here?'steel':s?.stage==='engine'&&!s.motor?.here?'motor':''
// Is anybody at work on it, had they come: false while something is waited for.
export const goes=s=>!!s&&!s.check&&(s.found>0&&s.stage!=='mend'&&stages.indexOf(s.stage)<4||building(s)&&!s.ready&&!lacks(s))
// How much of the whole ship is there, 0..1.
export function share(s){
  const m=R.models[s.model],all=m.hull+m.engine+m.fit,i=stages.indexOf(s.stage)
  if(i>2)return 1
  return ((i>0?m.hull:0)+(i>1?m.engine:0)+Math.min(m[s.stage],s.done))/all
}
export const lateBy=(s,now)=>Math.max(0,Math.min(R.lateMost,Math.ceil((now-s.due)/DAY)))
const none=()=>{}
function charge(b,kind,cents,note,n=1){
  const c=Math.max(0,Math.min(cents,b.till+rates.floor));if(!c)return 0
  b.till-=c;if(b.ship)b.ship.cost=(b.ship.cost||0)+c;note(kind,-c,n);return c
}
function pay(b,kind,cents,note){b.till-=cents;if(b.ship)b.ship.cost=(b.ship.cost||0)+cents;note(kind,-cents,1)}
const faultOf=(b,s)=>R.fault*R.pace[s.pace].fault*(s.stage==='hull'?R.steel[s.steel?.from]?.fault||1:1)*(has(b,'robot')?rates.robot.fault:1)
// One unit of work done by one of the staff (q), or a seam of the owner's.
function unit(b,s,n,fault){
  if(s.found>0&&s.stage!=='mend'){s.part+=n;while(s.part>=R.mend&&s.found>0){s.part-=R.mend;s.found--;s.mended++}return}
  s.done+=n
  if(fault){s.risk+=fault*n;if(draw(b.dice,b.rolls++)<fault*n)s.hid++}
  if(s.done>=needOf(s)){s.done=needOf(s);if(s.stage==='mend'){s.stage='afloat';s.again=true;s.done=0}else s.ready=true}
}
function work(b,t,next,wet,note){
  const s=b.ship;if(!s)return
  for(const what of ['steel','motor'])if(s[what]&&!s[what].here&&next>=s[what].at)s[what].here=1
  if(s.check&&next>=s.check){
    const n=s.hid,sure=has(b,'basin');let k=0;for(let i=0;i<n;i++)if(sure||draw(b.dice,b.rolls++)<R.check.finds)k++
    s.hid-=k;s.found+=k;s.check=0;s.checked=1;s.risk*=sure?0:1-R.check.finds
  }
  if(!goes(s))return
  const here=b.people.filter(q=>Staff.onDuty(b,q,t,b.day)),k=R.pace[s.pace].speed*(R.crowd[here.length]||R.crowd.at(-1))*(has(b,'hoist')&&s.stage!=='hull'?rates.hoist.speed:1)
  const bill=(kind,c)=>charge(b,kind,c,note)
  for(const q of here){
    if(!goes(s))break
    const p=Staff.who(b,q);Staff.begin(b,q,b.day,bill);q.work+=Staff.pull(b,q,next-t,wet)*k*(p.bad==='forgets'?R.forgets:1)/H
    while(q.work>=1&&goes(s)){
      q.work--;Staff.didOne(b,q,note,bill)
      unit(b,s,1,s.stage==='mend'?0:faultOf(b,s)*(p.good==='neat'?R.neat:1)*(p.bad==='clumsy'?R.clumsy:1)*(q.mood<rates.warn?R.angry:1))
      // Whoever has golden hands finds what others left.
      if(p.good==='hands'&&s.hid&&q.all%12===0){s.hid--;s.mended++;s.risk=Math.max(0,s.risk-1)}
    }
  }
}
export function settle(b,now,rainAt=()=>0,note=none){
  while(b.clock<now){
    if(b.rest){if(b.ship){const d=now-b.clock;b.ship.due+=d;if(b.ship.check)b.ship.check+=d}b.clock=now;break} // nothing is held against whoever is away
    const t=b.clock,till=b.seen+rates.rest,next=Math.min(now,t+5*60e3,Math.max(t+1,till)),dt=next-t,day=dayOf(t)
    b.day=day
    b.owed+=R.rent*dt/DAY
    if(b.owed>=100){const c=Math.floor(b.owed);b.owed-=c;charge(b,'rent',c,note)}
    if(b.people.length)Staff.feel(b,dt,t)
    Parts.forget(b,dt,R.fameDays)
    work(b,t,next,rainAt(t),note)
    const s=b.ship
    if(s){const n=lateBy(s,next);while(s.fined<n){s.fined++;charge(b,'late',s.late,note)}}
    b.clock=next
    if(next>=till){b.rest=true;b.owed=0}
  }
  if(now>=b.clock)b.day=dayOf(now)
  return b
}
// When the stage is done at the present pace, by the staff's hours; 0: not in sight.
export function doneAt(b,now){
  if(!goes(b.ship)||!b.people.length)return 0
  const c={...structuredClone(b),seen:now+30*DAY,dice:0,clock:Math.max(now,b.clock)},was=c.ship.stage;let t=c.clock
  for(let i=0;i<24*8;i++){t+=H;settle(c,t);if(c.ship.ready||c.ship.stage!==was)return t}
  return 0
}

// ---- What the owner does.
const no=error=>({error}),short=(b,c)=>no('Kassas ei jätku raha · vaja '+say(c)+', kassas '+say(b.till))
const ship=b=>b.ship||null,noShip='Tellimust ei ole',shut='Tehas on kinni · ava see enne'
export const leakCost=(s,n)=>Math.round(s.price*s.leak*n/100)*100
export const result=s=>{const off=Math.min(Math.round(s.price*R.worst/100)*100,leakCost(s,s.trial.leaks)+(s.trial.motor?Math.round(s.price*R.trouble/100)*100:0));return {off,get:s.price-s.first-off}}
export const sheetOf=s=>({...s,hid:0,trouble:0})
export const dropCost=s=>s.first+Math.round(s.price*R.drop/100)*100
// B2212: the ship kept instead of handed over. What lets it out on the bay (sonar, grab, radio, papers) is paid by the owner, not by the
// till: half of what such a ship costs in the shop, in whole euros. Sold again it brings what any boat does, half of what was paid.
export const paints=Object.fromEntries(rows.filter(q=>models[q.type]).map(q=>[q.type,q.paints]))
export const keepPrice=model=>Math.round((rows.find(q=>q.type===model)?.price||0)*R.keep/500)*500
export const mayKeep=s=>s?.stage==='back'&&!s.trial.leaks&&!s.trial.motor
// Where it lies then: its stern to the outer end of a jetty, the bow to the open sea; so one can sail straight out. One of three: [u, v].
export const berths=[[23.8,68.2],[-14.2,107.1],[-67.5,96.5]]
export const berthOf=(i,model)=>{const l=models[model].long;const [u,v]=berths[i];return {...at(u,v+.6+l/2),a:A+Math.PI,step:at(u,v-1.2)}}
export const acts={
  keep(b,{colour,price},now,luck,note=none){
    const s=ship(b);if(!s)return no(noShip)
    if(b.rest)return no(shut)
    if(s.stage!=='back')return no('Enne tuleb proovisõit')
    if(!mayKeep(s))return no('Enne tee laev korda, siis saad selle endale')
    if(b.kept)return no('Eelmine laev on veel teel kaile')
    if(!paints[s.model].includes(colour))return no('Vali värv')
    const c=dropCost(s),euros=keepPrice(s.model);if(price!==euros)return no('Hind on muutunud · nüüd €'+euros)
    if(b.till<c)return short(b,c)
    b.till-=c;note('drop',-c,1);Parts.known(b,-6)
    b.log=[{client:'ise',model:s.model,at:now,days:Math.round((now-s.at)/DAY*10)/10,leaks:0,motor:0,late:s.fined,profit:s.first-c-s.cost},...b.log].slice(0,8)
    b.kept={key:'yard:'+s.at.toString(36)+'-'+s.n,model:s.model,colour,price:euros} // until the server has put it into the water (server/msg/business.mjs)
    b.built++;b.ship=null;return {ok:true,euros}
  },
  order(b,{n},now,luck,note=none){
    if(b.rest)return no(shut)
    if(b.ship)return no('Üks laev on juba käsil')
    const o=offers(b,now).find(o=>o.n===n);if(!o)return no('See tellija läks juba mujale')
    b.taken=[...b.taken,n].slice(-9)
    b.ship={...o,at:now,due:now+o.days*DAY,stage:'hull',pace:'tava',done:0,ready:false,steel:null,motor:null,risk:0,hid:0,found:0,mended:0,part:0,check:0,checked:0,extra:0,fined:0,cost:0,trouble:0,again:false,trial:null}
    b.till+=o.first;note('first',o.first,1);return {ok:true}
  },
  // Steel or an engine from one of three; steel until the hull has begun, an engine until its stage.
  buy(b,{what,from,price},now,luck,note=none){
    const s=ship(b);if(!s)return no(noShip)
    if(b.rest)return no(shut)
    if((what!=='steel'&&what!=='motor')||typeof from!=='string'||!Object.hasOwn(R[what],from))return no('?')
    if(s[what])return no('See on juba tellitud')
    const c=priceOf(b,what,from,now);if(price!==c)return no('Hind on muutunud · nüüd '+say(c))
    const own=ownSteel(b,what,from,c);if(b.till<c-own.save)return short(b,c-own.save)
    if(own.n){Market.takeOut(b,'raud',own.n);b.saved=(b.saved||0)+own.save}
    pay(b,what,c-own.save,note);s[what]={from,at:now+R[what][from].wait,here:R[what][from].wait?0:1}
    if(what==='motor')s.trouble=luck()<R.motor[from].trouble*(b.people.some(q=>Staff.who(b,q).good==='hands')?.5:1)?1:0
    return {ok:true}
  },
  pace(b,{pace}){const s=ship(b);if(!s)return no(noShip);if(typeof pace!=='string'||!Object.hasOwn(R.pace,pace))return no('?');s.pace=pace;return {ok:true}},
  // The owner has looked the finished stage over: on to the next.
  next(b,o,now){
    const s=ship(b);if(!s)return no(noShip)
    if(!s.ready||!building(s))return no('See töö on veel pooleli')
    if(s.check)return no('Surveproov käib veel')
    if(s.found)return no('Enne tuleb lekked kinni keevitada')
    s.stage=stages[stages.indexOf(s.stage)+1];s.done=0;s.part=0
    if(s.stage==='ready')s.ready=true
    else{s.ready=false;if(s.stage==='fit'&&R.clients[s.client].whim){s.extra=R.clients[s.client].whim}}
    return {ok:true,stage:s.stage}
  },
  // A seam the owner welds in the hall themselves (the server looks where they stand).
  weld(b,o,now){
    const s=ship(b);if(!s)return no(noShip)
    if(b.rest)return no(shut)
    if(b.weldDay!==b.day){b.weldDay=b.day;b.welds=0}
    if(b.welds>=R.weld.day)return no('Tänaseks aitab, silmad on väsinud')
    if(!goes(s))return no('Praegu ei ole midagi keevitada')
    b.welds++
    if(s.found)unit(b,s,R.weld.units,0)
    else{unit(b,s,R.weld.units,0);if(s.hid&&draw(b.dice,b.rolls++)<R.weld.finds){s.hid--;s.mended++;s.risk=Math.max(0,s.risk-1);return {ok:true,found:1,left:R.weld.day-b.welds}}}
    return {ok:true,left:R.weld.day-b.welds}
  },
  // The pressure test: some hours in which nobody works on the ship.
  check(b,o,now,luck,note=none){
    const s=ship(b);if(!s)return no(noShip)
    if(b.rest)return no(shut)
    if(s.stage==='hull'&&!s.ready||!['hull','engine','fit','ready'].includes(s.stage))return no('Proovi saab teha, kui kere on valmis')
    if(s.check)return {ok:true}
    const c=has(b,'basin')?0:R.check.price;if(b.till<c)return short(b,c)
    if(c)pay(b,'check',c,note)
    s.check=now+R.check.time*(has(b,'basin')?.5:1);return {ok:true}
  },
  // Into the water. party: a band and a table on the quay, talked about in town.
  launch(b,{party},now,luck,note=none){
    const s=ship(b);if(!s)return no(noShip)
    if(b.rest)return no(shut)
    if(s.stage!=='ready')return no('Laev ei ole veel valmis')
    if(s.check)return no('Surveproov käib veel')
    if(s.found)return no('Enne tuleb lekked kinni keevitada')
    if(party===true&&b.till<R.party)return short(b,R.party)
    if(party===true){pay(b,'party',R.party,note);Parts.known(b,14)}else Parts.known(b,3)
    s.stage='afloat';s.ready=false;s.launched=now;for(const q of b.people)Staff.moods(q,party===true?14:6)
    return {ok:true,party:party===true}
  },
  trial(b,o,now){
    const s=ship(b);if(!s)return no(noShip)
    if(b.rest)return no(shut)
    if(s.stage!=='afloat')return no('Laev ei ole vees')
    s.trial={leaks:s.hid,motor:s.trouble,at:now};s.stage='back';s.risk=s.hid
    if(s.hid||s.trouble)Parts.known(b,-Math.min(18,3*s.hid+(s.trouble?6:0))) // the whole quay saw it
    return {ok:true,leaks:s.hid,motor:s.trouble}
  },
  // What the trial showed is put right in the hall, and out once more.
  mend(b,o,now,luck,note=none){
    const s=ship(b);if(!s)return no(noShip)
    if(b.rest)return no(shut)
    if(s.stage!=='back'||!s.trial.leaks&&!s.trial.motor)return no('Parandada ei ole midagi')
    if(b.till<R.back.price)return short(b,R.back.price)
    pay(b,'back',R.back.price,note)
    s.need=Math.ceil(s.trial.leaks*R.back.leak+(s.trial.motor?R.back.motor:0));s.mended+=s.trial.leaks;s.hid=s.trouble=s.risk=0;s.done=0;s.stage='mend';s.pace='tava';s.trial=null
    return {ok:true}
  },
  hand(b,o,now,luck,note=none){
    const s=ship(b);if(!s)return no(noShip)
    if(s.stage!=='back')return no('Enne tuleb proovisõit')
    const {off,get}=result(s),n=s.trial.leaks+(s.trial.motor?2:0)
    b.till+=get;note('paid',get,1);Parts.known(b,(n?Math.max(-20,6-n*5):s.again?5:16)-(s.fined?6:0))
    b.log=[{client:s.client,model:s.model,at:now,days:Math.round((now-s.at)/DAY*10)/10,leaks:s.trial.leaks,motor:s.trial.motor,late:s.fined,profit:s.first+get-s.cost},...b.log].slice(0,8)
    b.built++;b.ship=null;return {ok:true,got:get,off}
  },
  // Giving an order up: the money paid first goes back, with something on top.
  drop(b,o,now,luck,note=none){
    const s=ship(b);if(!s)return no(noShip)
    if(stages.indexOf(s.stage)>2)return no('Valmis laeva ei jäta keegi pooleli')
    const c=dropCost(s);if(b.till<c)return short(b,c)
    b.till-=c;note('drop',-c,1);Parts.known(b,-12);b.ship=null;return {ok:true}
  },
  wake(b,o,now){if(b.till<0)return no('Kassa on võlgu '+say(-b.till)+' · pane enne raha juurde');b.rest=false;b.clock=now;for(const q of b.people)q.told=0;return {ok:true}},
  ...Staff.acts,...Parts.acts,
  meet:(b,o,now,luck,note=none)=>Parts.acts.meet(b,o,now,luck,note,{tidy:b=>!b.ship||b.ship.risk<2.5,does(b,what){
    const s=b.ship;if(!s)return
    if(what==='units'&&building(s)&&!s.ready){s.done=Math.min(needOf(s)-.1,s.done+5)}
    if(what==='days')s.due+=DAY
    if(what==='find'){const k=Math.min(2,s.hid);s.hid-=k;s.found+=k;s.risk=Math.max(0,s.risk-k)}
  }})
}
export function turnUp(b,now,luck){
  const s=b.ship
  return Parts.surprise(b,now,luck,['raise','lind','klubi',...s&&goes(s)?['ametnik','onu']:[]])
}
// What closing brings in all, whole euros: a share of the price, and the till after an order in hand is given up.
export const closing=b=>Math.max(0,Math.floor((R.price*100*rates.back+Parts.kitWorth(b)+b.till-(b.ship?dropCost(b.ship):0))/100))
export const worth=b=>Math.max(0,closing(b)-Math.max(0,Math.floor(b.till/100)))
export const mayClose=b=>b.ship&&stages.indexOf(b.ship.stage)>2?'Anna valmis laev enne üle':''
// What a page may not know.
export function blind(b){
  const {dice,rolls,ship:s,...o}=b;void dice;void rolls
  if(!s)return {...o,ship:null}
  const {hid,trouble,...q}=s;void hid;void trouble;return {...o,ship:q}
}
// What an owner in the game is told once: the first thing that is different after time has passed.
export function newsOf(was,b){
  const a=was.ship,s=b.ship
  if(b.rest&&!was.rest)return 'rest'
  if(a&&s){
    if(a.check&&!s.check)return 'checked'
    if(a.stage==='mend'&&s.stage==='afloat')return 'mended'
    if(!a.ready&&s.ready)return 'stage'
    if(a.steel&&!a.steel.here&&s.steel.here)return 'steel'
    if(a.motor&&!a.motor.here&&s.motor.here)return 'motor'
    if(s.fined>a.fined)return 'late'
  }
  return ''
}
export const snap=b=>({rest:b.rest,ship:b.ship&&{...b.ship,steel:b.ship.steel&&{...b.ship.steel},motor:b.ship.motor&&{...b.ship.motor}}})
// How many leaks to reckon with, in words.
export const leakWord=n=>n<.7?'Kere tundub tihe.':n<1.8?'Kuskilt võib tilkuda.':n<3.5?'Paar kohta võib lekkida.':n<6?'Mitu õmblust on kahtlased.':'See laev on praegu nagu sõel.'

// ---- What needs deciding: {k, text}.
export function todo(b,now){
  if(b.till<0&&b.rest)return {k:'debt',text:'Raha sai otsa ja tehas on kinni. Pane kassasse '+say(-b.till)+' ja ava uuesti.'}
  if(b.rest)return {k:'rest',text:'Sind ei olnud kaua. Panin tehase kinni. Tähtaeg ootab ka.'}
  const s=b.ship
  if(!s)return {k:'order',text:'Stapel on tühi. Kellele järgmine laev?'}
  if(s.check)return {k:'check',text:'Laevas on surveproov. Tulemus tuleb '+spell(s.check-now)+' pärast.'}
  const miss=lacks(s)
  if(miss&&!s[miss])return {k:miss,text:miss==='steel'?'Terast ei ole. Ilma selleta ei saa keegi alustada.':'Kere ootab mootorit.'}
  if(miss)return {k:'wait',text:(miss==='steel'?'Teras':'Mootor')+' on teel. Kohal '+spell(s[miss].at-now)+' pärast.'}
  if(s.found&&(building(s)||s.stage==='ready'))return b.people.length?{k:'mending',text:(s.found===1?'Leidsime 1 lekke':'Leidsime '+s.found+' leket')+'. Keevitajad panevad kinni.'}:{k:'people',text:'Leidsime lekkeid. Võta keegi tööle või keevita ise.'}
  if(s.stage==='ready')return {k:'launch',text:'Laev on valmis. Millal vette?'}
  if(s.stage==='afloat')return {k:'trial',text:s.again?'Parandatud ja uuesti vees. Teeme proovisõidu.':'Laev on vees. Nüüd proovisõit.'}
  if(s.stage==='back')return {k:'hand',text:s.trial.leaks||s.trial.motor?'Proovisõit on tehtud. Kõik ei läinud plaani järgi.':'Proovisõit läks täiuslikult. Tellija ootab juba.'}
  if(s.ready)return {k:'next',text:({hull:'Kere on valmis. Vaata üle ja laske mootor sisse.',engine:'Mootor on paigas. Edasi sisustus.',fit:'Sisustus on valmis. Vaata laev üle.'})[s.stage]}
  if(!b.people.length)return {k:'people',text:'Laev ootab, aga keevitajaid ei ole. Võta keegi tööle.'}
  if(!s.motor&&s.stage==='hull')return {k:'motor',text:'Kere kasvab. Telli mootor varakult, siis ei pea keegi ootama.'}
  return {k:'work',text:({hull:'Kere kasvab plaat plaadi haaval.',engine:'Mootor läheb kraanaga sisse.',fit:'Sees käib sisustamine.',mend:'Laev on hallis, vead saavad korda.'})[s.stage]}
}

// ---- The book.
export const kinds={first:'Ettemaks',paid:'Laev üle antud',gift:'Ootamatused',steel:'Teras',motor:'Mootor',wage:'Palk',bonus:'Preemiad',hire:'Tööriided',check:'Surveproov',party:'Pidu kail',back:'Tagasi halli',late:'Hilinemistrahv',drop:'Loobutud tellimus',rent:'Halli üür',kit:'Varustus',put:'Panid juurde',take:'Võtsid välja'}
export const signKind=k=>k==='put'||k==='take'||k==='kit'||k==='hire'
export const dayProfit=lines=>lines.filter(l=>!signKind(l.kind)).reduce((s,l)=>s+l.cents,0)

// ---- The hall: the long hall by the harbour where submarines were built a hundred years ago (OpenStreetMap: Peetri 12). x, z: the middle of the great gate,
// 1.1 m off the wall; a: out to the water. The door for people is further along the wall. The way to the water lies between two jetties, clear of the yachts.
const wallAt=s=>({x:-252.9+.526*s,z:-1518-.8505*s}),out=1.1,A=Math.atan2(-.8505,-.526)
const gate=wallAt(46),side=wallAt(56)
export const yard={name:'Allveelaevahall',street:'Noblessner',a:A,x:gate.x-.8505*out,z:gate.z-.526*out,door:{x:side.x-.8505*(out+.9),z:side.z-.526*(out+.9)},reach:9}
export const at=(u,v)=>({x:yard.x+u*Math.cos(A)+v*Math.sin(A),z:yard.z-u*Math.sin(A)+v*Math.cos(A)}) // u: right as one looks at the wall's far side, v: towards the water
export const quay=16 // v where the water begins
export const atPlace=q=>!!q&&(q.room===room||q.room==='city'&&Math.hypot(q.x-yard.door.x,q.z-yard.door.z)<=yard.reach)
export const onQuay=q=>!!q&&(q.room===room||q.room==='city'&&Math.hypot(q.x-yard.x,q.z-yard.z)<45)
// How long a launch and a trial are to be seen on the quay, in seconds (yard-launch.js).
export const showLong={launch:70,trial:64}
