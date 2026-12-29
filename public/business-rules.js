// B2086: a business of one's own. Pure rules for the server (server/business.mjs), the page (business.js, business-hall.js), the
// simulation (dev/business-year.mjs) and the tests; the idea is in docs/business.md. EVERY RATE IS IN `rates` AND NOWHERE ELSE:
// `scale` changes all sums at once. Sums inside are whole cents; what moves between the till and the purse is whole euros.
// A business is one object (fresh()); settle() brings it up to now, the acts change it, both tell note(kind, cents, count) what
// went through the till. Nothing here reads a clock or draws luck by itself.
import {spots} from './business-spots.js'

export const H=3600e3,DAY=24*H
const scale=1,eur=n=>Math.round(n*100*scale)
export const rates={
  price:Math.round(2400*scale),back:.3,       // euros for the firm; the share of what was paid that closing it brings
  put:1000,                                   // the owner's own euros go in up to here: the till is no hiding place for a purse
  cash:eur(50),                               // in the till of a new firm
  start:8,step:4,most:16,more:eur(600),       // scooters at first, in one order, at most; what an order costs
  ride:eur(1),rides:10,                       // what a ride brings, rides on one battery
  permit:30,                                  // rides a scooter may make in one day (Tallinn's midnight): the ceiling of a day
  battery:eur(.5),van:eur(5),                 // for each scooter: a charged battery, the hired van that brings it home
  repair:eur(6),handy:eur(3),tape:eur(1.5),   // a broken one mended by a mechanic, by oneself in the hall, held together with tape
  taped:2.5,                                  // how many times likelier a taped one breaks again
  rent:eur(30),rentMore:eur(5),               // the hall for a day; and for each order of more scooters
  grace:4*H,fine:eur(.5),fines:5,tow:eur(6),   // empty ones may lie so long; then a fine an hour for each, so many hours; then they are towed
  rest:48*H,                                  // so long without a word from the owner and the hall shuts: no more costs
  floor:eur(150),                             // the till never owes more than this
  streak:.8,streakLeast:.5,                   // customers of a district one keeps going back to
  board:4*H,up:1.5,down:.6                    // how long what goes on in town lasts, and what it does
}
// ---- Where the scooters go. rate: rides an hour for each; risk: how likely one breaks in a round; rain: what is left of the custom in the rain.
export const places={
  vanalinn:{name:'Vanalinn',x:625,z:140,rate:10,risk:.22,rain:.7,line:'Turiste jagub, akud lähevad kiiresti tühjaks ja tõuksid lendavad munakividel.'},
  rotermann:{name:'Rotermann',x:1231,z:-73,rate:5,risk:.14,rain:.8,line:'Kontorirahvas sõidab lõunale ja tagasi.'},
  telliskivi:{name:'Telliskivi',x:-330,z:-133,rate:2.5,risk:.09,rain:.8,line:'Rahulik tempo, vahel jääb tõuks kohvikusse istuma.'},
  noblessner:{name:'Noblessner',x:-261,z:-1550,rate:1,risk:.05,rain:.4,line:'Mõnus mereäär: akud kestavad kaua. Vihmaga sõitjaid pole.'}
}
export const placeKeys=Object.keys(places)
export const isPlace=k=>typeof k==='string'&&Object.hasOwn(places,k)
// What goes on in town, the same for everybody: a new line every rates.board.
const news=[
  ['vanalinn',1,'Kruiisilaev on sadamas ja vanalinn on rahvast täis.'],['telliskivi',1,'Telliskivis on tänavatoidu päev.'],['noblessner',1,'Noblessneris on purjeregatt.'],
  ['rotermann',1,'Rotermannis on allahindlus ja kõigil on kiire.'],['vanalinn',0,'Vanalinnas käib paraad. Tõuksiga läbi ei pääse.'],['rotermann',0,'Rotermannis on tänav üles kaevatud.'],
  ['telliskivi',0,'Telliskivis on bussid täna tasuta.'],['noblessner',0,'Noblessneris puhub torm mere poolt.'],['telliskivi',1,'Telliskivis on kirbuturg.'],['noblessner',1,'Noblessneris on kontsert kai peal.']]
