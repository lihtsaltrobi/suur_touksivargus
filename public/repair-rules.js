// B2232: the car workshop in the old machine works at Kopli 72a, the player's own (docs/business.md). Pure rules for the server
// (server/business.mjs), the page (repair.js, plugins/velg), the simulation (dev/repair-year.mjs) and the tests. Every rate is in business-rates.js.
// A car comes to the gate with a sound and a story. In a bay one looks at a few places, says what is wrong (nobody knows whether that is right
// before the work is done), offers a price, a day and a new or used part, and the customer agrees or not. Then it is repaired, by the owner's
// own hands or by the staff. What was wrongly found or cheaply mended comes back. The staff do all of it by themselves, a little worse.
// What a page must not know is drawn from b.dice, which only the server has: the true fault, who agrees, what will break, whom the police seek.
// Without it settle() brings a page only as far as what follows from the clock; the rest it hears from the server. Same shape as bar-rules.js.
import {rates,H,DAY} from './business-rates.js'
import * as Staff from './business-staff.js'
import * as Parts from './business-parts.js'
import {say} from './business-rules.js'
import {places,faults,customers,honest,shadyKeys,tempers,levels,dues,parts,shades,sounds,surprises} from './repair-lines.js'
import {cars} from './car-types.js'
import * as Market from './market-goods-rules.js' // B2255
import {dayOf,mix,dayNumber,charge,signKind,dayProfit} from './firm-rules.js'
const {has}=Parts
export {rates,H,DAY,places,faults,customers,tempers,levels,dues,parts,shades,sounds,signKind,dayProfit}
export const id='remont',room='velg',R=rates.remont,MINE=-1
export const placeKeys=Object.keys(places),faultKeys=Object.keys(faults)
const own=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k)

// ---- Cars. class: how much one pays; ev: an electric one, which has no belt, plugs or exhaust.
export const models=cars.filter(c=>c.street!==false).map(c=>({type:c.type,name:c.make,ev:!!c.drive.motor,class:c.worn>=.7?'vana':(c.price||6000)>=9000?'uhke':'tava',paints:c.paints||[0xc3c9cf,0x3a3f47,0x2b4f8c],exotic:!!c.exotic}))
export const modelOf=Object.fromEntries(models.map(m=>[m.type,m]))
const streets=k=>models.filter(m=>m.class===k&&!m.exotic),pools={vana:streets('vana'),tava:streets('tava'),uhke:streets('uhke')}
export const fits=(k,m)=>!faults[k].only||(faults[k].only==='ev')===m.ev

// ---- Money. Whole cents.
export const work=(b,k)=>R.faults[k][1]
export const partCost=(b,k,p)=>Math.round(R.faults[k][0]*R.part[p].cost)
// B2255: used parts from the workshop's own stock take their worth off the price of a used one; what is left is paid as ever.
const ownParts=(b,k,p)=>p==='vana'&&k!=='varv'?Market.cover(b,'osa',partCost(b,k,p)):{n:0,save:0}
export const partDue=(b,k,p)=>partCost(b,k,p)-ownParts(b,k,p).save
export const aheadCost=(b,k)=>Math.round(R.faults[k][0]*(has(b,'riiul')?rates.riiul.ahead:R.ahead))
export const shelfOf=b=>R.shelf+(has(b,'riiul')?rates.riiul.shelf:0)
export const onShelf=b=>Object.values(b.shelf).reduce((s,n)=>s+n,0)+b.coming.reduce((s,q)=>s+q[1],0)
export const baysOf=b=>R.bays+b.more
export const rentOf=b=>R.rent+b.more*R.more.rent
export const looksOf=b=>R.looks+(has(b,'tester')?rates.tester.looks:0)
const shadyPays=c=>c.shady==='varv'?1:R.shady.pays[c.shady]||1
// What the customer pays for this, whole euros in cents.
export function priceOf(b,c,k,level,part,due){
  if(c.shady==='varv')return R.shady.varv
  return Math.round((work(b,k)*R.hour+R.faults[k][0]*R.part[part].pays)*R.class[c.class]*R.level[level]*R.due[due].pays*shadyPays(c)/100)*100
}
// How likely they agree, 0..1.
export function agrees(b,c,level,part,due){
  if(c.shady)return 1
  const t=customers[c.who].temper,w=R.wants
  let q=w.base+R.says[level]+(b.fame-rates.fame)/100*w.name-Math.max(0,Object.keys(c.looked).length-2)*w.look+(c.said?w.again:0)
  if(t==='kiire')q+=due==='kiire'?.12:due==='aega'?-.45:-.05;else q+=due==='aega'?(t==='koi'?.02:-.1):0
  if(t==='koi')q+=(level==='krobe'?-.25:level==='odav'?.08:0)+(part==='vana'?.08:-.1)
  if(t==='tapne')q+=(part==='vana'?-.4:.06)+(due==='kiire'?.05:0)
  if(t==='rahulik')q+=level==='krobe'?.08:.04
  return Math.max(.03,Math.min(.98,q))
}
export const agreeWord=q=>q>=.85?'peaaegu kindlasti':q>=.65?'arvatavasti':q>=.4?'nii ja naa':q>=.15?'vaevalt':'ei usu'

