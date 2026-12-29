// B2086: businesses of the players' own (public/business-rules.js, docs/business.md), kept per identity in the graffiti database
// file beside the purse, whose connection and transaction this store shares: the till, what was bought or fetched, the line in the
// book and the euros of the purse are one write, or none of it happens. Every act carries the page's own mark (key), kept with it
// in the same write, so a message that comes twice counts once. What happened since the last look (rides, rent, fines) is worked
// out from the clock when somebody looks or acts, so a restart loses nothing. What a till brings its owner is an earning under the
// caps of earn-rules.js; only euros the owner put in come back without them. A release from before does not know the tables.
import {migrate} from './migrate.mjs'
import {rates,fresh,settle,acts,atHall,spotOf,pickReach,firmName,keyOk,worth,dayOf,DAY,meetAt,chancePlace,turnUp} from '../public/business-rules.js'
import {validColour,validSign} from '../public/crew-rules.js'

const ID='touksirent',keepDays=35,shown=14,near=(p,q,r)=>p?.room==='city'&&!!q&&Math.hypot(p.x-q.x,p.z-q.z)<=r // one kind for now: the tables hold more
const no=error=>({error}),wait='Oota, ühendus alles käib'
const stop=error=>Object.assign(Error(error),{said:error}) // undoes the whole write and tells the player why

