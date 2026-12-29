// B2086: a business of one's own. Pure rules for the server (server/business.mjs), the page (business.js, business-hall.js), the
// simulation (dev/business-year.mjs) and the tests; the idea is in docs/business.md. EVERY RATE IS IN business-rates.js; staff, a good
// name, equipment and surprises, which other kinds share, are in business-staff.js and business-parts.js (B2087). Sums inside are whole cents; what moves between the till and the purse is whole euros.
// A business is one object (fresh()); settle() brings it up to now, the acts change it, both tell note(kind, cents, count) what
// went through the till. Nothing here reads a clock or draws luck by itself.
import {spots} from './business-spots.js'
import {rates,H,DAY} from './business-rates.js'
import * as Staff from './business-staff.js'
import * as Parts from './business-parts.js'
import {surprises} from './business-lines.js'
const {kits,has}=Parts

export {rates,H,DAY,kits}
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
export const fresh=(now,at=now)=>({good:rates.start,tape:0,broken:0,out:null,clock:now,seen:at,rest:false,owed:0,day:dayOf(now),rides:0,last:'',streak:0,till:rates.cash,orders:0,
  // B2087. A firm from before gets these the first time it is read, and with nobody hired and the usual price all goes on as it did.
  seed:Math.floor(at/1000)%1e6,people:[],gone:[],left:null,fame:rates.fame,kit:[],idle:0,chance:null,lastChance:'',gap:now+DAY,ended:''})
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
  for(const q of b.people)q.work=0
}
// The staff in a stretch of time: they bring the empty ones home, and whoever is good with their hands mends what is broken.
function staff(b,t,next,wet,note){
  const o=b.out,dt=next-t,pay=(k,c)=>charge(b,k,c,note)
  for(const q of b.people){
    if(!Staff.onDuty(b,q,t,b.day))continue
    const p=Staff.who(b,q),leave=p.bad==='forgets'?1:0
    if(o?.flat&&b.out){
      if(lying(b)<=leave)continue
      Staff.begin(b,q,b.day,pay);q.work+=Staff.pull(b,q,dt,wet)
      while(q.work>=rates.fetch&&lying(b)>leave){
        q.work-=rates.fetch
        for(let n=has(b,'cart')?2:1;n&&lying(b)>leave;n--){
          o.got.push(next_(b));Staff.didOne(b,q,note,pay)
          if(p.bad==='clumsy'&&q.all%rates.clumsy===0){if(o.badGood<o.good)o.badGood++;else if(o.badTape<o.tape)o.badTape++}
        }
      }
      if(!lying(b)){home(b);b.ended='staff'}
    }else if(p.good==='hands'&&b.broken&&!o?.flat&&b.till>=rates.part){
      Staff.begin(b,q,b.day,pay);q.work+=Staff.pull(b,q,dt,0)
      if(q.work>=rates.mend&&b.till>=rates.part){q.work-=rates.mend;b.broken--;b.good++;charge(b,'repair',rates.part,note);Staff.didOne(b,q,note,pay)}
    }
  }
}
const next_=b=>{for(let i=0;;i++)if(!b.out.got.includes(i))return i}
// Where one of the staff is now: {at:'street', i} by a scooter, {at:'hall', busy}, or null at home.
export function whereIs(b,q,now){
  if(!Staff.onDuty(b,q,now,dayOf(now)))return null
  const p=Staff.who(b,q),o=b.out
  if(o?.flat&&lying(b)>(p.bad==='forgets'?1:0)){
    let k=b.people.filter(r=>Staff.onDuty(b,r,now,dayOf(now))).indexOf(q);const free=[]
    for(let i=0;i<outside(b);i++)if(!o.got.includes(i))free.push(i)
    return {at:'street',i:free[Math.min(Math.max(0,k),free.length-1)]}
  }
  return {at:'hall',busy:p.good==='hands'&&b.broken>0}
}
// Up to now, in steps of five minutes at most. rainAt(t): 0..1.
export function settle(b,now,rainAt=()=>0,note=none){
  while(b.clock<now){
    if(b.rest){b.clock=now;break}
    const t=b.clock,till=b.seen+rates.rest,next=Math.min(now,t+5*60e3,Math.max(t+1,till)),dt=next-t,day=dayOf(t)
    if(day!==b.day){b.day=day;b.rides=0}
    b.owed+=rentOf(b)*dt/DAY
    if(b.owed>=100){const c=Math.floor(b.owed);b.owed-=c;charge(b,'rent',c,note)}
    if(b.people.length)Staff.feel(b,dt,t)
    Parts.forget(b,dt)
    if(!b.out&&b.good+b.tape>0){const h=Staff.hourOf(t);if(h>=8&&h<23){b.idle+=dt;while(b.idle>=H){b.idle-=H;note('idle',0,1)}}}
    const o=b.out
    if(o&&!o.flat){
      o.part+=rateAt(o.place,t,rainAt(t),o.streak)*outside(b)*dt/H
      const n=Math.max(0,Math.min(Math.floor(o.part),o.cap-o.done,permitOf(b)-b.rides))
      o.part=Math.min(1,o.part-Math.min(n,o.part))
      if(n){o.done+=n;b.rides+=n;b.till+=n*rates.ride;note('rides',n*rates.ride,n)}
      if(o.done>=o.cap){o.flat=next;o.fines=0}
    }else if(o){
      while(o.fines<rates.fines&&next>=o.flat+rates.grace+(o.fines+1)*H){o.fines++;charge(b,'fine',rates.fine*lying(b),note,lying(b))}
      if(o.fines>=rates.fines){charge(b,'tow',rates.tow*lying(b),note,lying(b));home(b);b.ended='tow'}
    }
    if(b.people.length)staff(b,t,next,rainAt(t),note)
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
    const n=b.good+b.tape,cost=n*batteryOf(b);if(!n)return no(words.none)
    if(!can(b,cost))return short(b,cost)
    // Whoever is careful looks them over first: that is a day's work, and paid as one.
    const tidy=b.people.find(q=>Staff.who(b,q).good==='neat'&&Staff.onDuty(b,q,now,b.day))
    const risk=places[place].risk*Parts.careOf(b)*(has(b,'bench')?rates.bench.risk:1)*(tidy?rates.neat:1);let badGood=0,badTape=0
    for(let i=0;i<b.good;i++)if(luck()<risk)badGood++
    for(let i=0;i<b.tape;i++)if(luck()<Math.min(.9,risk*rates.taped))badTape++
    const each=ridesOf(b);b.till-=cost;note('battery',-cost,n);b.ended=''
    if(tidy)Staff.begin(b,tidy,b.day,(k,c)=>charge(b,k,c,note))
    b.out={place,each,good:b.good,tape:b.tape,badGood,badTape,cap:n*each-(badGood+badTape)*each/2,done:0,part:0,flat:0,fines:0,got:[],streak:streakOf(b,place)}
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
    o.got.push(i)
    // With the cargo bike the nearest other one comes along.
    if(has(b,'cart')&&lying(b)){const s=spots[o.place],d=j=>Math.hypot(s[j][0]-s[i][0],s[j][1]-s[i][1]);let k=-1;for(let j=0;j<outside(b);j++)if(!o.got.includes(j)&&(k<0||d(j)<d(k)))k=j;o.got.push(k)}
    const left=lying(b);if(!left)home(b)
    return {ok:true,left,picked:i}
  },
  // The hired van brings those that are still out.
  van(b,o,now,luck,note=none){
    if(!b.out)return no(words.home)
    const n=lying(b),c=n*rates.van;if(!can(b,c))return short(b,c)
    b.till-=c;note('van',-c,n);home(b);b.ended='van';return {ok:true,n}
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
  wake(b,o,now){if(b.till<0)return no('Kassa on võlgu '+say(-b.till)+' · pane enne raha juurde');b.rest=false;b.clock=now;for(const q of b.people)q.told=0;return {ok:true}},
  ...Staff.acts,...Parts.acts,
  meet:(b,o,now,luck,note=none)=>Parts.acts.meet(b,o,now,luck,note,{tidy:b=>!b.broken&&!b.tape&&!b.out?.tape,mend(b,n){n=Math.min(n,b.broken+b.tape);const c=Math.min(n,b.broken);b.broken-=c;b.tape-=n-c;b.good+=n}})
}
export const ridesOf=b=>has(b,'big')?rates.big.rides:rates.rides
export const batteryOf=b=>Math.round(rates.battery*ridesOf(b)/rates.rides)
export const priceOfFix=(b,how)=>b.broken*(how==='tape'?rates.tape:how==='handy'?rates.handy:rates.repair)
// What closing the firm brings, whole euros: a share of the price and the orders, with the till, less what it owes.
export const worth=b=>Math.max(0,Math.floor(((rates.price*100+b.orders*rates.more)*rates.back+Parts.kitWorth(b))/100)+Math.min(0,Math.floor(b.till/100)))

// ---- What needs deciding, the most pressing first: [what, words, kind of button]. The app and the hall show the first.
export function todo(b,now){
  if(b.till<0&&b.rest)return {k:'debt',text:'Raha sai otsa ja hall on kinni. Pane kassasse '+say(-b.till)+' ja ava uuesti.'}
  if(b.rest)return {k:'rest',text:'Sind ei olnud kaua. Panin halli kinni, et üür ei jookseks.'}
  const o=b.out
  if(o?.flat){
    const left=o.flat+rates.grace-now,names=b.people.filter(q=>whereIs(b,q,now)?.at==='street').map(q=>Staff.who(b,q).first)
    if(names.length)return {k:'staff',text:names.join(' ja ')+(names.length>1?' toovad':' toob')+' tühje tõukse halli. Linnas on veel '+lying(b)+'.'}
    const lost=lying(b)===1&&b.people.find(q=>Staff.who(b,q).bad==='forgets'&&whereIs(b,q,now))
    if(lost)return {k:'fetch',text:Staff.who(b,lost).first+' unustas ühe tõuksi linna. '+(left>0?'Trahv tuleb '+spell(left)+' pärast.':'MUPO teeb iga tund trahvi!')}
    return {k:'fetch',text:(lying(b)===1?'1 tühi tõuks vedeleb linnas. ':lying(b)+' tühja tõuksi vedeleb linnas. ')+(left>0?'Trahv tuleb '+spell(left)+' pärast.':'MUPO teeb iga tund trahvi!')}
  }
  if(o)return permitDone(b)?{k:'permit',text:'Tänased lubatud sõidud on tehtud. Homme sõidetakse edasi.'}:{k:'riding',text:'Tõuksid sõidavad. Praegu pole vaja midagi teha.'}
  if(b.broken&&b.broken>=(b.good+b.tape))return {k:'fix',text:'Pool tõuksidest on katki. Paranda enne, kui välja saadad.'}
  return {k:'go',text:'Tõuksid seisavad hallis. Kuhu need lähevad?'}
}
export const spell=ms=>{const m=Math.max(1,Math.round(ms/60e3));return m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'')}