// ---- The firm. cars: those at the gate and in the bays: {i, who: whose (customers), t: model, col, class, ev, sound, shady, step: 'gate' | 'bay' | 'part'
// | 'work' | 'done', bay, at: since when in this step, until: how long they wait, looked: place -> what was seen there, may: what it could be, guess,
// level, part, due: the time promised, pay, all, left: hours of work, by: worker n or MINE, over, claim: it came back, said: one offer was refused};
// the server's own: fault, like: the place that only looks like it, bad: it will come back. back: those that will: [{at, car}]. shelf, coming: parts.
const blank=()=>({came:0,done:0,paid:0,late:0,back:0,wrong:0})
export const fresh=(now,at=now)=>({kind:'remont',till:R.cash,clock:now,seen:at,rest:false,owed:0,day:dayOf(now),seed:Math.floor(at/1000)%1e6+13,people:[],gone:[],left:null,fame:rates.fame,kit:[],chance:null,lastChance:'',gap:now+DAY,
  dice:Math.floor(at/83)%1e9+1,rolls:0,next:1,cars:[],back:[],shelf:{},coming:[],more:0,level:'aus',parts:'uus',who:'ausad',others:0,town:null,visit:null,hands:0,handDay:'',slot:Math.floor(now/H),
  tally:blank(),was:null,guests:{n:0,by:{}},total:0,last:null})
const none=()=>{},at=t=>{const d=dayOf(t);return {day:d,n:dayNumber(d),h:Staff.hourOf(t)}}
const roll=b=>(mix(b.dice,b.rolls++)%1e6)/1e6
const pick=(b,l)=>l[Math.min(l.length-1,Math.floor(roll(b)*l.length))]
const known=Parts.known
export const carAt=(b,i)=>b.cars.find(c=>c.i===i)
// Whether what is done now is paid for already: it came back, or the owner heard that it was the wrong thing.
export const free=c=>!!(c.claim||c.re)
export const freeBay=b=>{for(let i=0;i<baysOf(b);i++)if(!b.cars.some(c=>c.bay===i))return i;return -1}
function newDay(b,day){if(b.tally.came||b.tally.done)b.was={day:b.day,...b.tally};b.tally=blank();b.day=day;b.guests={n:0,by:{}}}

// ---- What the town says of the owner (fame-rules.js, B2118): -100..100 in each direction, set by the server; and what they do here that it hears of.
export const deeds={sales:'repair',back:'repairback',shady:'repairshady',told:'repairtold'}
const part_=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
export const townOf=(b,k)=>part_(b.town?.[k]||0,-100,100)/100
// More come to somebody whom people and firms speak well of; the shady ones to somebody the underworld knows; an inspector less to a friend of the law.
export const comeShare=b=>part_(R.come[0]+R.come[1]*b.fame/100+(townOf(b,'folk')+townOf(b,'trade'))/2*R.town.come,.05,.95)
export const riskOf=b=>part_(R.shady.risk[0]-R.shady.risk[1]*townOf(b,'law'),.12,.8)

