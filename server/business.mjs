// B2086: businesses of the players' own (public/business-rules.js, docs/business.md), kept per identity in the graffiti database
// file beside the purse, whose connection and transaction this store shares: the till, what was bought or fetched, the line in the
// book and the euros of the purse are one write, or none of it happens. Every act carries the page's own mark (key), kept with it
// in the same write, so a message that comes twice counts once. What happened since the last look (rides, rent, fines) is worked
// out from the clock when somebody looks or acts, so a restart loses nothing. What a till brings its owner is an earning under the
// caps of earn-rules.js; only euros the owner put in come back without them. A release from before does not know the tables.
import {migrate} from './migrate.mjs'
import * as Rent from '../public/business-rules.js'
import * as Yard from '../public/yard-rules.js'
import * as Cafe from '../public/cafe-rules.js'
import * as Bar from '../public/bar-rules.js'
import * as Repair from '../public/repair-rules.js'
import * as Plough from '../public/plough-rules.js'
import * as Waste from '../public/waste-firm-rules.js'
import * as Haul from '../public/haul-firm-rules.js'
import {validColour,validSign} from '../public/crew-rules.js'

const {rates,firmName,keyOk,dayOf,DAY}=Rent
const keepDays=35,shown=14,near=(p,q,r)=>p?.room==='city'&&!!q&&Math.hypot(p.x-q.x,p.z-q.z)<=r
const no=error=>({error}),wait='Oota, ühendus alles käib'
const stop=error=>Object.assign(Error(error),{said:error}) // undoes the whole write and tells the player why

// ---- The kinds of business (B2091). id: the row in the tables; at(p): may one buy it where p stands; spot(): why an act is not possible from there;
// hide(b): what a page may see of the state; front(b): what anybody may see; carry(b, was): what stays used when one closed is bought again; again(b, ms): a test's clock.
const people=b=>b.people.map(q=>({n:q.n,off:q.off,mood:rates.mood}))
const rent={id:'touksirent',...Rent,price:()=>rates.price,at:Rent.atHall,where:'Osta Tõuksihalli ukse juures',mayClose:b=>b.out?'Too tõuksid enne linnast ära':'',
  spot(k,o,b,p,now){
    if(k==='pick'){const s=b.out&&Rent.spotOf(b.out.place,o?.i);if(!s||p?.room!=='city'||Math.hypot(p.x-s.x,p.z-s.z)>Rent.pickReach+2)return 'Mine tõuksi juurde'}
    if(k==='fix'&&o?.how==='handy'&&!Rent.atHall(p))return 'Ise saad parandada Tõuksihallis'
    if(k==='praise'){const q=b.people.find(q=>q.n===o?.n);if(q&&!Rent.atHall(p)&&!near(p,Rent.meetAt(b,q,now),6))return 'Mine tema juurde'}
    if(k==='meet'&&o?.way!=='far'&&!near(p,Rent.chancePlace(b),7))return 'Mine tema juurde'
    return ''
  },
  // What will break is not told before the round is over.
  hide(b){if(!b.out)return b;const {badGood,badTape,part,...o}=b.out;void badGood;void badTape;void part;return {...b,out:{...o,cap:(o.good+o.tape)*(o.each||rates.rides)}}},
  front:b=>({good:b.good,tape:b.tape,broken:b.broken,kit:b.kit,seed:b.seed,people:people(b),rest:b.rest}),
  // Closed and bought again on one day: the day's rides, and the district one always goes to, stay used.
  carry(b,q){b.last=q.last||'';b.streak=q.streak||0;if(q.day===b.day)b.rides=q.rides||0},
  snap:b=>({flat:!!b.out?.flat,out:!!b.out,rest:b.rest}),
  newsOf:(was,b)=>b.rest&&!was.rest?'rest':was.out&&!b.out?b.ended==='staff'?'home':'tow':b.out?.flat&&!was.flat?'flat':'',
  hurry(b,ms){if(b.out?.flat)b.out.flat-=ms}}
