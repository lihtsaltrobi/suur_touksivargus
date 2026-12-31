// B2109: the story of a player's own waste firm (public/waste-story-rules.js, docs/waste-story.md), kept per identity in the graffiti
// database beside the firm, whose connection and transaction it shares: a mission's decisions and what they do to the firm are one write,
// and count once however often the end of a run is told. A row is made when the story begins: six contracts, a good name, five days
// with work done. A call that nobody answers waits.
import {migrate} from './migrate.mjs'
import * as S from '../public/waste-story-rules.js'
import * as F from '../public/waste-family-rules.js' // B2110: after the spade; its state is `pere` of the story's
import * as C from '../public/waste-clean-rules.js' // B2111: after the cup; its state is `aus` of the story's, and Virve's last word on either road
import {DAY} from '../public/business-rates.js'
import {who as staffOf} from '../public/business-staff.js'
const LOOK=30e3 // so often one player's firm is looked at
const STIR=5e3 // B2110: and the family's road
// Who comes when the firm has nobody on its list: one who only helps out.
const helper={name:'Rein',look:3,profile:{model:0,skin:0,hair:0,hairColor:3,gear:3,fit:[7,10,1,2,2,2],bag:3,jewel:0,tall:5,mass:7}}

// firms: server/business.mjs, .jaatmed is the waste firm.
// B2110: holds(who): whether the player's gang holds a district (crew.mjs); luck: a test's.
export function wasteStory(money,firms,{holds=()=>false,luck=Math.random}={}){
  const db=money.db,f=firms.jaatmed,cache=new Map(),stirred=new Map()
  migrate(db,'waste_story',['CREATE TABLE waste_story(who TEXT PRIMARY KEY, state TEXT NOT NULL, at INTEGER NOT NULL)'])
  const q={get:db.prepare('SELECT state FROM waste_story WHERE who=?'),put:db.prepare('INSERT INTO waste_story(who,state,at) VALUES (?,?,?) ON CONFLICT(who) DO UPDATE SET state=excluded.state,at=excluded.at')}
  const load=who=>{const r=q.get.get(who);return r?{...S.fresh(0),...JSON.parse(r.state)}:null}
  const save=(who,s,now)=>{q.put.run(who,JSON.stringify(s),now);return s}
  const second={...helper,name:'Aivo',look:4,profile:{...helper.profile,hairColor:1,tall:7,mass:4}} // B2110: when Rein was the one who left
  const workerFor=b=>{const p=b?.people?.[0];if(!p)return helper;const m=staffOf(b,p);return {name:m.first,look:m.model??0,profile:m.profile}}
  // ---- B2110: the family's road. Who the traitor is never leaves this file before the owner has named somebody.
  const day=now=>Math.floor(now/DAY)
  // What the books bear today: by what customers really paid on the firm's last days.
  const limitOf=(s,b)=>{const m=new Map();for(const l of b?.book||[])if(l.kind==='sales')m.set(l.day,(m.get(l.day)||0)+l.cents);return F.bears([...m].sort((x,y)=>x[0]<y[0]?1:-1).map(q=>q[1]),s.chose)}
  function family(who,s,now){
    if(s.end!=='pere')return null
    const p=F.cool(s.pere||F.fresh(now),now),rank=F.rankOf(s.done),b=rank>1?f.view(who,now):null,limit=b?limitOf(s,b):0
    return {rank,black:p.black,warm:F.heatStep(p.heat),again:p.again,tests:p.tests,tale:p.tale,event:p.event&&{id:p.event.id,at:p.event.at,ways:F.waysOf(p,s.chose)},
      ...rank>1&&{limit,left:F.room(p,day(now),limit)},...rank>2&&{order:p.order,next:p.last?p.last+F.F.again:0,hands:F.hands(p,s.chose),wait:F.left(p,s.done,holds(who))},...p.named&&{named:p.named}}
  }
  // ---- B2111: the honest road, and what leads to the last evening on both.
  const deedsOf=b=>({fame:b?.fame??50,late:b?.deals?.some(d=>d.late>=1)?1:0}),volts=b=>(b?.lorries||[]).filter(l=>l.type==='elekter').length
  function clean(who,s,now){
    if(s.end!=='aus'&&!s.aus)return null
    const p=s.aus||C.fresh(now),day=Math.floor(now/DAY),e=p.event&&{id:p.event.id,at:p.event.at,ways:C.waysOf(p)},risks=C.risksOf(s.chose,p)
    if(s.end!=='aus')return {event:e,risks}
    const b=p.city?f.view(who,now):null
    return {city:p.city,towns:p.towns,boiler:p.boiler,line:p.line,order:p.order&&{load:p.order.load,line:p.order.line,until:p.order.until},next:p.last?p.last+C.C.again:0,load:C.loadOf(day),
      ...p.boiler&&{sells:Object.fromEntries(Object.keys(C.sells).map(k=>[k,C.energy(k,day,volts(b))]))},event:e,risks,again:p.again||{},tale:p.tale,faults:p.faults,wait:C.left(p,s.done)}
  }
  // Something of this road into the firm's till and book. false: the firm is shut or gone.
  const pays=(who,cents,fame,now,kind='jaam',then=()=>{})=>!!f.does(who,(b,note)=>{if(b.rest||cents<0&&kind==='kit'&&b.till<-cents)return {error:b.rest?'Firma on kinni':'Kassas ei jätku raha'};b.till+=cents;if(cents)note(kind,cents,1);if(fame)b.fame=Math.max(0,Math.min(100,b.fame+fame));then(b);return {ok:true}},now)?.ok
  // What a visit does to the firm; the last lorry and the last contract stay.
  function costs(who,o,now){
    if(!o.till&&!o.fame&&!o.down&&!o.contract)return ''
    let said='';f.does(who,(b,note)=>{
      if(o.till){b.till-=o.till;note(o.till>0?'damage':'jaam',-o.till,1)}
      if(o.fame)b.fame=Math.max(0,Math.min(100,b.fame+o.fame))
      if(o.contract)said=S.loses(b,now)
      if(o.down){const l=b.lorries.length>1&&b.lorries.find(l=>!(l.down>now)&&!b.rounds.some(r=>r.m===l.i));if(l)l.down=now+DAY;else if(o.idle)said=o.idle;else{b.fame=Math.max(0,b.fame-5);o.said='Ainsat autot nad ära ei võtnud. Pool purki küll, ja kõik naabrid nägid.'}}
      return {ok:true}
    },now);return said
  }
  const me={
    state:load,
    // What the owner's page hears; null before it has begun.
    view(who,now=Date.now()){const s=load(who);return s&&{done:s.done,chose:s.chose,open:S.openOf(s),call:s.call,worker:s.worker,end:s.end,...s.said?.length&&{said:s.said},...s.end==='pere'&&{pere:family(who,s,now)},...(s.end==='aus'||s.aus)&&{aus:clean(who,s,now)}}},
    choseOf(who,now=Date.now()){const s=load(who);return s?{...s.chose,...s.end==='pere'&&F.hints(s.pere&&F.cool(s.pere,now)),...S.nextOf(s)===C.LAST&&C.hints(s.chose,s.aus)}:{}},
    workerOf:who=>load(who)?.worker||helper,
    may(who,id,now=Date.now()){const s=load(who);return !!s&&f.has(who)&&(S.openOf(s)===id||s.end==='pere'&&!!s.pere&&F.mayAgain(s.pere,id,s.done,now)||s.end==='aus'&&C.mayAgain(s.aus,id,s.done,now))},
    // Looks whether the phone rings now. True when it does.
    ready(who,now){
      if(now<(cache.get(who)||0))return false
      cache.set(who,now+LOOK)
      const s=load(who);if(s?.call||s&&(!S.nextOf(s)||now<s.next)||!f.rowOf(who))return false
      if(s?.pere&&F.left(s.pere,s.done,holds(who)))return false // B2110
      if(s&&S.nextOf(s)===C.LAST&&(C.mustStop(s.chose,s.aus)||s.aus&&s.end==='aus'&&C.left(s.aus,s.done)))return false // B2111
      const b=f.view(who,now);if(!b||b.rest)return false
      if(!s&&!S.ripe(b,new Set(b.book.filter(l=>l.kind==='sales').map(l=>l.day)).size))return false
      return me.ring(who,now,s||S.fresh(now),b)
    },
    ring(who,now,s=load(who)||S.fresh(now),b=f.view(who,now)){
      const id=S.nextOf(s);if(!id)return false
      save(who,{...s,...s.end==='pere'&&{pere:s.pere||F.fresh(now)},...s.end==='aus'&&{aus:s.aus||C.fresh(now)},call:{id,at:now,heard:false},worker:s.worker||workerFor(b)},now);return true
    },
    heard(who,now){const s=load(who);if(!s?.call||s.call.heard)return false;save(who,{...s,call:{...s.call,heard:true}},now);return true},
    // The owner has won a mission: the state after it, or null when there is nothing new.
    won(who,id,chose,now){
      return money.batch(()=>{
        const was=load(who)||S.fresh(now),s=S.won(was,id,chose,now),again=s===was&&(!!was.pere&&F.mayAgain(was.pere,id,was.done,now)||was.end==='aus'&&C.mayAgain(was.aus,id,was.done,now));if(s===was&&!again)return null
        // B2110: a job done again is not remembered, only what it brings counts.
        const l=again?F.effects['tasu:'+chose.tasu]&&id==='kaitse'&&chose.tasu!=='leping'?['tasu:'+chose.tasu]:[]:S.news(was,chose);let said=[],pere=s.pere
        if(s.end==='pere'){const r=F.done(s.pere||F.fresh(now),id,{...s.chose,...S.clean(chose)},!again,now,{luck:luck()});pere=r.p;said=r.said}
        let aus=s.aus;if(s.end==='aus'&&C.order.includes(id)){const r=C.done(s.aus||C.fresh(now),id,{...s.chose,...chose},!again,now);aus=r.p;said=r.said;if(r.cents)pays(who,r.cents,1,now)} // B2111
        const wrong=id==='reetur'&&pere.named&&!pere.named.right?pere.named.who:''
        // Whoever worked beside the owner is gone when they were blamed for nothing, and when they talked and were not forgiven.
        const left=id==='reetur'&&pere.named&&(wrong==='tootaja'||F.gone(pere,'tootaja'));let worker=s.worker||helper
        if(l.length||wrong||left)f.does(who,(b,note)=>{said=[...said,...S.touch(b,l,now,note),...wrong&&[F.blame(b,wrong,worker.name)]||[],...left&&wrong!=='tootaja'&&[F.leaves(b,worker.name)]||[]].filter(Boolean);return {ok:true}},now)
        if(left){const n=workerFor(f.view(who,now));worker=n.name!==worker.name?n:worker.name===helper.name?second:helper}
        return save(who,{...s,said,...pere&&{pere},...aus&&{aus},worker},now)
      })
    },
    // B2110: what a mission of the family's road hears back when something is decided in it (server/mission.mjs answers).
    // B2111: chose: what this run has decided so far.
    answers(who,part,pick,chose={}){const s=load(who);return s&&(F.answers(s.pere,part,pick)||(part==='lubadus'?C.answers(chose,part,pick,deedsOf(f.view(who,Date.now()))):null))},
    // The boss's people are back ('back'), or somebody is at the door ('door'): '' when there is nothing to hear.
    stirs(who,now){
      if(now<(stirred.get(who)||0))return ''
      stirred.set(who,now+STIR)
      const s=load(who);if(!s)return ''
      if(S.nextOf(s)===C.LAST&&C.mustStop(s.chose,s.aus)&&s.aus?.event?.id!==C.STOP&&!s.call){save(who,{...s,aus:{...s.aus||C.fresh(now),event:{id:C.STOP,at:now}}},now);return 'door'} // B2111
      if(s.end==='aus'&&s.aus){
        const b=f.view(who,now);if(!b||b.rest)return ''
        const r=C.back(s.aus,s.chose,volts(b),now),p=C.notice(r?r.p:s.aus,now,f.rowOf(who))
        if(!r&&p===s.aus)return ''
        return money.batch(()=>{if(r&&!pays(who,r.cents,r.fame,now))return '';save(who,{...s,aus:p},now);return r?'back':'door'})
      }
      if(!s.pere)return ''
      const r=F.back(s.pere,s.chose,holds(who),now),p=F.notice(F.cool(r?r.p:s.pere,now),now)
      if(!r&&p.event?.id===s.pere.event?.id)return ''
      save(who,{...s,pere:{...p,...r&&{tale:r.said}}},now);return r?'back':'door'
    },
    // The owner does something on this road: {op: 'wash', n} | {op: 'meet', way} | {op: 'send', job, who}, key: their mark, so that it counts once.
    // {ok, said} or {error}.
    act(who,o,now){
      return money.batch(()=>{
        const s=load(who),p=s?.pere;if(!p||typeof o?.key!=='string'||o.key.length>40)return {error:'Seda ei saa praegu teha'}
        if(p.key===o.key)return {ok:true}
        const put=(p,said)=>{save(who,{...s,pere:{...p,key:o.key}},now);return {ok:true,said}}
        if(o.op==='wash'){
          if(F.rankOf(s.done)<2)return {error:'Raamatuid sulle veel ei näidata'}
          const b=f.view(who,now);if(!b||b.rest)return {error:'Firma on kinni'}
          const r=F.wash(p,o.n,{day:day(now),limit:limitOf(s,b),chose:s.chose,now});if(r.error)return r
          if(!f.does(who,(b,note)=>{b.till+=r.cents;note('erivedu',r.cents,1);return {ok:true}},now)?.ok)return {error:'Firma on kinni'}
          return put(r.p,r.said)
        }
        if(o.op==='meet'){const r=F.meet(p,o.way,now);if(r.error)return r;const more=costs(who,r,now);return put(r.p,[r.said,more].filter(Boolean).join(' '))}
        if(o.op==='send'){const r=F.send(p,o,s.done,now);return r.error?r:put(r.p,'Nad läksid. Keegi unustas autovõtmed ja tuli tagasi.')}
        return {error:'Seda ei saa praegu teha'}
      })
    },
    // B2111: the owner does something on the honest road: {op: 'run', line, to} | {op: 'meet', way} | {op: 'buy', what} | {op: 'town', id, how}, key.
    deed(who,o,now){
      return money.batch(()=>{
        const s=load(who),p=s?.aus;if(!p||typeof o?.key!=='string'||o.key.length>40)return {error:'Seda ei saa praegu teha'}
        if(p.key===o.key)return {ok:true}
        if(s.end!=='aus'&&o.op!=='meet')return {error:'Seda ei saa praegu teha'}
        const b=f.view(who,now);if(!b||b.rest)return {error:'Firma on kinni'}
        const put=(p,said)=>{save(who,{...s,aus:{...p,key:o.key}},now);return {ok:true,said}}
        if(o.op==='meet'){const r=C.meet(p,o.way,now,deedsOf(b));if(r.error)return r;if(r.down)r.idle='Ainus auto pidi sõitma, nii et valvasid sina. Öö oli pikk ja tähed olid ilusad.';const more=costs(who,r,now);return put(r.p,[r.said,more].filter(Boolean).join(' '))}
        const r=o.op==='run'?C.run(p,{line:o.line??null,to:o.to},now):o.op==='buy'?C.buy(p,o.what):o.op==='town'?C.town(p,o,s.done):{error:'Seda ei saa praegu teha'}
        if(r.error)return r
        if(r.till&&b.till<r.till)return {error:'Kassas ei jätku raha · vaja €'+r.till/100}
        if((r.till||r.fame||r.volts)&&!pays(who,-(r.till||0),r.fame,now,'kit',b=>{if(r.volts)b.volt=1}))return {error:'Firma on kinni'}
        return put(r.p,r.said)
      })
    },
    forget(who){cache.delete(who);stirred.delete(who)},
    // A test server: a story that stands somewhere, and what its end left in the firm.
    set:(who,o,now)=>{if(C.ends[o.chose?.ots])f.does(who,(b,note)=>{C.effects['ots:'+o.chose.ots](b,now,note);return {ok:true}},now);return save(who,{...S.fresh(now),worker:workerFor(f.view(who,now)),...load(who),...o},now)}
  }
  return me
}