export function boardAt(now){
  const n=Math.floor(now/rates.board),[place,up,text]=news[(((n*7+Math.floor(n/news.length)*3)%news.length)+news.length)%news.length]
  return {place,up:!!up,text,until:(n+1)*rates.board}
}
export const streakOf=(b,place)=>b.last===place?Math.max(rates.streakLeast,rates.streak**b.streak):1
// Rides an hour of one scooter in this district now. rain 0..1.
export function rateAt(place,now,rain=0,streak=1){
  const q=places[place],o=boardAt(now)
  return q.rate*streak*(o.place===place?o.up?rates.up:rates.down:1)*(1-rain*(1-q.rain))
}
export const pace=r=>r>=8?'väga elav':r>=4?'elav':r>=2?'rahulik':'vaikne'
export const riskWord=r=>r>=.2?'lõhub palju':r>=.1?'lõhub vahel':'lõhub harva'

const tallinn=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Tallinn',year:'numeric',month:'2-digit',day:'2-digit'}),known=new Map()
// The day in Tallinn, 'yyyy-mm-dd'; kept for each hour, as formatting is slow and a year is simulated in the tests.
export function dayOf(now){
  const h=Math.floor(now/H);let d=known.get(h)
  if(!d){if(known.size>200)known.clear();known.set(h,d=tallinn.format(now))}
  return d
}

// ---- The firm. good, tape, broken: scooters in the hall; out: the round in town: {place, good, tape, badGood, badTape, cap, done, part, flat, got}
export const fresh=(now,at=now)=>({good:rates.start,tape:0,broken:0,out:null,clock:now,seen:at,rest:false,owed:0,day:dayOf(now),rides:0,last:'',streak:0,till:rates.cash,orders:0})
export const fleet=b=>b.good+b.tape+b.broken+(b.out?b.out.good+b.out.tape:0)
export const outside=b=>b.out?b.out.good+b.out.tape:0
export const lying=b=>b.out?outside(b)-b.out.got.length:0 // not yet picked up
export const permitOf=b=>fleet(b)*rates.permit
export const rentOf=b=>rates.rent+b.orders*rates.rentMore
const none=()=>{}
// A cost that cannot be refused: down to the floor and no further.
function charge(b,kind,cents,note,n=1){
  const c=Math.max(0,Math.min(cents,b.till+rates.floor));if(!c)return 0
  b.till-=c;note(kind,-c,n);return c
}
// The round is over: what broke is broken, the rest is ready for new batteries.
function home(b){
  const o=b.out;if(!o)return
  b.good+=o.good-o.badGood;b.tape+=o.tape-o.badTape;b.broken+=o.badGood+o.badTape;b.out=null
}
// Up to now, in steps of five minutes at most. rainAt(t): 0..1.
export function settle(b,now,rainAt=()=>0,note=none){
  while(b.clock<now){
    if(b.rest){b.clock=now;break}
    const t=b.clock,till=b.seen+rates.rest,next=Math.min(now,t+5*60e3,Math.max(t+1,till)),dt=next-t,day=dayOf(t)
    if(day!==b.day){b.day=day;b.rides=0}
    b.owed+=rentOf(b)*dt/DAY
    if(b.owed>=100){const c=Math.floor(b.owed);b.owed-=c;charge(b,'rent',c,note)}
    const o=b.out
    if(o&&!o.flat){
      o.part+=rateAt(o.place,t,rainAt(t),o.streak)*outside(b)*dt/H
      const n=Math.max(0,Math.min(Math.floor(o.part),o.cap-o.done,permitOf(b)-b.rides))
      o.part=Math.min(1,o.part-Math.min(n,o.part))
      if(n){o.done+=n;b.rides+=n;b.till+=n*rates.ride;note('rides',n*rates.ride,n)}
      if(o.done>=o.cap){o.flat=next;o.fines=0}
    }else if(o){
      while(o.fines<rates.fines&&next>=o.flat+rates.grace+(o.fines+1)*H){o.fines++;charge(b,'fine',rates.fine*lying(b),note,lying(b))}
      if(o.fines>=rates.fines){charge(b,'tow',rates.tow*lying(b),note,lying(b));home(b)}
    }
    b.clock=next
    if(next>=till){if(b.out){charge(b,'van',rates.van*lying(b),note,lying(b));home(b)}b.rest=true;b.owed=0}
  }
  const day=dayOf(now);if(day!==b.day&&now>=b.clock){b.day=day;b.rides=0}
  return b
}
// About when the batteries are empty at the present pace; 0 when they are, or when the day's permit ends before.
export function emptyAt(b,now,rain=0){
  const o=b.out;if(!o||o.flat)return 0
  if(permitOf(b)-b.rides<o.cap-o.done)return 0
  return now+(o.cap-o.done)/Math.max(.01,rateAt(o.place,now,rain,o.streak)*outside(b))*H
}
export const permitDone=b=>!!b.out&&!b.out.flat&&b.rides>=permitOf(b)

