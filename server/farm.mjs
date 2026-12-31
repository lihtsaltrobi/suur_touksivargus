// B1561: Lapitalu's plot sets (public/farm-rules.js), kept in the graffiti database file like the purse. The server
// judges every step: the player stands at the farm, the set is theirs, the bed is in a state for it; growth is counted
// on the server's clock. A test server may move that clock forward (skip).
// B1562: the set's animals (public/farm-animals-rules.js) live in the same row. A purchase is paid from the purse
// (money.adjust, the server's own debit) before the animal is added; feeding, collecting and driving in act on the
// whole herd of the asker's set.
// B1565: the countryside events (public/farm-events-rules.js) in the same row (ev): the night's boars and fox, the
// fence and scarecrow, the barn door, the PÕRIA application and the holder's unread notes. tick() runs the nights and
// pays PÕRIA; {steal:[i,k]} takes from another set; {chase:i} sends a set's boars off; {guard:kind} buys a guard;
// {poria:answers} files the application. Talgud: the identities working here lately, in memory.
// B1563: the farm machines (public/farm-machines-rules.js). {cultivate:[k…]} digs up every listed field bed of the
// asker's set that is still grass, in one step (the cultivator behind the tractor); {bale:j} loads a hay bale from the
// meadow (anyone with a tractor, no set needed); the bales taken are kept in memory for the game day only. {feed,
// hay:true} feeds the herd with a bale of hay from the asker's stores, which the answer tells the client to take.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {sets,fieldBeds,freshSet,reviveSet,claim,release,setOf,till,sow,water,harvest,free,minute} from '../public/farm-rules.js'
import {kinds,buy,count,feed,collect,driveIn} from '../public/farm-animals-rules.js'
import {balesOf,take,hay} from '../public/farm-machines-rules.js'
import {dayOf,evening,inBarn,spot,sleep} from '../public/farm-animals-rules.js'
import {freshEv,reviveEv,note,step,boarsAt,chase,closeDoor,doorShut,hens,steal,guards,apply,due,work,crewOf,talgud,extra,
  rootable} from '../public/farm-events-rules.js'

