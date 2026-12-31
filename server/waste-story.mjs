// B2109: the story of a player's own waste firm (public/waste-story-rules.js, docs/waste-story.md), kept per identity in the graffiti
// database beside the firm, whose connection and transaction it shares: a mission's decisions and what they do to the firm are one write,
// and count once however often the end of a run is told. A row is made when the story begins: six contracts, a good name, five days
// with work done. A call that nobody answers waits.
import {migrate} from './migrate.mjs'
import * as S from '../public/waste-story-rules.js'
import {who as staffOf} from '../public/business-staff.js'
const LOOK=30e3 // so often one player's firm is looked at
// Who comes when the firm has nobody on its list: one who only helps out.
const helper={name:'Rein',look:3,profile:{model:0,skin:0,hair:0,hairColor:3,gear:3,fit:[7,10,1,2,2,2],bag:3,jewel:0,tall:5,mass:7}}

// firms: server/business.mjs, .jaatmed is the waste firm.
export function wasteStory(money,firms){
  const db=money.db,f=firms.jaatmed,cache=new Map()
  migrate(db,'waste_story',['CREATE TABLE waste_story(who TEXT PRIMARY KEY, state TEXT NOT NULL, at INTEGER NOT NULL)'])
  const q={get:db.prepare('SELECT state FROM waste_story WHERE who=?'),put:db.prepare('INSERT INTO waste_story(who,state,at) VALUES (?,?,?) ON CONFLICT(who) DO UPDATE SET state=excluded.state,at=excluded.at')}
  const load=who=>{const r=q.get.get(who);return r?{...S.fresh(0),...JSON.parse(r.state)}:null}
  const save=(who,s,now)=>{q.put.run(who,JSON.stringify(s),now);return s}
  const workerFor=b=>{const p=b?.people?.[0];if(!p)return helper;const m=staffOf(b,p);return {name:m.first,look:m.model??0,profile:m.profile}}
  const me={
    state:load,
    // What the owner's page hears; null before it has begun.
    view(who){const s=load(who);return s&&{done:s.done,chose:s.chose,open:S.openOf(s),call:s.call,worker:s.worker,end:s.end,...s.said?.length&&{said:s.said}}},
    choseOf:who=>load(who)?.chose||{},
    workerOf:who=>load(who)?.worker||helper,
    may(who,id){const s=load(who);return !!s&&S.openOf(s)===id&&f.has(who)},
    // Looks whether the phone rings now. True when it does.
    ready(who,now){
      if(now<(cache.get(who)||0))return false
      cache.set(who,now+LOOK)
      const s=load(who);if(s?.call||s&&(!S.nextOf(s)||now<s.next)||!f.rowOf(who))return false
      const b=f.view(who,now);if(!b||b.rest)return false
      if(!s&&!S.ripe(b,new Set(b.book.filter(l=>l.kind==='sales').map(l=>l.day)).size))return false
      return me.ring(who,now,s||S.fresh(now),b)
    },
    ring(who,now,s=load(who)||S.fresh(now),b=f.view(who,now)){
      const id=S.nextOf(s);if(!id)return false
      save(who,{...s,call:{id,at:now,heard:false},worker:s.worker||workerFor(b)},now);return true
    },
    heard(who,now){const s=load(who);if(!s?.call||s.call.heard)return false;save(who,{...s,call:{...s.call,heard:true}},now);return true},
    // The owner has won a mission: the state after it, or null when there is nothing new.
    won(who,id,chose,now){
      return money.batch(()=>{
        const was=load(who)||S.fresh(now),s=S.won(was,id,chose,now);if(s===was)return null
        const l=S.news(was,chose);let said=[]
        if(l.length)f.does(who,b=>{said=S.touch(b,l,now);return {ok:true}},now)
        return save(who,{...s,said,worker:s.worker||helper},now)
      })
    },
    forget:who=>cache.delete(who),
    // A test server: a story that stands somewhere.
    set:(who,o,now)=>save(who,{...S.fresh(now),worker:workerFor(f.view(who,now)),...load(who),...o},now)
  }
  return me
}