// ---- Who comes. Everything about the car is settled here, so that nothing one does later changes what is wrong with it.
export const shadyShare=b=>part_(R.shady.share[0]+R.shady.share[1]*Math.max(0,townOf(b,'under')),0,R.shady.most)
function arrive(b,t,note){
  if(b.cars.filter(c=>c.step==='gate').length>=R.gate)return
  if(roll(b)>=comeShare(b))return
  const shady=roll(b)<shadyShare(b),who=pick(b,(shady?shadyKeys:honest).filter(k=>!b.cars.some(c=>c.who===k)));if(!who)return
  const q=customers[who],lot=roll(b),fancy=b.fame>=R.fancy[0]&&roll(b)<R.fancy[1],pool=pools[fancy?'uhke':lot<.4?'vana':'tava']
  const might=faultKeys.filter(k=>!q.sound||faults[k].sound===q.sound),m=pick(b,pool.filter(m=>might.some(k=>fits(k,m)))),fault=q.shady==='varv'?'varv':pick(b,might.filter(k=>fits(k,m)))
  const c={i:b.next++,who,t:m.type,col:pick(b,m.paints),class:m.class,ev:m.ev,sound:q.shady==='varv'?'':faults[fault].sound,shady:q.shady||'',step:'gate',bay:-1,at:t,until:t+R.waits,looked:{},may:[],guess:'',level:'',part:'',due:0,pay:0,all:0,left:0,by:0,over:false,claim:false,said:0,fault,like:'',bad:false}
  if(fault!=='varv'){
    // What else it could be: the same sound first, then others; one of them has something to be seen that only looks like it.
    const all=faultKeys.filter(k=>k!==fault&&fits(k,m)),same=all.filter(k=>faults[k].sound===faults[fault].sound),rest=all.filter(k=>!same.includes(k)),may=[fault,...same]
    while(may.length<4){const k=pick(b,rest);if(!may.includes(k))may.push(k)}
    const like=may.slice(1).filter(k=>faults[k].at!==faults[fault].at);c.like=like.length?pick(b,like):'';c.may=may.slice(0,4).sort((x,y)=>mix(b.seed+c.i,x.charCodeAt(0)*31+x.length)-mix(b.seed+c.i,y.charCodeAt(0)*31+y.length))
  }else c.guess='varv'
  b.cars.push(c);b.tally.came++;note('came',0,1)
}
// One that comes back: the same car, the same trouble, for nothing.
function returns(b,t,note){
  for(let i=b.back.length-1;i>=0;i--){
    const q=b.back[i];if(t<q.at)continue
    b.back.splice(i,1);b.tally.back++;known(b,R.name.back)
    const c={...q.car,re:false,i:b.next++,step:'gate',bay:-1,at:t,until:t+R.stays,claim:true,looked:{},guess:q.car.fault===q.car.guess?q.car.guess:'',part:'',by:0,over:false,said:0,bad:false,due:0,left:0,all:0};b.cars.push(c);note('back',0,1)
  }
}

// ---- What the hours bring.
const STEP=10*60e3
export function settle(b,now,rainAt=()=>0,note=none){
  const sure=b.dice!==undefined
  while(b.clock<now){
    if(b.rest){b.clock=now;break}
    const t=b.clock,till=b.seen+rates.rest,next=Math.min(now,(Math.floor(t/STEP)+1)*STEP,Math.max(t+1,till)),dt=next-t,{day,h}=at(t)
    if(b.day!==day)newDay(b,day)
    b.owed+=rentOf(b)*dt/DAY
    if(b.owed>=100){const c=Math.floor(b.owed);b.owed-=c;charge(b,'rent',c,note)}
    if(b.people.length)Staff.feel(b,dt,t)
    Parts.forget(b,dt,R.fameDays)
    for(let i=b.coming.length-1;i>=0;i--)if(t>=b.coming[i][2]){const [k,n]=b.coming[i];b.coming.splice(i,1);b.shelf[k]=(b.shelf[k]||0)+n}
    for(const c of b.cars)if(c.step==='part'&&t>=c.until){c.step='work';c.at=t}
    if(sure){
      const slot=Math.floor(t/H);if(b.slot<slot){b.slot=slot;if(h>=R.open&&h<R.shut)arrive(b,t,note)}
      if(h>=R.open&&h<R.shut)returns(b,t,note)
      leave(b,t,note);inspect(b,t,note)
    }
    crew(b,t,dt,rainAt(t),note,sure,h)
    b.clock=next
    if(next>=till)shut(b)
  }
  if(now>=b.clock&&!b.rest){const d=dayOf(now);if(b.day!==d)newDay(b,d)}
  return b
}
// Long without the owner: every car goes home, nothing is owed any more.
function shut(b){b.rest=true;b.owed=0;b.cars=[];b.back=[];b.visit=null;b.chance=null}
// Those who waited too long go; those whose car is ready come for it.
function leave(b,t,note){
  for(let i=b.cars.length-1;i>=0;i--){
    const c=b.cars[i]
    if(c.step==='gate'&&t>=c.until){b.cars.splice(i,1);known(b,c.claim?R.name.refuse:R.name.gone)}
    else if(c.step==='done'&&t>=c.at+R.keys)handOver(b,c,t,note)
  }
}
// The customer pays and drives off; when it was the wrong thing, or a part that will not last, they come again.
export function handOver(b,c,t,note){
  const wrong=c.fault!==c.guess,late=!c.claim&&t>c.due+R.keys,pay=c.claim?0:Math.round(c.pay*(late?R.late.pays:1)/100)*100
  b.cars.splice(b.cars.indexOf(c),1);b.total++;b.tally.done++;b.tally.paid+=pay
  if(pay){b.till+=pay;note('sales',pay,1)}
  if(!c.claim)known(b,R.name[c.level]||0)
  if(late){b.tally.late++;known(b,R.late.name)}
  if(wrong||c.bad){if(wrong)b.tally.wrong++;b.back.push({at:t+R.back[0]+roll(b)*(R.back[1]-R.back[0]),car:{...c,step:'gate'}})}
  else known(b,c.claim?R.name.redo:late?0:R.name.right)
  if(c.shady){note('shady',0,1);known(b,R.name.shady)}
  b.last={i:c.i,who:c.who,pay,late,claim:c.claim,at:t}
}
// Whether anybody asks after a car one had better not have taken: drawn when it was taken, an hour or some later.
const sought=(b,t)=>{if(!b.visit&&roll(b)<riskOf(b))b.visit={at:t+R.shady.visit[0]+roll(b)*(R.shady.visit[1]-R.shady.visit[0])}}
const fined=(b,share,note)=>charge(b,'fine',Math.round(R.shady.fine*share/100)*100,note)
function inspect(b,t,note){
  if(b.chance&&t>=b.chance.until){const c=b.chance;b.chance=null;if(c.id==='politsei'){fined(b,1,note);known(b,-6)}else if(surprises[c.id]?.trouble)known(b,-2)}
  if(b.visit&&t>=b.visit.at&&!b.chance){b.visit=null;b.chance={id:'politsei',until:t+rates.stands,at:t};b.lastChance='politsei'}
}