const yard={...Yard,price:()=>Yard.R.price,at:Yard.atPlace,where:'Osta tehase ukse juures',
  spot(k,o,b,p){
    const inside=p?.room===Yard.room
    if(k==='weld'&&!inside)return 'Keevitada saad hallis'
    if(k==='launch'&&!Yard.onQuay(p))return 'Tule tehasesse või kaile'
    if((k==='praise'||k==='meet'&&o?.way!=='far')&&!inside)return 'Mine tema juurde'
    return ''
  },
  hide:Yard.blind,front:b=>({kit:b.kit,seed:b.seed,people:people(b),rest:b.rest,built:b.built,ship:Yard.blind(b).ship&&(({client,model,stage,done,ready,extra,steel,motor,check,need})=>({client,model,stage,done,ready,extra,need,check:!!check,steel:steel&&{here:steel.here},motor:motor&&{here:motor.here,from:motor.from}}))(b.ship)}),
  // The orders seen today stay taken, the fame and the drawn luck too.
  carry(b,q){b.taken=q.taken||[];b.seed=q.seed??b.seed;b.fame=Math.min(b.fame,q.fame??b.fame);b.welds=q.welds||0;b.weldDay=q.weldDay||''},
  hurry(b,ms){const s=b.ship;if(!s)return;s.due-=ms;s.at-=ms;if(s.check)s.check-=ms;for(const k of ['steel','motor'])if(s[k]&&!s[k].here)s[k].at-=ms}}
// B2088: the café. Who bought what there stays between the owner's state and the server; the page gets the count alone.
const cafe={...Cafe,price:()=>Cafe.R.price,at:Cafe.atPlace,where:'Osta kohviku ukse juures',
  spot(k,o,b,p){
    const inside=p?.room===Cafe.room
    if(k==='serve'&&!inside)return 'Mine leti taha'
    if((k==='praise'||k==='meet'&&o?.way!=='far')&&!inside)return 'Mine tema juurde'
    return ''
  },
  hide:Cafe.blind,front:Cafe.seen,
  // The same day goes on: customers served by hand, guests, the baker's visit; the regulars and the name stay as they were at best.
  carry(b,q){b.fame=Math.min(b.fame,q.fame??b.fame);if(q.day===b.day){b.shifts=q.shifts||0;b.guests=q.guests||b.guests;b.baked=q.baked||''}},
  hurry(b,ms){b.lastShift-=ms;for(const q of b.coming)q[2]-=ms}}
// B2213: the bar.
const bar={...Bar,price:()=>Bar.R.price,at:Bar.atPlace,where:'Osta baari ukse juures',
  spot(k,o,b,p){
    const inside=p?.room===Bar.room
    if(k==='intro'&&!inside)return 'Mine lavale'
    if((k==='praise'||k==='meet'&&o?.way!=='far')&&!inside)return 'Mine tema juurde'
    return ''
  },
  hide:Bar.blind,front:Bar.seen,
  // The same evening goes on: what was paid, opened and gone wrong is not to be had twice; what people are tired of stays.
  carry(b,q){b.fame=Math.min(b.fame,q.fame??b.fame);b.seed=q.seed??b.seed;b.tired={...b.tired,...q.tired};if(q.day===b.day||q.day===dayOf(b.clock)){b.day=q.day;b.guests=q.guests||b.guests;b.opened=q.opened||'';b.slot=q.slot||0;b.cross=q.cross||0}},
  hurry(){}}

// B2232: the car workshop. What is wrong with a car, what will come back and whom the police seek stay here (Repair.blind).
const remont={...Repair,price:()=>Repair.R.price,at:Repair.atPlace,where:'Osta töökoja ukse juures',
  spot(k,o,b,p){
    const inside=p?.room===Repair.room
    if(['check','think','begin','hand','hear'].includes(k)&&!inside)return 'Mine auto juurde'
    if((k==='praise'||k==='meet'&&o?.way!=='far')&&!inside)return 'Mine tema juurde'
    return ''
  },
  hide:Repair.blind,front:Repair.seen,guestAt:Repair.atGate,
  hurry(b,ms){for(const c of b.cars){c.at-=ms;if(c.until)c.until-=ms;if(c.due)c.due-=ms;if(c.mine)c.mine-=ms}for(const q of b.back)q.at-=ms;for(const q of b.coming)q[2]-=ms;if(b.visit)b.visit.at-=ms;b.slot-=Math.floor(ms/36e5)}}