// ---- The book: a line for each kind of a day.
export const kinds={rides:'Sõidud',gift:'Ootamatused',battery:'Akud',van:'Kaubik',wage:'Palk',bonus:'Preemiad',hire:'Tööriided',repair:'Remont',tape:'Teip',rent:'Halli üür',fine:'MUPO trahv',tow:'Äraveetud tõuksid',more:'Uued tõuksid',kit:'Varustus',put:'Panid juurde',take:'Võtsid välja'}
const moved=k=>k==='put'||k==='take',once=k=>k==='more'||k==='kit'||k==='hire'
// Why a day went as it did: {profit, word, up, down}: what helped most and what cost most, as whole sentences ('' when nothing did).
// Lines without money count things: idle: hours the scooters stood in the hall by day, work: jobs the staff did.
export function dayView(lines){
  const of=k=>lines.find(l=>l.kind===k),c=k=>Math.abs(of(k)?.cents||0),n=k=>of(k)?.n||0
  const profit=lines.filter(l=>!moved(l.kind)&&!once(l.kind)).reduce((s,l)=>s+l.cents,0),rides=n('rides'),big=rates.battery*30
  if(!lines.some(l=>l.cents&&!moved(l.kind)))return {profit,word:'',up:'',down:'',why:'Sel päeval ei toimunud midagi.'}
  const most=l=>l.filter(q=>q[0]).sort((a,b)=>b[1]-a[1])[0]?.[2]||''
  const down=most([
    [!rides,1e9,'Ükski tõuks ei sõitnud, aga üür jooksis.'],
    [c('fine')+c('tow'),c('fine')*3+c('tow')*3,'Tühjad tõuksid jäid liiga kauaks linna.'],
    [n('idle')>=4,n('idle')*rates.ride*4,'Tõuksid seisid '+n('idle')+' tundi hallis.'],
    [c('wage')>0&&n('work')<rates.comfy/2,c('wage')*(1-n('work')/rates.comfy),'Palka oli palju, tööd vähe. Vaiksel päeval võib töötaja vaba olla.'],
    [c('van')>big,c('van'),'Kaubik viis '+say(c('van'))+'. Ise tuues jääks see alles.'],
    [c('repair')+c('tape')>big,c('repair')+c('tape'),'Remont viis '+say(c('repair')+c('tape'))+'. Rahulikus kohas lõhutakse vähem.']])
  const up=most([
    [rides&&!c('van')&&!n('work'),rides*rates.ride*.4,'Tõid tühjad tõuksid ise ära, see hoidis raha kokku.'],
    [n('work')>=rates.comfy/2,n('work')*rates.van*.8,'Töötajad tegid '+n('work')+' tööd sinu eest ära.'],
    [rides>=rates.permit*rates.start*.8,rides*rates.ride*.35,'Tõuksid said korralikult sõita: '+rides+' sõitu.'],
    [c('gift'),c('gift')*3,'Ootamatus lõppes hästi: '+say(c('gift'))+'.']])
  return {profit,word:profit>=rates.goodDay?'Hea päev':profit>=0?'Tavaline päev':'Halb päev',up:profit>=0||rides?up:'',down,why:profit<0||!up?down||up:up}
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
// Who turned up stands at the hall or in the district the scooters were last in, beside its last parking place.
export function chancePlace(b){
  const c=b.chance;if(!c)return null
  if(surprises[c.id].at==='hall')return {...hallAt(-2.6,3),a:hall.a+Math.PI}
  const s=spotOf(c.place,15);return s&&{x:s.x+.9,z:s.z+.9,a:.8}
}
export function turnUp(b,now,luck){const c=Parts.surprise(b,now,luck);if(c&&surprises[c.id].at==='street')c.place=b.last||'rotermann';return c}
// A place before the hall: u to the right along its wall, v out into the street.
export const hallAt=(u,v)=>({x:hall.x+u*Math.cos(hall.a)+v*Math.sin(hall.a),z:hall.z-u*Math.sin(hall.a)+v*Math.cos(hall.a)})
// Where one of the staff is to be met: in the street beside the scooter, or before the hall by the rack.
export function meetAt(b,q,now){
  const o=whereIs(b,q,now);if(!o)return null
  if(o.at==='street'){const s=spotOf(b.out.place,o.i);return {...o,x:s.x,z:s.z}}
  const k=b.people.indexOf(q);return {...o,...o.busy?hallAt(3.4+k*1.6,1.7):hallAt(-1.4+k*2.9,1.3)}
}
export const pickReach=3.2 // the prompt; the server lets two metres more
export const keyOk=k=>typeof k==='string'&&/^[\w-]{8,40}$/.test(k)