// ---- Work. Whoever of the staff is free takes: what waits to be repaired, a car nobody looks after, a customer at the gate.
const busy=(b,n)=>b.cars.find(c=>c.by===n)
export const speedOf=b=>has(b,'tolv')?rates.tolv.speed:1
// One of the staff at t: also in the evening, when a car they are on is to be ready today.
export const works=(b,q,t,h=Staff.hourOf(t))=>Staff.onDuty(b,q,t,dayOf(t))||h>=R.from&&h<R.overTo&&q.off!==dayOf(t)&&!b.rest&&q.paid===dayOf(t)&&!!busy(b,q.n)?.over
function crew(b,t,dt,wet,note,sure,h){
  for(const q of b.people){
    let c=busy(b,q.n)
    if(!works(b,q,t,h)&&!(sure&&b.cars.some(c=>c.over&&!c.by&&c.step==='work')&&h>=R.from&&h<R.overTo&&q.off!==b.day&&q.paid===b.day))continue
    if(!c){
      if(!sure)continue
      const late=!Staff.onDuty(b,q,t,b.day)
      c=b.cars.filter(c=>c.step==='work'&&!c.by&&(!late||c.over)).sort((x,y)=>y.over-x.over||(x.due||0)-(y.due||0))[0]
      if(!c&&!late)c=b.cars.find(c=>c.step==='bay'&&!c.by&&t>=c.at+R.first)||takes(b,t)
      if(!c)continue
      c.by=q.n;if(c.step==='bay')c.left=c.all=R.look
      Staff.begin(b,q,b.day,(k,s)=>charge(b,k,s,note))
    }
    const p=Staff.who(b,q),d=Staff.pull(b,q,dt,wet)/H*speedOf(b)
    if(!sure){c.left=Math.max(.01,c.left-d);continue}
    c.left-=d;if(c.left>0)continue
    if(c.step==='bay')decide(b,q,c,t,note)
    else{
      c.step='done';c.at=t;c.by=0;c.bad||=c.part==='vana'&&roll(b)<R.part.vana.breaks*(p.good==='hands'?R.part.vana.hands:1)||p.bad==='clumsy'&&roll(b)<R.clumsy
      Staff.didOne(b,q,note,(k,s)=>charge(b,k,s,note))
    }
  }
}
// The staff take one in when a lift is free: a claim first, a shady one only when told to. An owner of many firms is seldom here to send them.
function takes(b,t){
  const bay=freeBay(b);if(bay<0)return null
  const c=b.cars.filter(c=>c.step==='gate'&&!c.pass&&t>=c.at+R.first&&(!c.shady||b.who==='koik')).sort((x,y)=>y.claim-x.claim||x.at-y.at)[0];if(!c)return null
  if(!c.claim&&roll(b)>=R.next**Math.min(8,b.others)){c.pass=1;return null}
  into(b,c,bay,t);return c
}
function into(b,c,bay,t){c.step='bay';c.bay=bay;c.at=t;c.until=0;if(c.shady&&!c.claim)sought(b,t)}
// What one of the staff finds, and what they offer: what the owner has said they should.
function decide(b,q,c,t,note){
  const p=Staff.who(b,q),odds=R.right[0]+(p.good==='neat'?R.right[1]:0)+(p.good==='hands'?R.right[1]/2:0)-(p.bad==='forgets'?R.right[1]:0)+(has(b,'tester')?rates.tester.right:0)
  c.by=0
  if(!c.guess)c.guess=roll(b)<odds?c.fault:pick(b,c.may.filter(k=>k!==c.fault))
  const part=b.shelf[c.guess]?'uus':b.parts
  if(free(c))return void start(b,c,part,t,note)
  const due=customers[c.who].temper==='kiire'?'kiire':'homme';c.level=b.level;c.pay=priceOf(b,c,c.guess,b.level,part,due)
  if(roll(b)>=agrees(b,c,b.level,part,due)||b.till<partCost(b,c.guess,part)&&!b.shelf[c.guess]&&part==='uus')return void b.cars.splice(b.cars.indexOf(c),1)
  c.due=t+R.due[due].time;start(b,c,part,t,note)
}
// The part is taken from the shelf or paid for; the work can begin when it is here.
function start(b,c,part,t,note){
  c.part=part;c.all=c.left=work(b,c.guess);c.by=0;c.at=t
  if(part==='uus'&&b.shelf[c.guess]){if(!--b.shelf[c.guess])delete b.shelf[c.guess];c.step='work';return}
  const own_=ownParts(b,c.guess,part),due=partDue(b,c.guess,part);if(own_.n){Market.takeOut(b,'osa',own_.n);b.saved=(b.saved||0)+own_.save}
  charge(b,'parts',due,note);const wait=c.guess==='varv'?0:R.part[part].wait
  if(wait){c.step='part';c.until=t+wait}else c.step='work'
}