export function businessStore(money,{rain=()=>0,luck=Math.random}={}){
  const db=money.db,tx=money.batch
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
    list:db.prepare('SELECT name,colour,sign FROM business WHERE closed IS NULL ORDER BY seen DESC LIMIT 6'),last:db.prepare('SELECT who FROM business WHERE closed IS NULL ORDER BY seen DESC LIMIT 1'),
    oldBook:db.prepare('DELETE FROM business_book WHERE day<?'),oldDone:db.prepare('DELETE FROM business_done WHERE at<?')
  }
  function load(who){
    const r=S.row.get(who,ID);if(!r||r.closed)return null
    return {r,b:{...fresh(r.made),...JSON.parse(r.state),till:r.till,seen:r.seen}}
  }
  // Up to now, with the lines of the book by the day they belong to.
  function forward(who,b,now,write,to){
    to??=write?(k,c,n)=>S.note.run(who,ID,b.day,k,c,n):()=>{}
    settle(b,now,rain,to);return to
  }
  const save=(who,r,b,own=r.own)=>{const {till,seen,...state}=b;S.save.run(till,own,seen,JSON.stringify(state),who,ID)}
  function view(who,now){
    const h=load(who);if(!h)return null
    const {r,b}=h,book=S.book.all(who,ID,dayOf(now-shown*DAY))
    // What is not written yet stands in the book as it will.
    forward(who,b,now,false,(kind,cents,n)=>{const l=book.find(l=>l.day===b.day&&l.kind===kind);if(l){l.cents+=cents;l.n+=n}else book.push({day:b.day,kind,cents,n})})
    // What will break is not told before the round is over.
    let out=null;if(b.out){const {badGood,badTape,part,...o}=b.out;void badGood;void badTape;void part;out={...o,cap:(o.good+o.tape)*(o.each||rates.rides)}}
    return {name:r.name,colour:r.colour,sign:r.sign,made:r.made,...b,out,worth:worth(b),rain:rain(now),book:book.sort((a,b)=>a.day<b.day?1:-1)}
  }
  return {
    view,has:who=>!!load(who),list:()=>S.list.all(),
    // What anybody may see of a firm from the street: the sign, the rack, the equipment and who works there. whos: the first who has one.
    front(whos,now){
      for(const who of whos){
        const h=load(who);if(!h)continue
        const {r,b}=h;forward(who,b,now,false)
        return {name:r.name,colour:r.colour,sign:r.sign,good:b.good,tape:b.tape,broken:b.broken,kit:b.kit,seed:b.seed,people:b.people.map(q=>({n:q.n,off:q.off,mood:rates.mood})),rest:b.rest}
      }
      return null
    },
    last:()=>S.last.all().map(r=>r.who),
    // Somebody may turn up at the owner's: the page says that their hands are free. True when somebody has.
    ready(who,now){
      const h=load(who);if(!h||h.b.rest||now<h.b.gap)return false
      return tx(()=>{const {r,b}=load(who);forward(who,b,now,true);const c=turnUp(b,now,luck);save(who,r,b);return !!c})
    },
    // The firm itself, at the hall. price: what the page showed. place: 'bank' by card.
    buy(who,p,o,key,now){
      if(!who||!keyOk(key))return no(wait)
      if(S.done.get(who,key))return {again:true}
      const name=firmName(o?.name)
      if(!name)return no('Nimi: 3–20 tähte või numbrit')
      if(!validColour(o.colour)||!validSign(o.sign))return no('Vali värv ja märk')
      if(!atHall(p))return no('Osta Tõuksihalli ukse juures')
      if(o.price!==rates.price)return no('Hind on muutunud · nüüd €'+rates.price)
      const was=S.row.get(who,ID),card=o.card===true
      if(was&&!was.closed)return no('See äri on juba sinu')
      return tx(()=>{
        const st=money.adjust(who,-rates.price,now,card?'bank':'cash','card')
        if(!st)return no((card?'Kontol ei jätku raha':'Raha ei jätku')+' · vaja €'+rates.price)
        const b=fresh(now)
        // Closed and bought again on one day: the day's rides, and the district one always goes to, stay used.
        if(was){const q=JSON.parse(was.state);b.last=q.last||'';b.streak=q.streak||0;if(q.day===b.day)b.rides=q.rides||0}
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
          const st=money.adjust(who,-n,now);if(!st)throw stop('Taskus ei ole nii palju')
          b.till+=n*100;own+=n*100;note('put',n*100,1);out={ok:true,money:st}
        }else if(k==='take'){
          if(!whole)return no('Kirjuta summa')
          if(b.till<n*100)throw stop('Kassas on €'+Math.max(0,Math.floor(b.till/100)))
          const back=Math.min(n,Math.floor(own/100)),earned=n-back;let st=null
          if(earned){st=money.earn(who,earned,now,'business');if(!st)throw stop('Korraga saad välja võtta €'+(back+money.room(who,earned,now,'business'))+'. Tunni pärast rohkem.')}
          if(back)st=money.adjust(who,back,now)
          if(!st)throw stop(wait)
          b.till-=n*100;own-=back*100;note('take',-n*100,1);out={ok:true,money:st}
        }else if(k==='close'){
          const w=worth(b),till=Math.max(0,Math.floor(b.till/100)),sum=w+till
          if(b.out)throw stop('Too tõuksid enne linnast ära')
          if(!(o?.least<=sum))throw stop('Tagasi saad nüüd €'+sum)
          const st=sum?money.adjust(who,sum,now):money.state(who,now);if(!st)throw stop(wait)
          S.close.run(now,who,ID);b.till=0;own=0;out={ok:true,money:st,got:sum}
        }else{
          if(k==='pick'){
            const s=b.out&&spotOf(b.out.place,o?.i)
            if(!s||p?.room!=='city'||Math.hypot(p.x-s.x,p.z-s.z)>pickReach+2)throw stop('Mine tõuksi juurde')
          }
          if(k==='fix'&&o?.how==='handy'&&!atHall(p))throw stop('Ise saad parandada Tõuksihallis')
          if(k==='praise'){const q=b.people.find(q=>q.n===o?.n);if(q&&!atHall(p)&&!near(p,meetAt(b,q,now),6))throw stop('Mine tema juurde')}
          if(k==='meet'&&o?.way!=='far'&&!near(p,chancePlace(b),7))throw stop('Mine tema juurde')
          out=acts[k](b,o||{},now,luck,note)
          if(out.error)throw stop(out.error)
        }
        b.seen=now;save(who,r,b,own);S.mark.run(who,key,now)
        return {...out,did:k}
      })}catch(e){if(e.said)return no(e.said);throw e}
    },
    // For an owner in the game: what has just happened, once: 'flat', 'tow', 'home' (the staff brought all), 'rest', 'left' (somebody walked
    // out) or 'warn' (somebody means to; from now they wait for rates.notice); only then is anything written.
    news(who,now){
      const h=load(who);if(!h)return ''
      const {b}=h,was={flat:!!b.out?.flat,out:!!b.out,rest:b.rest}
      forward(who,b,now,false)
      const what=b.rest&&!was.rest?'rest':was.out&&!b.out?b.ended==='staff'?'home':'tow':b.out?.flat&&!was.flat?'flat':b.left&&!b.left.told?'left':b.people.some(q=>q.warn&&!q.told)?'warn':''
      if(!what)return ''
      return tx(()=>{const f=load(who);forward(who,f.b,now,true);if(what==='left'&&f.b.left)f.b.left.told=1;if(what==='warn')for(const q of f.b.people)if(q.warn&&!q.told)q.told=now;save(who,f.r,f.b);return what})
    },
    prune(now){S.oldBook.run(dayOf(now-keepDays*DAY));S.oldDone.run(now-3*DAY)},
    // A test server: the clock of this firm as if ms more had passed.
    hurry(who,ms){tx(()=>{const h=load(who);if(!h)return;const {r,b}=h;b.clock-=ms;b.seen-=ms;b.gap-=ms;if(b.out?.flat)b.out.flat-=ms;if(b.chance)b.chance.until-=ms;for(const q of b.people)if(q.told)q.told-=ms;save(who,r,b)})}
  }
}