// ---- What the owner does. Each gives {error} or {ok, …}; b is settled already and changes only when it went well.
const no=error=>({error}),can=(b,c)=>b.till>=c
export const say=c=>{const n=Math.round(c)/100;return '€'+(Number.isInteger(n)?n:n.toFixed(2).replace('.',','))}
const short=(b,c)=>no('Kassas ei jätku raha · vaja '+say(c)+', kassas '+say(b.till))
const words={out:'Tõuksid on alles linnas',home:'Tõuksid on hallis',rest:'Hall on kinni · ava see enne',place:'Sellist linnaosa ei ole',none:'Sõidukorras tõukse ei ole'}
export const acts={
  // Out to a district with full batteries. luck(): 0..1, drawn for each scooter once.
  go(b,{place},now,luck,note=none){
    if(b.rest)return no(words.rest)
    if(!isPlace(place))return no(words.place)
    if(b.out)return no(words.out)
    const n=b.good+b.tape,cost=n*rates.battery;if(!n)return no(words.none)
    if(!can(b,cost))return short(b,cost)
    const risk=places[place].risk;let badGood=0,badTape=0
    for(let i=0;i<b.good;i++)if(luck()<risk)badGood++
    for(let i=0;i<b.tape;i++)if(luck()<Math.min(.9,risk*rates.taped))badTape++
    b.till-=cost;note('battery',-cost,n)
    b.out={place,good:b.good,tape:b.tape,badGood,badTape,cap:n*rates.rides-(badGood+badTape)*rates.rides/2,done:0,part:0,flat:0,fines:0,got:[],streak:streakOf(b,place)}
    b.streak=b.last===place?b.streak+1:1;b.last=place;b.good=b.tape=0
    return {ok:true}
  },
  // The end of the round before the batteries are empty: then they can be fetched.
  end(b,o,now){
    if(!b.out)return no(words.home)
    if(b.out.flat)return {ok:true}
    b.out.flat=now;return {ok:true}
  },
  // One fetched by the owner, standing beside it (the server looks where they stand).
  pick(b,{i},now){
    const o=b.out;if(!o)return no(words.home)
    if(!o.flat)return no('See sõidab veel. Lõpeta ring äpis, kui tahad varem.')
    if(!Number.isInteger(i)||i<0||i>=outside(b))return no(words.none)
    if(o.got.includes(i))return {ok:true,left:lying(b)}
    o.got.push(i);const left=lying(b);if(!left)home(b)
    return {ok:true,left,picked:i}
  },
  // The hired van brings those that are still out.
  van(b,o,now,luck,note=none){
    if(!b.out)return no(words.home)
    const n=lying(b),c=n*rates.van;if(!can(b,c))return short(b,c)
    b.till-=c;note('van',-c,n);home(b);return {ok:true,n}
  },
  // All that are broken: how 'tape', 'repair', or 'handy' in the hall itself (the server looks where the owner is).
  fix(b,{how},now,luck,note=none){
    const each=how==='tape'?rates.tape:how==='repair'?rates.repair:how==='handy'?rates.handy:0,n=b.broken
    if(!each)return no('?')
    if(!n)return no('Katkisi tõukse hallis ei ole')
    if(!can(b,each*n))return short(b,each*n)
    b.till-=each*n;note(how==='tape'?'tape':'repair',-each*n,n);b.broken=0;b[how==='tape'?'tape':'good']+=n
    return {ok:true,n}
  },
  more(b,o,now,luck,note=none){
    if(b.rest)return no(words.rest)
    if(fleet(b)+rates.step>rates.most)return no('Halli mahub '+rates.most+' tõuksi')
    if(!can(b,rates.more))return short(b,rates.more)
    b.till-=rates.more;note('more',-rates.more,rates.step);b.good+=rates.step;b.orders++;return {ok:true}
  },
  // After a rest, or with the debt paid.
  wake(b,o,now){if(b.till<0)return no('Kassa on võlgu '+say(-b.till)+' · pane enne raha juurde');b.rest=false;b.clock=now;return {ok:true}}
}
export const priceOfFix=(b,how)=>b.broken*(how==='tape'?rates.tape:how==='handy'?rates.handy:rates.repair)
// What closing the firm brings, whole euros: a share of the price and the orders, with the till, less what it owes.
export const worth=b=>Math.max(0,Math.floor((rates.price*100+b.orders*rates.more)*rates.back/100)+Math.min(0,Math.floor(b.till/100)))