// B2106: the clearing firm. may: what the shovel has taught (server/lumi.mjs) comes first.
const sahk={...Plough,price:()=>Plough.R.price,at:()=>true,where:'',may:q=>Plough.mayFound(q)?'':'Enne labidaga: '+Plough.skillWord(q).toLowerCase(),
  spot(k,o,b,p,now){
    if(k==='drive'&&!Plough.atPlace(p))return 'Masin seisab sinu õues'
    if(k==='praise'){const q=b.people.find(q=>q.n===o?.n);if(q&&!near(p,Plough.meetAt(b,q,now),Plough.meetReach))return 'Mine tema juurde'}
    if(k==='meet'&&o?.way!=='far'&&!near(p,Plough.chancePlace(b),Plough.meetReach))return 'Mine kohale'
    return ''
  },
  hide:Plough.blind,front:Plough.seen,visits:true,
  // What was given up or lost stays so for its days, what fell today has fallen, the name is never better for it.
  carry(b,q){b.fame=Math.min(b.fame,q.fame??b.fame);b.seed=q.seed??b.seed;b.slips=q.slips||0;b.fell=q.fell||0;b.after={...q.after};for(const d of q.deals||[])b.after[d.p]=Math.max(b.after[d.p]||0,Plough.dayNumber(q.day)+Plough.R.again)},
  hurry(b,ms){for(const j of b.jobs){j.at-=ms;j.due-=ms}for(const m of b.machines)if(m.down)m.down-=ms;if(b.mine)b.mine.at-=ms;for(const q of b.people)if(q.eat)q.eat-=ms}}

// B2108: the waste firm. may: rounds for Kolm Kotti (server/waste.mjs) come first.
const jaatmed={...Waste,price:()=>Waste.R.price,at:()=>true,where:'',may:q=>Waste.mayFound(q)?'':'Enne Kolm Koti autoga: '+Waste.skillWord(q),
  spot(k,o,b,p,now){
    if(k==='talk'&&!Waste.atCustomer(p,o?.p))return 'Mine kliendi kastide juurde'
    if(k==='praise'){const q=b.people.find(q=>q.n===o?.n);if(q&&!near(p,Waste.meetAt(b,q,now),Waste.meetReach))return 'Mine tema juurde'}
    if(k==='meet'&&o?.way!=='far'&&!near(p,Waste.chancePlace(b),Waste.meetReach))return 'Mine kohale'
    return ''
  },
  hide:Waste.blind,front:Waste.seen,visits:true,
  carry(b,q){b.fame=Math.min(b.fame,q.fame??b.fame);b.seed=q.seed??b.seed;b.slips=q.slips||0;b.nr=q.nr||1;b.after={...q.after};for(const d of q.deals||[])b.after[d.p]=Math.max(b.after[d.p]||0,Waste.dayNumber(q.day)+Waste.R.again)},
  // bid: Kolm Kotti bids under this customer's contract now.
  hurry(b,ms,bid){const days=Math.round(ms/DAY),q=b.deals.find(d=>d.p===bid);if(q)q.bid={until:b.clock+ms+Waste.R.bid.stands,at:b.clock+ms};for(const r of b.rounds){r.at-=ms;if(r.ts)r.ts=r.ts.map(t=>t-ms)}for(const l of b.lorries)if(l.down)l.down-=ms;for(const d of b.deals){d.due-=days;if(d.bid)d.bid.until-=ms}}}

// B2115: the haulage firm. may: what driving for the forwarding firm (server/haul.mjs) has taught comes first.
const veod={...Haul,price:()=>Haul.R.price,at:()=>true,where:'',may:q=>Haul.mayFound(q)?'':'Enne võõra rekkaga: '+Haul.skillWord(q),
  spot(k,o,b,p,now){
    if(k==='praise'){const q=b.people.find(q=>q.n===o?.n);if(q&&!near(p,Haul.meetAt(b,q,now),Haul.meetReach))return 'Mine tema juurde'}
    if(k==='meet'&&o?.way!=='far'&&!near(p,Haul.chancePlace(b),Haul.meetReach))return 'Mine garaaži'
    return ''
  },
  hide:Haul.blind,front:Haul.seen,visits:true,
  carry(b,q){b.fame=Math.min(b.fame,q.fame??b.fame);b.seed=q.seed??b.seed;b.slips=q.slips||0;b.nr=q.nr||1;b.after={...q.after};for(const d of q.deals||[])b.after[d.p]=Math.max(b.after[d.p]||0,Haul.dayNumber(q.day)+Haul.R.again)},
  hurry(b,ms){for(const r of b.trips){r.at-=ms;r.ts=r.ts.map(t=>t-ms)}for(const l of b.lorries)if(l.down)l.down-=ms}}