// ---- What the owner does.
const no=error=>({error}),short=(b,c)=>no('Kassas ei jätku raha · vaja '+say(c)+', kassas '+say(b.till))
const closed='Töökoda on kinni · ava see enne',gone_='Seda autot siin enam ei ole',hands_='Selle autoga tegeleb töötaja'
const mineTo=c=>c.by>0?hands_:''
export const acts={
  // In at the gate and onto a lift.
  lift(b,{car},now){
    if(b.rest)return no(closed)
    const c=carAt(b,car);if(!c||c.step!=='gate')return no(gone_)
    const bay=freeBay(b);if(bay<0)return no('Kõik tõstukid on kinni')
    into(b,c,bay,now);return {ok:true}
  },
  // Sent away; how: 'viisakalt' or, for one that smells of trouble, 'politsei': somebody is told.
  away(b,{car,how},now,luck,note=none){
    const c=carAt(b,car);if(!c||!['gate','bay'].includes(c.step))return no(gone_)
    if(mineTo(c))return no(mineTo(c))
    b.cars.splice(b.cars.indexOf(c),1)
    if(how==='politsei'&&c.shady){known(b,R.shady.call);note('told',0,1);return {ok:true,right:true}}
    if(c.claim)known(b,R.name.refuse);return {ok:true}
  },
  // A place is looked at: what is seen there stays on the car for everybody.
  check(b,{car,place}){
    const c=carAt(b,car);if(!c||c.step!=='bay')return no(gone_)
    if(mineTo(c))return no(mineTo(c))
    if(!own(places,place)||c.guess==='varv')return no('?')
    if(c.looked[place])return {ok:true}
    if(Object.keys(c.looked).length>=looksOf(b))return no('Klient vaatab juba kella. Ütle, mis viga on.')
    c.looked[place]=c.shady==='kott'&&place==='pagas'?'saladus':faults[c.fault].at===place?c.fault+'!':c.like&&faults[c.like].at===place?c.like+'?':'korras'
    return {ok:true}
  },
  // What the owner takes it to be. Whether that is so shows when it is done.
  think(b,{car,fault}){
    const c=carAt(b,car);if(!c||c.step!=='bay')return no(gone_)
    if(mineTo(c))return no(mineTo(c))
    if(!c.may.includes(fault))return no('?')
    c.guess=fault;return {ok:true}
  },
  // price: what the page showed.
  offer(b,{car,level,part,due,price},now,luck,note=none){
    if(b.rest)return no(closed)
    const c=carAt(b,car);if(!c||c.step!=='bay')return no(gone_)
    if(mineTo(c))return no(mineTo(c))
    if(!c.guess)return no('Ütle enne, mis autol viga on')
    if(!own(R.level,level)||!own(R.part,part)||!own(R.due,due))return no('?')
    if(free(c))return no('Selle eest klient enam ei maksa')
    const pay=priceOf(b,c,c.guess,level,part,due);if(price!==pay)return no('Hind on muutunud · nüüd '+say(pay))
    const cost=part==='uus'&&b.shelf[c.guess]?0:partDue(b,c.guess,part);if(b.till<cost)return short(b,cost)
    if(roll(b)>=agrees(b,c,level,part,due)){
      if(c.said++){b.cars.splice(b.cars.indexOf(c),1);return {ok:true,no:'läks mujale'}}
      return {ok:true,no:'ei ole nõus'}
    }
    c.level=level;c.pay=pay;c.due=now+(c.shady==='varv'?R.due.homme.time:R.due[due].time);start(b,c,part,now,note);return {ok:true,right:true}
  },
  // One that came back, or that was not right when the owner listened: mended again for no more money, or the money given back.
  redo(b,{car,part},now,luck,note=none){
    const c=carAt(b,car);if(!c||!free(c)||c.step!=='bay')return no(gone_)
    if(mineTo(c))return no(mineTo(c))
    if(!c.guess)return no('Ütle enne, mis autol viga on')
    if(!own(R.part,part))return no('?')
    const cost=part==='uus'&&b.shelf[c.guess]?0:partDue(b,c.guess,part);if(b.till<cost)return short(b,cost)
    start(b,c,part,now,note);return {ok:true}
  },
  refund(b,{car},now,luck,note=none){
    const c=carAt(b,car);if(!c?.claim||!['gate','bay'].includes(c.step)||c.by>0)return no(gone_)
    if(b.till<c.pay)return short(b,c.pay)
    b.till-=c.pay;note('refund',-c.pay,1);known(b,R.name.refund);b.cars.splice(b.cars.indexOf(c),1);return {ok:true}
  },
  // The owner's own hands: begin, and hand over what came of it. q: 0..1, how well the steps went, as the page saw it: it can only make the work less, never the pay more.
  begin(b,{car},now){
    if(b.rest)return no(closed)
    const c=carAt(b,car);if(!c||c.step!=='work')return no(gone_)
    if(mineTo(c))return no(mineTo(c))
    if(b.handDay!==b.day){b.handDay=b.day;b.hands=0}
    if(b.hands>=R.hand.day)return no('Käed on väsinud. Homme jälle.')
    for(const o of b.cars)if(o.by===MINE)o.by=0
    c.by=MINE;c.mine=now;return {ok:true}
  },
  hand(b,{car,q},now){
    const c=carAt(b,car);if(!c||c.step!=='work'||c.by!==MINE)return no('Alusta uuesti')
    if(now-c.mine<R.hand.least)return no('Nii kiiresti ei saa')
    const f=Number.isFinite(q)?Math.max(0,Math.min(1,q)):0;b.hands++;c.by=0;c.left-=c.all*(1-R.hand.off*(1-f))
    if(c.left>.02)return {ok:true}
    c.left=0;c.step='done';c.at=now;c.bad||=c.part==='vana'&&roll(b)<R.part.vana.breaks||f<.5&&roll(b)<R.poor;return {ok:true,right:true}
  },
  drop(b,{car}){const c=carAt(b,car);if(c?.by===MINE)c.by=0;return {ok:true}},
  // The engine is started once more: silence, or the same sound. Then there is still time to do it again.
  hear(b,{car}){const c=carAt(b,car);if(!c||c.step!=='done')return no(gone_);c.heard=c.fault===c.guess?'vaikus':'sama';return {ok:true}},
  again(b,{car},now){
    const c=carAt(b,car);if(!c||c.step!=='done'||c.heard!=='sama')return no(gone_)
    c.step='bay';c.at=now;c.guess='';c.re=true;c.bad=false;delete c.heard;return {ok:true}
  },
  keys(b,{car},now,luck,note=none){const c=carAt(b,car);if(!c||c.step!=='done')return no(gone_);handOver(b,c,now,note);return {ok:true,got:b.last.pay}},
  over(b,{car},now,luck,note=none){
    const c=carAt(b,car);if(!c||!['work','part'].includes(c.step))return no(gone_)
    if(c.over)return {ok:true}
    if(!b.people.length)return no('Kedagi ei ole, kes jääks')
    if(b.till<R.over)return short(b,R.over)
    b.till-=R.over;note('wage',-R.over,1);c.over=true;return {ok:true}
  },
  // Parts ordered ahead, for the shelf.
  stock(b,{k,n},now,luck,note=none){
    if(b.rest)return no(closed)
    if(!own(R.faults,k)||k==='varv'||!Number.isInteger(n)||n<1||n>5)return no('?')
    if(onShelf(b)+n>shelfOf(b))return no('Riiulis on ruumi '+shelfOf(b)+' osale')
    const c=aheadCost(b,k)*n;if(b.till<c)return short(b,c)
    b.till-=c;note('parts',-c,n);b.coming.push([k,n,now+R.ships]);return {ok:true}
  },
  rule(b,{k,to}){
    if(k==='level'&&own(R.level,to))b.level=to;else if(k==='parts'&&own(R.part,to))b.parts=to;else if(k==='who'&&['ausad','koik'].includes(to))b.who=to;else return no('?')
    return {ok:true}
  },
  more(b,o,now,luck,note=none){
    if(b.rest)return no(closed)
    if(b.more>=R.more.most)return no('Rohkem tõstukeid siia ei mahu')
    if(b.till<R.more.price)return short(b,R.more.price)
    b.till-=R.more.price;note('more',-R.more.price,1);b.more++;return {ok:true}
  },
  wake(b,o,now){
    if(b.till<0)return no('Kassa on võlgu '+say(-b.till)+' · pane enne raha juurde')
    b.rest=false;b.clock=now;b.slot=Math.floor(now/H);for(const q of b.people)q.told=0;return {ok:true}
  },
  ...Staff.acts,...Parts.acts,
  fire(b,o){const r=Staff.acts.fire(b,o);if(r.ok)for(const c of b.cars)if(c.by===o.n)c.by=0;return r},
  meet:(b,o,now,luck,note=none)=>Parts.acts.meet(b,o,now,luck,note,{does(b,what){
    if(what==='honest'){fined(b,R.shady.half,note);known(b,2)}
    if(what==='papers')fined(b,R.shady.papers,note)
    // A long talk about the weather: it goes well or it does not.
    if(what==='coffee'&&roll(b)<R.shady.coffee){fined(b,1,note);known(b,-4)}
  }})
}
// ---- Another player's own car (server/msg/business.mjs brings what the city knows of it: wear 0..3 and whether tyres or glass are broken).
export const gone='Seda töökoda enam ei ole',mine='See on sinu enda töökoda'
export const guestPrice=(b,wear)=>R.guests.base+Math.ceil(Math.max(0,Math.min(3,wear))*R.guests.wear)
export const isOpen=(b,now)=>!b.rest&&b.people.some(q=>works(b,q,now))
export function guest(b,who,{wear,price},now,note=none){
  const s=b.guests
  if(!isOpen(b,now))return no('Töökojas ei ole praegu kedagi')
  if(!Number.isFinite(wear))return no('Sellel autol ei ole midagi viga')
  if(price!==guestPrice(b,wear))return no('Hind on muutunud · nüüd €'+guestPrice(b,wear))
  if((s.by[who]||0)>=R.guests.each)return no('Täna aitab. Auto tahab ka puhata.')
  if(s.n>=R.guests.day)return no('Täna on töökoda külalisi täis')
  const c=Math.round(price*100*R.guests.part);b.till+=price*100-c;note('guest',price*100,1);note('parts',-c,1);b.total++;s.n++;s.by[who]=(s.by[who]||0)+1;return {ok:true,price}
}
export const turnUp=(b,now,luck)=>Parts.surprise(b,now,luck,['raise','kass','voti','koolibuss','leiutaja'])