// ---- What needs deciding, the most pressing first: [what, words, kind of button]. The app and the hall show the first.
export function todo(b,now){
  if(b.till<0&&b.rest)return {k:'debt',text:'Raha sai otsa ja hall on kinni. Pane kassasse '+say(-b.till)+' ja ava uuesti.'}
  if(b.rest)return {k:'rest',text:'Sind ei olnud kaua. Panin halli kinni, et üür ei jookseks.'}
  const o=b.out
  if(o?.flat){
    const left=o.flat+rates.grace-now
    return {k:'fetch',text:(lying(b)===1?'1 tühi tõuks vedeleb linnas. ':lying(b)+' tühja tõuksi vedeleb linnas. ')+(left>0?'Trahv tuleb '+spell(left)+' pärast.':'MUPO teeb iga tund trahvi!')}
  }
  if(o)return permitDone(b)?{k:'permit',text:'Tänased lubatud sõidud on tehtud. Homme sõidetakse edasi.'}:{k:'riding',text:'Tõuksid sõidavad. Praegu pole vaja midagi teha.'}
  if(b.broken&&b.broken>=(b.good+b.tape))return {k:'fix',text:'Pool tõuksidest on katki. Paranda enne, kui välja saadad.'}
  return {k:'go',text:'Tõuksid seisavad hallis. Kuhu need lähevad?'}
}
export const spell=ms=>{const m=Math.max(1,Math.round(ms/60e3));return m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'')}

// ---- The book: a line for each kind of a day.
export const kinds={rides:'Sõidud',battery:'Akud',van:'Kaubik',repair:'Remont',tape:'Teip',rent:'Halli üür',fine:'MUPO trahv',tow:'Äraveetud tõuksid',more:'Uued tõuksid',put:'Panid juurde',take:'Võtsid välja'}
const moved=k=>k==='put'||k==='take'
export function dayView(lines){
  const own=lines.filter(l=>!moved(l.kind)),profit=own.filter(l=>l.kind!=='more').reduce((s,l)=>s+l.cents,0),bad=own.filter(l=>l.cents<0&&l.kind!=='more').sort((a,b)=>a.cents-b.cents)[0]
  const why=!own.length?'Sel päeval ei toimunud midagi.':!own.some(l=>l.kind==='rides')?'Ükski tõuks ei sõitnud, aga üür jooksis.':own.some(l=>l.kind==='fine'||l.kind==='tow')?'Tühjad tõuksid jäid liiga kauaks linna.':
    profit<0?'Kõige rohkem võttis '+kinds[bad.kind].toLowerCase()+'.':bad?'Suurim kulu: '+kinds[bad.kind].toLowerCase()+'.':''
  return {profit,why}
}

// ---- Names: cleaned as the other names players write (crew-rules.js crewName); colours and signs are the gangs' ones.
export const nameMost=20
export function firmName(s){
  if(typeof s!=='string')return ''
  const t=[...s.normalize('NFC').replace(/\p{C}/gu,'').replace(/\s+/g,' ').trim()].slice(0,nameMost).join('').trim()
  return /^[\p{L}\p{N} '.!&-]{3,20}$/u.test(t)&&/\p{L}/u.test(t)?t:''
}

// ---- The hall: a real metal hall by Põhja puiestee. x, z: the spot before the door, 1.1 m off the wall; a: out to the street.
export const hall={name:'Tõuksihall',x:513.5,z:-631.9,a:1.1821,street:'Põhja puiestee',reach:9}
export const atHall=q=>!!q&&q.room==='city'&&Math.hypot(q.x-hall.x,q.z-hall.z)<=hall.reach
export const spotOf=(place,i)=>{const s=spots[place]?.[i];return s?{x:s[0],z:s[1]}:null}
export const pickReach=3.2 // the prompt; the server lets two metres more
export const keyOk=k=>typeof k==='string'&&/^[\w-]{8,40}$/.test(k)