export function farmStore(path=':memory:',money=null,{rand=Math.random}={}){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'farm',[`
    CREATE TABLE IF NOT EXISTS farm(slot INTEGER PRIMARY KEY, data TEXT NOT NULL, at INTEGER NOT NULL)`]) // B1621: step 1 is the schema from before the ledger
  const all=db.prepare('SELECT slot,data FROM farm')
  const put=db.prepare('INSERT INTO farm(slot,data,at) VALUES (?,?,?) ON CONFLICT(slot) DO UPDATE SET data=excluded.data,at=excluded.at')
  const list=Array.from({length:sets},freshSet)
  for(const r of all.all()){
    if(!Number.isInteger(r.slot)||r.slot<0||r.slot>=sets)continue
    try{const o=JSON.parse(r.data);list[r.slot]=reviveSet(o);if(list[r.slot].who)list[r.slot].ev=reviveEv(o.ev)}catch{}
  }
  let skew=0,bales=null,lastTalgud=-1e15
  const crew=[],force=new Map() // talgud's log; a test server's forced night per set
  const evOf=s=>s.ev??=freshEv()
  const save=(i,now)=>put.run(i,JSON.stringify(list[i]),now)
  const clock=now=>now+skew
  // What everyone sees: per set the holder's name (no identity) and the beds; mine: the asker's set or -1.
  function view(who,now){
    const t=clock(now)
    bales=balesOf(bales,t)
    const mine=setOf(list,who,t),ev=mine>=0?evOf(list[mine]):null
    const notes=ev?.notes.length?ev.notes.splice(0):null
    if(notes)save(mine,now)
    return {at:t,mine,bales:[...bales.taken],sets:list.map(s=>free(s,t)?{name:'',beds:Array(s.beds.length).fill(null),animals:[]}:
      {name:s.name||'Talunik',beds:s.beds,animals:s.animals,ev:shown(evOf(s),s===list[mine])}),...notes&&{notes}}
  }
  // B1565: what everyone sees of a set's events; its holder also the PÕRIA application.
  function shown(ev,own){
    const p=ev.plan
    return {guard:ev.guard,door:ev.door,plan:p&&{day:p.day,boar:p.boar,chased:p.chased,hit:p.hit},
      ...own&&ev.poria&&{poria:{no:ev.poria.no,week:ev.poria.week,paid:ev.poria.paid}}}
  }
  // One step by identity who; o: {claim:i} | {release:true} | {till|water|harvest:k} | {sow:k, crop} |
  // {buy:kind} | {feed:true, hay?} | {collect:true} | {home:true} | {cultivate:[k…]} | {bale:j} | B1565: {steal:[i,k]} |
  // {chase:i} | {guard:kind} | {poria:answers}.
  // Returns {error} or {ok:true, got?, goods?, money?, hay?} (got: the harvest; goods: the animals' yield; money: the
  // purse; hay: bales of hay to add to the asker's stores, less than 0 to take); B1565: stole/chased with the set's
  // holder (owner, ownerName), guard, poria {no}, and from work on {on, talgud?: names} when it was talgud.
  function act(who,name,o,now){
    const t=clock(now)
    if(o.bale!==undefined){
      bales=balesOf(bales,t)
      if(!take(bales,o.bale))return {error:'Seda palli enam pole'}
      const g=worked(who,name,now)
      return {ok:true,hay:hay.perBale+(g.on?talgud.hay:0),...g}
    }
    // B1565: another set's ripe bed (anyone but its holder), the boars of any set (anyone).
    if(Array.isArray(o.steal)){
      const [i,k]=o.steal
      if(!Number.isInteger(i)||i<0||i>=sets||!Number.isInteger(k))return {error:'?'}
      const s=list[i]
      if(free(s,t))return {error:'See lapp on vaba'}
      if(s.who===who)return {error:'See on sinu enda peenar'}
      const got=steal(s,k,t)
      if(!got)return {error:'Siit pole midagi võtta'}
      note(evOf(s),(String(name||'Keegi').slice(0,24))+' varastas su peenralt '+got.n+' '+got.crop+'. Politsei on teadlik. Umbes.')
      save(i,now)
      return {ok:true,stole:got,owner:s.who,ownerName:s.name||'Talunik'}
    }
    if(Number.isInteger(o.chase)){
      const s=list[o.chase]
      if(!s||free(s,t)||!chase(evOf(s),t,name))return {error:'Siin pole metssigu'}
      save(o.chase,now)
      return {ok:true,chased:o.chase,owner:s.who,ownerName:s.name||'Talunik'}
    }
    if(Number.isInteger(o.claim)){
      if(setOf(list,who,t)>=0)return {error:'Sul on juba põllulapp'}
      if(!claim(list,o.claim,who,name,t))return {error:'See põllulapp on võetud'}
      save(o.claim,now);return {ok:true}
    }
    const i=setOf(list,who,t)
    if(i<0)return {error:'Sul pole siin põllulappi'}
    if(o.release===true){release(list,who,t);save(i,now);return {ok:true}}
    const s=list[i]
    let done=false,got=null,goods=null,paid=null,busy=false
    // B1565: a guard against the boars, the PÕRIA application.
    if(typeof o.guard==='string'){
      const c=Object.hasOwn(guards,o.guard)&&guards[o.guard],ev=evOf(s)
      if(!c)return {error:'?'}
      if(ev.guard[o.guard])return {error:c.name+' on sul juba olemas'}
      paid=money?.adjust(who,-c.price,now,'cash','bourse','farm-buy')
      if(!paid)return {error:'Raha ei jätku'}
      ev.guard[o.guard]=true;s.seen=t;save(i,now)
      return {ok:true,money:paid,guard:o.guard}
    }
    if(o.poria&&typeof o.poria==='object'){
      const r=apply(evOf(s),who,o.poria,t,rand)
      if(r.error)return {error:r.error}
      s.seen=t;save(i,now)
      return {ok:true,poria:{no:r.no}}
    }
    if(typeof o.buy==='string'){
      const c=Object.hasOwn(kinds,o.buy)&&kinds[o.buy]
      if(!c)return {error:'?'}
      if(count(s.animals,o.buy)>=c.most)return {error:'Rohkem '+c.many+' ei mahu'}
      paid=money?.adjust(who,-c.price,now,'cash','bourse','farm-buy')
      if(!paid)return {error:'Raha ei jätku'}
      done=buy(s.animals,o.buy,t)
    }
    else if(o.feed===true)done=busy=feed(s.animals,t)>0
    else if(Array.isArray(o.cultivate))busy=done=o.cultivate.length<=fieldBeds&&o.cultivate.every(k=>Number.isInteger(k)&&k>=0&&k<fieldBeds)&&
      [...new Set(o.cultivate)].filter(k=>till(s,k)).length>0
    else if(o.collect===true)done=(goods=collect(s.animals,t)).length>0
    else if(o.home===true){
      // B1565: driving them in also shuts the barn door for the night (the fox stays out); with all of them in already,
      // E only shuts the door, when there are hens to keep safe.
      const n=driveIn(s.animals,t),shut=(n>0||hens(s).length>0)&&closeDoor(evOf(s),t,evening(t))
      done=n>0||shut
    }
    else if(Number.isInteger(o.till))done=busy=till(s,o.till)
    else if(Number.isInteger(o.sow))done=busy=typeof o.crop==='string'&&sow(s,o.sow,o.crop,t)
    else if(Number.isInteger(o.water))done=busy=water(s,o.water,t)
    else if(Number.isInteger(o.harvest))done=busy=!!(got=harvest(s,o.harvest,t))
    else return {error:'?'}
    if(!done)return {error:'Seda ei saa praegu teha'}
    s.seen=t;if(name)s.name=String(name).slice(0,24)
    save(i,now)
    const g=busy?worked(who,name,now):{}
    if(got&&g.on)got={...got,n:got.n+extra(got.n),bonus:extra(got.n)}
    return {ok:true,...got&&{got},...goods&&{goods},...paid&&{money:paid},...o.feed===true&&o.hay===true&&{hay:-hay.perMeal},...g}
  }
  // B1565: talgud. A step of work by who: {on} when two or more worked here lately; {talgud: names} once in a while,
  // when the bee starts (to announce).
  function worked(who,name,now){
    work(crew,who,name,now)
    const c=crewOf(crew,now)
    if(c.length<talgud.crew)return {}
    if(now-lastTalgud<talgud.again)return {on:true}
    lastTalgud=now
    return {on:true,talgud:c.map(r=>r.name)}
  }
  // B1565: the nights and PÕRIA, every few seconds. Returns what to tell: [{kind, set, who, name, n?, money?}].
  function tick(now){
    const t=clock(now),out=[]
    list.forEach((s,i)=>{
      if(free(s,t))return
      const ev=evOf(s),f=force.get(i)
      let changed=false
      for(const e of step(s,ev,t,rand,f||{})){
        changed=true
        if(e.kind==='plan'){force.delete(i);if(ev.plan.boar)out.push({kind:'plan',set:i})}
        if(e.kind==='boars')note(ev,'Metssead tuhnisid öösel su kartulipeenraid ('+e.n+'). Elektrikarjus on posti juures müügil.')
        if(e.kind==='fox')note(ev,'Rebane käis öösel kanalas ja viis '+e.n+' muna. Kanad on terved. Õhtul sulge lauda uks.')
        if(e.kind==='door')note(ev,'Rebane käis öösel lauda ukse taga, aga uks oli kinni. Hästi tehtud!')
        if(e.kind!=='plan')out.push({...e,set:i,who:s.who,name:s.name||'Talunik'})
      }
      const a=due(ev,t)
      if(a){
        const st=money?.earn(a.who,a.sum,now,'farm')
        if(st){
          a.paid=true;changed=true
          note(ev,'PÕRIA kandis taotluse '+a.no+' alusel üle €'+a.sum+'. Kunagi saabus.')
          out.push({kind:'poria',set:i,who:a.who,name:s.name||'Talunik',n:a.sum,money:st})
        }
      }
      if(changed)save(i,now)
    })
    return out
  }
  return {
    close:()=>db.close(),
    view,act,
    // B2206: cow j of set i as she stands now, {x,z of her spot on the farm, depth of her sleep, who, name}, or null when she is not outside.
    cow(i,j,at,now){
      const s=list[i],t=clock(now),a=s&&!free(s,t)?s.animals[j]:null
      return a?.k==='lehm'&&a.at===at&&!inBarn(a,t)?{...spot(i,j,'lehm',t),depth:sleep(i,j,t),night:evening(t),who:s.who,name:s.name||'Talunik'}:null
    },
    tell(i,text,now){const s=list[i];if(s?.who){note(evOf(s),text);save(i,now)}},
    // B1564: who holds set i now (an identity, or '' when it is free), and the set an identity holds (or -1).
    holder:(i,now)=>{const s=list[i],t=clock(now);return s&&!free(s,t)?s.who:''},
    setOf:(who,now)=>setOf(list,who,clock(now)),
    skip(minutes){skew+=Math.max(0,Math.min(minutes,10*1440))*minute}, // test servers only
    tick,
    // B1565: a test server forces tonight's (or the next night's) boars or fox on set i.
    force(i,kind,now){
      const s=list[i],t=clock(now)
      if(!s||free(s,t)||!['boar','fox'].includes(kind))return false
      const ev=evOf(s),p=ev.plan
      if(p&&p.day===dayOf(t)&&!(kind==='boar'?p.hit:p.took)){p[kind]=kind==='boar'?rootable(s,t).length>0&&!ev.guard.aed:hens(s).length>0;save(i,now);return p[kind]}
      force.set(i,{...force.get(i),[kind]:true});return true
    },
    boarsAt:(i,now)=>{const s=list[i];return !!s&&!free(s,clock(now))&&boarsAt(evOf(s),clock(now))},
    doorShut:(i,now)=>{const s=list[i];return !!s&&doorShut(evOf(s),clock(now))},
    state:()=>list // tests
  }
}