// ---- What closing brings, whole euros. Parts and cars in work are worth nothing to anybody else.
export const closing=b=>Math.max(0,Math.floor((R.price*100*rates.back+Parts.kitWorth(b)+b.till)/100))
export const worth=b=>Math.max(0,closing(b)-Math.max(0,Math.floor(b.till/100)))
export const mayClose=()=>''
// Closing and buying again brings no better name, no new cars today, and no way round those who will be back.
export function carry(b,q){b.fame=Math.min(b.fame,q.fame??b.fame);b.seed=q.seed??b.seed;b.back=q.back||[];b.visit=q.visit||null;b.slot=Math.max(b.slot,q.slot||0);if(q.day===b.day){b.guests=q.guests||b.guests;b.hands=q.hands||0;b.handDay=q.handDay||''}}

// What a page gets: nothing of what only the server knows.
const open=({fault,like,bad,...c})=>c
export function blind(b){const {dice,rolls,back,visit,...o}=b;return {...o,cars:b.cars.map(open),guests:{n:b.guests.n,by:{}}}}
export const seen=(b,now=b.clock)=>({kind:'remont',kit:b.kit,seed:b.seed,rest:b.rest,fame:Math.round(b.fame/10)*10,more:b.more,shelf:onShelf(b),people:b.people.map(q=>({n:q.n,off:q.off,paid:q.paid,mood:rates.mood})),
  cars:b.cars.map(({i,who,t,col,step,bay,by,sound,left,all,over,part,guess})=>({i,who,t,col,step,bay,by,sound,left,all,over,part,guess})),open:isOpen(b,now),
  chance:b.chance&&surprises[b.chance.id]?.trouble?{id:b.chance.id,until:b.chance.until}:null})