// The rental's store, with that of the yard as .yard, of the café as .cafe, of the bar as .baar, of the clearing firm as .sahk, of the car workshop as .remont, of the haulage firm as .veod and of the waste firm as .jaatmed: one database, one set of statements.
export function businessStore(money,{rain=()=>0,luck=Math.random,season=null,skill=null,town=null,heard=null}={}){
  const db=money.db
  // B2232: what the town hears of a firm (fame-rules.js): said once the write is done, and not at all when it was undone.
  let said=[]
  let closed=null // B2255: what is told when a firm closes, in the same write (server/goods.mjs takes back its goods)
  const tx=fn=>{said=[];const out=money.batch(fn),all=said;said=[];if(heard)for(const [who,deed] of all)heard(who,deed);return out}
  migrate(db,'business',[`
    CREATE TABLE business(who TEXT NOT NULL, id TEXT NOT NULL, name TEXT NOT NULL, colour INTEGER NOT NULL, sign TEXT NOT NULL, till INTEGER NOT NULL,
      own INTEGER NOT NULL, made INTEGER NOT NULL, seen INTEGER NOT NULL, closed INTEGER, state TEXT NOT NULL, PRIMARY KEY(who,id));
    CREATE TABLE business_book(who TEXT NOT NULL, id TEXT NOT NULL, day TEXT NOT NULL, kind TEXT NOT NULL, cents INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(who,id,day,kind));
    CREATE TABLE business_done(who TEXT NOT NULL, key TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,key))`])
  const S={
    row:db.prepare('SELECT * FROM business WHERE who=? AND id=?'),
    add:db.prepare('INSERT INTO business(who,id,name,colour,sign,till,own,made,seen,closed,state) VALUES (?,?,?,?,?,?,0,?,?,NULL,?) ON CONFLICT(who,id) DO UPDATE SET name=excluded.name,colour=excluded.colour,sign=excluded.sign,till=excluded.till,own=0,made=excluded.made,seen=excluded.seen,closed=NULL,state=excluded.state'),
    save:db.prepare('UPDATE business SET till=?,own=?,seen=?,state=? WHERE who=? AND id=?'),
    look:db.prepare('UPDATE business SET name=?,colour=?,sign=? WHERE who=? AND id=?'),
    close:db.prepare('UPDATE business SET closed=? WHERE who=? AND id=?'),
    note:db.prepare('INSERT INTO business_book(who,id,day,kind,cents,n) VALUES (?,?,?,?,?,?) ON CONFLICT(who,id,day,kind) DO UPDATE SET cents=cents+excluded.cents,n=n+excluded.n'),
    book:db.prepare('SELECT day,kind,cents,n FROM business_book WHERE who=? AND id=? AND day>=? ORDER BY day DESC'),
    done:db.prepare('SELECT 1 n FROM business_done WHERE who=? AND key=?'),mark:db.prepare('INSERT INTO business_done(who,key,at) VALUES (?,?,?)'),
    list:db.prepare('SELECT name,colour,sign FROM business WHERE id=? AND closed IS NULL ORDER BY seen DESC LIMIT 6'),last:db.prepare('SELECT who FROM business WHERE id=? AND closed IS NULL ORDER BY seen DESC LIMIT 1'),
    shops:db.prepare('SELECT rowid k,who,name,colour,sign FROM business WHERE id=? AND closed IS NULL ORDER BY seen DESC LIMIT 12'),byRow:db.prepare('SELECT rowid k,who,name FROM business WHERE rowid=? AND id=? AND closed IS NULL'),mine:db.prepare('SELECT rowid k FROM business WHERE who=? AND id=? AND closed IS NULL'),others:db.prepare('SELECT COUNT(*) n FROM business WHERE who=? AND id<>? AND closed IS NULL'),
    oldBook:db.prepare('DELETE FROM business_book WHERE day<?'),oldDone:db.prepare('DELETE FROM business_done WHERE at<?')
  }
  const stores={yard:kindStore(yard),cafe:kindStore(cafe),baar:kindStore(bar),sahk:kindStore(sahk),remont:kindStore(remont),jaatmed:kindStore(jaatmed),veod:kindStore(veod)},own=kindStore(rent)
  return {...own,...stores,
    onClose(fn){closed=fn},
    // B2227: the firms of one's own, [{id, name, sum: what closing it would bring now}].
    // B2254: their rents for a day and a night, taken from the tills: [{id, name, cents}].
    dues:(who,now)=>Object.entries({rent:own,...stores}).map(([id,s])=>({id,...s.due(who,now)})).filter(q=>q.name),
    worth:(who,now)=>Object.entries({rent:own,...stores}).map(([id,s])=>({id,...s.closing(who,now)})).filter(q=>q.name),
    prune(now){S.oldBook.run(dayOf(now-keepDays*DAY));S.oldDone.run(now-3*DAY)}}

  function kindStore(K){
  const {id:ID,fresh,settle,acts,worth}=K
  function load(who){
    const r=S.row.get(who,ID);if(!r||r.closed)return null
    const b={...fresh(r.made),...JSON.parse(r.state),till:r.till,seen:r.seen}
    if('others' in b)b.others=S.others.get(who,ID).n // B2232: how many other firms the owner has to look after, what the town thinks of them
    if('town' in b)b.town=town?.(who)||null
    return {r,b}
  }
  // Up to now, with the lines of the book by the day they belong to.
  function forward(who,b,now,write,to){
    to??=write?(k,c,n)=>{S.note.run(who,ID,b.day,k,c,n);if(K.deeds?.[k])said.push([who,K.deeds[k]])}:()=>{}
    settle(b,now,rain,to,season);return to
  }
  const save=(who,r,b,own=r.own)=>{const {till,seen,...state}=b;S.save.run(till,own,seen,JSON.stringify(state),who,ID)}
  function view(who,now){
    const h=load(who);if(!h)return null
    const {r,b}=h,book=S.book.all(who,ID,dayOf(now-shown*DAY))
    // What is not written yet stands in the book as it will.
    forward(who,b,now,false,(kind,cents,n)=>{const l=book.find(l=>l.day===b.day&&l.kind===kind);if(l){l.cents+=cents;l.n+=n}else book.push({day:b.day,kind,cents,n})})
    return {name:r.name,colour:r.colour,sign:r.sign,made:r.made,...K.hide(b),worth:worth(b),rain:rain(now),book:book.sort((a,b)=>a.day<b.day?1:-1)}
  }
  const closing=b=>K.closing?K.closing(b):worth(b)+Math.max(0,Math.floor(b.till/100))
  return {
    closing(who,now){const h=load(who);if(!h)return null;forward(who,h.b,now,false);return {name:h.r.name,sum:closing(h.b)}},
    due(who,now){const h=load(who);if(!h)return null;forward(who,h.b,now,false);return {name:h.r.name,cents:K.rentOf?K.rentOf(h.b):K.R.rent*(h.b.garages?.length||1)}},
    rowOf:who=>S.mine.get(who,ID)?.k||0,
    // B2106: something the server itself does with a firm, in one write: fn(b, note) gives what comes of it, null or {error} leaves all as it was.
    does(who,fn,now){
      try{return tx(()=>{
        const h=load(who);if(!h)return null
        const note=forward(who,h.b,now,true),out=fn(h.b,note);if(!out||out.error)throw stop(out?.error||'?')
        save(who,h.r,h.b);return out
      })}catch(e){if(e.said)return e.said==='?'?null:no(e.said);throw e}
    },
    view,has:who=>!!load(who),list:()=>S.list.all(ID),
    // What anybody may see of a firm from the street: the sign, the rack, the equipment and who works there. whos: the first who has one.
    front(whos,now){
      for(const who of whos){
        const h=load(who);if(!h)continue
        const {r,b}=h;forward(who,b,now,false)
        return {name:r.name,colour:r.colour,sign:r.sign,...K.front(b)}
      }
      return null
    },
    last:()=>S.last.all(ID).map(r=>r.who),
    // B2088: the places one may walk into: k is what the page calls one by, never whose it is; mine: that of who.
    shops:who=>S.shops.all(ID).map(({who:w,...r})=>w===who?{...r,mine:true}:r),
    ownerOf:k=>Number.isSafeInteger(k)&&S.byRow.get(k,ID)?.who||'',
    // Another player buys something at a firm: their purse, the owner's till, shelf and book in one transaction, the owner in the game or not.
    // o: {of: the firm's k, g, price (whole euros, what the page showed), card}.
    guest(buyer,p,o,key,now){
      if(!buyer||!keyOk(key)||!K.guest)return no(wait)
      if(S.done.get(buyer,key))return {again:true}
      if(K.guestAt?!K.guestAt(p):p?.room!==K.room)return no(K.guestAt?'Too auto värava ette':'Tule leti juurde')
      try{return tx(()=>{
        const who=this.ownerOf(o?.of);if(!who)return no(K.gone)
        if(who===buyer)return no(K.mine)
        const {r,b}=load(who),note=forward(who,b,now,true),out=K.guest(b,buyer,o,now,note)
        if(out.error)throw stop(out.error)
        const st=money.adjust(buyer,-out.price,now,o.card===true?'bank':'cash','card','guest');if(!st)throw stop((o.card===true?'Kontol ei jätku raha':'Raha ei jätku')+' · vaja €'+out.price)
        save(who,r,b);S.mark.run(buyer,key,now);return {ok:true,did:'eat',money:st,owner:who,price:out.price}
      })}catch(e){if(e.said)return no(e.said);throw e}
    },
    // Somebody may turn up at the owner's: the page says that their hands are free. True when somebody has.
    ready(who,now){
      const h=load(who);if(!h||h.b.rest||now<h.b.gap)return false
      return tx(()=>{const {r,b}=load(who);forward(who,b,now,true);const c=K.turnUp(b,now,luck);save(who,r,b);return !!c})
    },
    // The owner has opened the app: a word from them too, where the kind asks for it (a rented machine goes back when none comes). Written
    // at most every ten minutes; what has shut by then stays shut.
    visit(who,now){
      const h=load(who);if(!K.visits||!h||h.b.rest||now-h.b.seen<600e3)return
      tx(()=>{const {r,b}=load(who);forward(who,b,now,true);if(!b.rest)b.seen=now;save(who,r,b)})
    },
    // The firm itself, at the hall. price: what the page showed. place: 'bank' by card.
    buy(who,p,o,key,now){
      if(!who||!keyOk(key))return no(wait)
      if(S.done.get(who,key))return {again:true}
      const name=firmName(o?.name)
      if(!name)return no('Nimi: 3–20 tähte või numbrit')
      if(!validColour(o.colour)||!validSign(o.sign))return no('Vali värv ja märk')
      if(!K.at(p))return no(K.where)
      const why=K.may?.(skill?.(who,ID));if(why)return no(why)
      const price=K.price();if(o.price!==price)return no('Hind on muutunud · nüüd €'+price)
      const was=S.row.get(who,ID),card=o.card===true
      if(was&&!was.closed)return no('See äri on juba sinu')
      return tx(()=>{
        const st=money.adjust(who,-price,now,card?'bank':'cash','card','business-buy')
        if(!st)return no((card?'Kontol ei jätku raha':'Raha ei jätku')+' · vaja €'+price)
        const b=fresh(now);if('dice' in b)b.dice=Math.floor(luck()*1e9)
        if(was)K.carry(b,JSON.parse(was.state))
        const {till,seen,...state}=b;S.add.run(who,ID,name,o.colour,o.sign,till,now,seen,JSON.stringify(state));S.mark.run(who,key,now)
        return {ok:true,did:'buy',money:st}
      })
    },
    look(who,o,now){
      const h=load(who);if(!h)return no('Sul ei ole äri')
      const name=firmName(o?.name)
      if(!name)return no('Nimi: 3–20 tähte või numbrit')
      if(!validColour(o.colour)||!validSign(o.sign))return no('Vali värv ja märk')
      void now;S.look.run(name,o.colour,o.sign,who,ID);return {ok:true,did:'look'}
    },
    // One act of the rules, or 'put', 'take', 'close'. p: the player as the server has them, for what is done on the spot.
    act(who,p,k,o,key,now){
      if(!who||!keyOk(key))return no(wait)
      if(S.done.get(who,key))return {again:true}
      if(!Object.hasOwn(acts,k)&&!['put','take','close'].includes(k))return no('?')
      try{return tx(()=>{
        const h=load(who);if(!h)return no('Sul ei ole äri')
        const {r,b}=h,note=forward(who,b,now,true);let own=r.own,out
        const n=o?.n,whole=Number.isSafeInteger(n)&&n>0
        if(k==='put'){
          if(!whole)return no('Kirjuta summa')
          // From the pocket only: a till must not turn the money of the account into cash.
          if(b.till+n*100>rates.put*100)throw stop('Ise saad kassat täita kuni €'+rates.put)
          const st=money.adjust(who,-n,now,'cash','bourse','till-put');if(!st)throw stop('Taskus ei ole nii palju')
          b.till+=n*100;own+=n*100;note('put',n*100,1);out={ok:true,money:st}
        }else if(k==='take'){
          if(!whole)return no('Kirjuta summa')
          if(b.till<n*100)throw stop('Kassas on €'+Math.max(0,Math.floor(b.till/100)))
          const back=Math.min(n,Math.floor(own/100)),earned=n-back;let st=null
          if(earned){st=money.earn(who,earned,now,'business');if(!st)throw stop('Korraga saad välja võtta €'+(back+money.room(who,earned,now,'business'))+'. Tunni pärast rohkem.')}
          if(back)st=money.adjust(who,back,now,'cash','bourse','till-back')
          if(!st)throw stop(wait)
          b.till-=n*100;own-=back*100;note('take',-n*100,1);out={ok:true,money:st}
        }else if(k==='close'){
          const sum=closing(b)
          const why=K.mayClose(b);if(why)throw stop(why)
          if(!(o?.least<=sum))throw stop('Tagasi saad nüüd €'+sum)
          const st=sum?money.adjust(who,sum,now,'cash','bourse','business-close'):money.state(who,now);if(!st)throw stop(wait)
          closed?.(who,b.kind,b,now);if(b.ladu)b.ladu={}
          S.close.run(now,who,ID);b.till=0;own=0;out={ok:true,money:st,got:sum}
        }else{
          const why=K.spot(k,o,b,p,now);if(why)throw stop(why)
          out=acts[k](b,o||{},now,luck,note)
          if(out.error)throw stop(out.error)
          // B2212: what the owner pays from their own purse, in the same write.
          if(out.euros){const st=money.adjust(who,-out.euros,now,o?.card===true?'bank':'cash','card','car-buy');if(!st)throw stop((o?.card===true?'Kontol ei jätku raha':'Raha ei jätku')+' · vaja €'+out.euros);out.money=st}
        }
        b.seen=now;save(who,r,b,own);S.mark.run(who,key,now)
        return {...out,did:k}
      })}catch(e){if(e.said)return no(e.said);throw e}
    },
    // For an owner in the game: what has just happened, once: 'flat', 'tow', 'home' (the staff brought all), 'rest', 'left' (somebody walked
    // out) or 'warn' (somebody means to; from now they wait for rates.notice); only then is anything written.
    news(who,now){
      const h=load(who);if(!h)return ''
      const {b}=h,was=K.snap(b)
      forward(who,b,now,false)
      const what=K.newsOf(was,b,now)||(b.left&&!b.left.told?'left':b.people.some(q=>q.warn&&!q.told)?'warn':'')
      if(!what)return ''
      return tx(()=>{const f=load(who);forward(who,f.b,now,true);if(what==='left'&&f.b.left)f.b.left.told=1;if(what==='warn')for(const q of f.b.people)if(q.warn&&!q.told)q.told=now;save(who,f.r,f.b);return what})
    },
    // A test server: the clock of this firm as if ms more had passed.
    hurry(who,ms,bid){tx(()=>{const h=load(who);if(!h)return;const {r,b}=h;b.clock-=ms;b.seen-=ms;b.gap-=ms;K.hurry(b,ms,bid);if(b.chance)b.chance.until-=ms;for(const q of b.people)if(q.told)q.told-=ms;save(who,r,b)})}
  }
}
}
