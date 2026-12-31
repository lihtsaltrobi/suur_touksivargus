// B2089: homes let out, repaired and sold (public/rent-rules.js), kept per identity in the graffiti database file beside the purse and the
// deeds (server/estate.mjs), whose connection and transaction this store shares: the euros, the deed, the furniture and the tenant are one
// write, or none of it happens. Every act carries the page's own mark (key), kept with it in the same write, so a message that comes
// twice counts once. What happened since the last look (rent, wear, a leak) is worked out from the clock when somebody looks. A row is made with the
// first act on a home; a home without one is as it was bought. A release from before does not know the tables.
// The money: rent goes into the till; the till pays its owner under the caps of earn-rules.js ('business'), as every business's does. A repair is
// paid from the till while it has enough, else from the purse. A sale gives back what came out of the purse for that home, and the rest goes into the till:
// so nothing gets past the caps by way of a home.
import {migrate} from './migrate.mjs'
import {placeOf} from './pieces.mjs'
import * as Rules from '../public/rent-rules.js'
import {byId} from '../public/plugins/maakler/rules.js'
import {korter} from '../public/homelock-rules.js'
import {dayOf,keyOk} from '../public/business-rules.js'

const {R,DAY,fresh,settle,acts,seen,fair,worth,netOf,offersOf,nextOffer}=Rules
const no=error=>({error}),wait='Oota, ühendus alles käib',stop=error=>Object.assign(Error(error),{said:error})
export const sofa='diivan' // lives with a friend: none of the homes is theirs to sleep in
const keepDays=35,shown=14