export const snap=b=>({rest:b.rest,chance:b.chance?.id||'',next:b.next,claims:b.tally.back,day:b.day})
export const newsOf=(was,b,now)=>b.rest&&!was.rest?'rest':b.chance&&b.chance.id!==was.chance&&surprises[b.chance.id]?.trouble&&now<b.chance.until?'trouble':b.day===was.day&&b.tally.back>was.claims?'claim':b.next>was.next&&b.cars.some(c=>c.i>=was.next&&c.step==='gate')?'come':''

// ---- Words.
export const hoursTo=(t,now)=>{const m=Math.max(0,Math.round((t-now)/60e3));return m<60?m+' min':Math.floor(m/60)+' h'+(m%60>=10&&m<360?' '+m%60+' min':'')}
export function stepWord(b,c,now){
  if(c.step==='gate')return (c.claim?'tuli tagasi':'ootab väravas')+' · veel '+hoursTo(c.until,now)
  if(c.step==='bay')return c.by>0?'töötaja uurib':c.guess?'viga on leitud, hind on ütlemata':'tõstukil, viga on leidmata'
  if(c.step==='part')return 'ootab osa · '+hoursTo(c.until,now)
  if(c.step==='work')return (c.by===MINE?'sinu käes':c.by?'töös':'ootab parandajat')+(c.claim?'':' · tähtaeg '+(now>c.due?'läbi':hoursTo(c.due,now)))
  return 'valmis'
}
export function todo(b,now){
  if(b.till<0&&b.rest)return {k:'debt',text:'Raha sai otsa ja töökoda on kinni. Pane kassasse '+say(-b.till)+' ja ava uuesti.'}
  if(b.rest)return {k:'rest',text:'Sind ei olnud kaua. Andsin autod tagasi ja panin ukse lukku.'}
  const c=Parts.waiting(b,now);if(c&&surprises[c.id]?.trouble)return {k:'trouble',text:surprises[c.id].title+'. Mine kohale või lahenda telefonis.'}
  const claim=b.cars.find(c=>c.claim&&c.step==='gate'),gate=b.cars.filter(c=>c.step==='gate'),on=b.cars.filter(c=>c.bay>=0),name=c=>customers[c.who].name
  if(claim)return {k:'claim',text:name(claim)+' tuli tagasi: sama hääl. Ta ootab veel '+hoursTo(claim.until,now)+'.'}
  const offer=on.find(c=>c.step==='bay'&&!c.by);if(offer)return {k:'offer',text:name(offer)+' ootab sinu sõna.'}
  if(gate.length)return {k:freeBay(b)<0?'work':'gate',text:gate.length===1?name(gate[0])+' ootab väravas.':gate.length+' klienti ootab väravas.'}
  if(on.length)return {k:'work',text:on.length===1?'Üks auto on töös.':on.length+' autot on töös.'}
  if(!b.people.length)return {k:'people',text:'Kliendid tulevad kella '+R.open+'–'+R.shut+'. Töötajaid ei ole, kõik jääb sinu käte peale.'}
  const {h}=at(now);return {k:'night',text:h>=R.shut||h<R.open?'Töökoda magab. Kliendid tulevad hommikul.':'Autosid ei ole. Järgmine tuleb varsti.'}
}
export const kinds={sales:'Parandatud autod',shady:'Kahtlased autod',told:'Teatasid politseile',came:'Kliente tuli',back:'Tuli tagasi',guest:'Teised mängijad',gift:'Ootamatused',parts:'Osad',wage:'Palk',bonus:'Preemiad',hire:'Tööriided',rent:'Üür',fine:'Trahvid',refund:'Raha tagasi',more:'Tõstuk',kit:'Varustus',put:'Panid juurde',take:'Võtsid välja'}
export function lesson(d){
  if(!d||!d.done)return 'Ühtegi autot valmis ei saanud.'
  const said=[];if(d.back)said.push(d.back===1?'Üks auto tuli tagasi.':d.back+' autot tuli tagasi.');if(d.late)said.push('Mõni jäi hiljaks ja maksis vähem.')
  return 'Valmis sai '+d.done+(d.done===1?' auto':' autot')+'. '+(said.join(' ')||'Keegi ei tulnud tagasi nurisema.')
}

// ---- The place: an old hall of the machine works between Kopli and the railway (OpenStreetMap: Kopli 72a/1), its long side to the lane that
// goes through the works. x, z: the spot before the door, 1.1 m off the wall; a: out to the lane.
export const remont={name:'Töökoda Viltune Velg',street:'Kopli 72a',x:-1025.8,z:-943.07,a:-2.013,reach:9,drive:16}
export const atPlace=q=>!!q&&(q.room===room||q.room==='city'&&Math.hypot(q.x-remont.x,q.z-remont.z)<=remont.reach)
// Where another player's car stands to be repaired: on the apron before the gate.
export const atGate=q=>!!q&&q.room==='city'&&Math.hypot(q.x-remont.x,q.z-remont.z)<=remont.drive