export function rentStore(money,homes,pieces,{luck=Math.random}={}){
  const db=money.db,tx=money.batch
  if(homes.db!==db)throw Error('the deeds and the purse are not in one database')
  migrate(db,'rent',[`
    CREATE TABLE rent_home(who TEXT NOT NULL, home TEXT NOT NULL, state TEXT NOT NULL, PRIMARY KEY(who,home));
    CREATE TABLE rent_owner(who TEXT PRIMARY KEY, till INTEGER NOT NULL, live TEXT);
    CREATE TABLE rent_book(who TEXT NOT NULL, day TEXT NOT NULL, kind TEXT NOT NULL, cents INTEGER NOT NULL, PRIMARY KEY(who,day,kind));
    CREATE TABLE rent_done(who TEXT NOT NULL, key TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,key))`])
  const S={
    all:db.prepare('SELECT home,state FROM rent_home WHERE who=?'),one:db.prepare('SELECT state FROM rent_home WHERE who=? AND home=?'),
    put:db.prepare('INSERT INTO rent_home(who,home,state) VALUES (?,?,?) ON CONFLICT(who,home) DO UPDATE SET state=excluded.state'),del:db.prepare('DELETE FROM rent_home WHERE who=? AND home=?'),
    owner:db.prepare('SELECT till,live FROM rent_owner WHERE who=?'),keep:db.prepare('INSERT INTO rent_owner(who,till,live) VALUES (?,?,?) ON CONFLICT(who) DO UPDATE SET till=excluded.till,live=excluded.live'),
    note:db.prepare('INSERT INTO rent_book(who,day,kind,cents) VALUES (?,?,?,?) ON CONFLICT(who,day,kind) DO UPDATE SET cents=cents+excluded.cents'),book:db.prepare('SELECT day,kind,cents FROM rent_book WHERE who=? AND day>=? ORDER BY day DESC'),
    done:db.prepare('SELECT 1 n FROM rent_done WHERE who=? AND key=?'),mark:db.prepare('INSERT INTO rent_done(who,key,at) VALUES (?,?,?)'),
    oldBook:db.prepare('DELETE FROM rent_book WHERE day<?'),oldDone:db.prepare('DELETE FROM rent_done WHERE at<?')
  }
  // All of an identity's homes up to now, as they would be written.
  function load(who,now){
    const o=S.owner.get(who)||{till:0,live:null},deeds=homes.deeds(who),states=new Map(S.all.all(who).map(r=>[r.home,r.state])),lines=[],list=[]
    const h={who,till:o.till,live:o.live,lines,list}
    for(const d of deeds){
      const l=byId[d.home],raw=states.get(d.home),b=raw?{...fresh(l),...JSON.parse(raw)}:fresh(l)
      if(raw)settle(l,b,now,(k,c,n,at)=>{if(c){h.till+=c;lines.push([dayOf(at),k,c])}})
      list.push({l,b,raw,paid:d.price,bought:d.bought})
    }
    return h
  }
  function save(h){
    for(const q of h.list)if(q.touched||q.raw){const s=JSON.stringify(q.b);if(s!==q.raw)S.put.run(h.who,q.l.id,s)}
    for(const [day,k,c] of h.lines)S.note.run(h.who,day,k,c)
    S.keep.run(h.who,h.till,h.live)
  }
  // Where the owner lives: where they said, while it is theirs and nobody else's; else the home they have had the longest of those that are free.
  const liveOf=(h,flat)=>{
    if(h.live===sofa||h.live===korter&&flat)return h.live
    const free=h.list.filter(q=>!q.b.mode);return (free.find(q=>q.l.id===h.live)||free[0])?.l.id||(h.live===korter?korter:'')
  }
  const fairOf=(who,q)=>fair(q.l,q.b,homes.layout(who,q.l.id))
  const left=(who,q)=>pieces?.costAt(who,placeOf(who,q.l.id))||0
  const sale=(who,q,now)=>{
    const f=left(who,q),sum=n=>worth(q.l,q.b,{paid:q.paid,at:q.bought,left:n},now),bare=sum(0),full=sum(f)
    return {paid:q.paid,spent:q.b.spent,furniture:f,worth:bare,full,now:netOf(bare,R.now),nowFull:netOf(full,R.now),...q.b.mode==='sale'?{next:nextOffer(now),offers:offersOf(q.l,q.b,now).map(o=>({s:o.s,who:o.who,until:o.until,sum:netOf(bare,o.share),sumFull:netOf(full,o.share)}))}:{}}
  }
  const wearOf=q=>q.b.rooms.map(r=>({k:r.k,c:Math.round(r.c),q:r.q}))
  return {
    view(who,now,{flat=false,here=''}={}){
      const h=load(who,now),live=liveOf(h,flat),day=dayOf(now-shown*DAY),book=S.book.all(who,day).map(r=>({...r}))
      for(const [d,kind,cents] of h.lines){const l=book.find(l=>l.day===d&&l.kind===kind);if(l)l.cents+=cents;else book.push({day:d,kind,cents})}
      return {till:h.till,live,flat,busy:h.list.filter(q=>q.b.mode==='list'||q.b.mode==='let').length,
        book:book.sort((a,b)=>a.day<b.day?1:-1),homes:h.list.map(q=>({id:q.l.id,touched:!!q.raw,...seen(q.l,q.b,{now,fair:fairOf(who,q),here:here===q.l.id}),sale:sale(who,q,now)}))}
    },
    // B2227: {n: homes, sum: what they would bring sold now without the furniture, let or not, and what is in the till}, whole euros.
    worth(who,now){
      const h=load(who,now)
      return {n:h.list.length,sum:h.list.reduce((n,q)=>n+netOf(worth(q.l,q.b,{paid:q.paid,at:q.bought,left:0},now),R.now),0)+Math.floor(h.till/100)}
    },
    // Whether somebody else lives in this home of who's now.
    tenant(who,id,now=Date.now()){
      const raw=S.one.get(who,id)?.state;if(!raw||!raw.includes('"mode":"let"'))return null
      const b=settle(byId[id],{...fresh(byId[id]),...JSON.parse(raw)},now);return b.tenant?Rules.personOf(b.seed,b.tenant.n):null
    },
    wear(who,id,now){const q=load(who,now).list.find(q=>q.l.id===id);return q?wearOf(q):null},
    // One act. ctx: {flat: the flat Korter 62 is theirs, here: the home of their own they are in, visit: the let home whose tenant has let them in}.
    act(who,k,o,key,now,{flat=false,here='',visit=''}={}){
      if(!who||!keyOk(key))return no(wait)
      if(S.done.get(who,key))return {again:true}
      if(!Object.hasOwn(acts,k)&&!['live','take','sell'].includes(k))return no('?')
      try{return tx(()=>{
        const h=load(who,now),live=liveOf(h,flat);let out,st=null
        const note=(kind,cents)=>{if(cents){h.till+=cents;h.lines.push([dayOf(now),kind,cents])}}
        const finish=()=>{save(h);S.mark.run(who,key,now);return {...out,did:k,money:st}}
        if(k==='take'){
          const n=o?.n;if(!Number.isSafeInteger(n)||n<1)throw stop('Kirjuta summa')
          if(h.till<n*100)throw stop('Kassas on €'+Math.max(0,Math.floor(h.till/100)))
          st=money.earn(who,n,now,'business');if(!st)throw stop('Korraga saad välja võtta €'+money.room(who,n,now,'business')+'. Tunni pärast rohkem.')
          note('take',-n*100);out={ok:true,n};return finish()
        }
        if(k==='live'){
          const to=o?.to,q=h.list.find(q=>q.l.id===to)
          if(to!==sofa&&!(to===korter&&flat)&&!q)throw stop('Sinna sa kolida ei saa')
          if(q?.b.mode)throw stop(q.b.mode==='let'?'Siin elab üürnik':'Võta kodu enne portaalist ära')
          h.live=to;out={ok:true,to};return finish()
        }
        const q=h.list.find(q=>q.l.id===o?.home);if(!q)throw stop('See kodu pole sinu')
        const {l,b}=q
        if(!q.raw&&!b.seed)b.seed=1+Math.floor(luck()*2147483000)
        q.touched=true
        if(k==='list'&&l.house)throw stop('Seda kodu ei anta üürile') // B2074: it is as new and stays so; it may be sold
        if((k==='list'||k==='sale'||k==='sell')&&live===l.id)throw stop('Siin elad sa ise. Koli enne välja.')
        if((k==='list'||k==='sale'||k==='sell')&&o.sure!==true)throw stop('Kinnita enne')
        if(k==='list'&&h.list.filter(q=>q.b.mode==='list'||q.b.mode==='let').length>=R.most)throw stop('Korraga saab üürile anda '+R.most+' kodu')
        // A home that is offered is no longer where one lives, and what was the default stays.
        if((k==='list'||k==='sale')&&h.live===null)h.live=live
        if(k==='sell'){
          if(b.mode==='let')throw stop('Siin elab üürnik · müüa saad, kui ta on välja kolinud')
          const s=sale(who,q,now),stay=o.stay===true&&s.furniture>0,offer=o.offer==null?null:s.offers?.find(x=>x.s===o.offer)
          if(o.offer!=null&&!offer)throw stop('See pakkumine enam ei kehti')
          const sum=offer?stay?offer.sumFull:offer.sum:stay?s.nowFull:s.now
          if(!Number.isSafeInteger(o.least)||o.least!==sum)throw stop('Hind on muutunud · nüüd €'+sum)
          const place=placeOf(who,l.id)
          if(!homes.drop(who,l.id))throw stop('See kodu pole sinu')
          const own=q.paid+b.put+(stay?pieces.leaveAt(who,place):0);pieces?.clear(place)
          S.del.run(who,l.id);h.list.splice(h.list.indexOf(q),1)
          const back=Math.min(sum,own),gain=sum-back
          st=back?money.adjust(who,back,now,'bank','card','home-sale')||money.adjust(who,back,now,'cash','bourse','home-sale'):money.state(who,now);if(!st)throw stop(wait)
          note('sale',gain*100);out={ok:true,got:sum,back,gain,home:l.id};return finish()
        }
        const f=k==='list'||k==='rent'||k==='ask'||k==='let'?fairOf(who,q).rent:0
        out=acts[k](l,b,o,{now,fair:f,here:here===l.id,visit:visit===l.id},note);if(out.error)throw stop(out.error)
        if(out.cost){
          const kind=out.repair?'repair':k==='let'?'sign':'event'
          if(h.till>=out.cost*100)note(kind,-out.cost*100)
          else{
            st=o.card===true?money.adjust(who,-out.cost,now,'bank','card','home-fee'):money.adjust(who,-out.cost,now,'cash','bourse','home-fee')
            if(!st)throw stop((o.card===true?'Kontol ei jätku raha':'Raha ei jätku')+' · vaja €'+out.cost)
            if(out.repair)b.put+=out.cost
            // In the book, though the till had no part in it.
            h.lines.push([dayOf(now),kind,-out.cost*100])
          }
        }
        out.home=l.id;return finish()
      })}catch(e){if(e.said)return no(e.said);throw e}
    },
    // For an owner in the game: what has just happened, once: {what: 'left' or an event's id, home}; only then is anything written.
    news(who,now){
      if(!S.all.get(who))return null
      const q=load(who,now).list.find(q=>q.raw&&(q.b.last&&!q.b.last.told||q.b.tenant?.ev&&!q.b.tenant.ev.told));if(!q)return null
      return tx(()=>{const h=load(who,now),q2=h.list.find(x=>x.l.id===q.l.id),left_=q2.b.last&&!q2.b.last.told,x=left_?q2.b.last:q2.b.tenant.ev;x.told=1;save(h);return {what:left_?'left':x.id,home:q.l.id}})
    },
    prune(now){S.oldBook.run(dayOf(now-keepDays*DAY));S.oldDone.run(now-3*DAY)},
    // A test server: the clock of this owner's homes as if ms more had passed.
    hurry(who,ms){tx(()=>{const h=load(who,Date.now());for(const {b} of h.list){for(const k of ['since','set'])if(b[k])b[k]-=ms;const t=b.tenant;if(t){t.at-=ms;t.until-=ms;if(t.ev){t.ev.at-=ms;t.ev.until-=ms}}}save(h)})}
  }
}
