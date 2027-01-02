// B2411: who has taken a picture of which known place (public/sight-rules.js). The page says „these places are in my picture"; whether they were is the
// page's to judge (the picture never comes here), here the player's own place and the distance are looked at, and each place pays once to one identity.
// It lies in the nature book's tables (server/nature.mjs) as the book 'sight', with the rare pictures, the steps and the whole counties as things had.
import {migrate} from './migrate.mjs'
import {DatabaseSync} from 'node:sqlite'
import * as R from '../public/sight-rules.js'

export function sightWorn(path=':memory:'){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'sights',['CREATE TABLE IF NOT EXISTS sight_worn(who TEXT PRIMARY KEY, county TEXT NOT NULL) WITHOUT ROWID'])
  const get=db.prepare('SELECT county FROM sight_worn WHERE who=?'),put=db.prepare('INSERT INTO sight_worn(who,county) VALUES (?,?) ON CONFLICT(who) DO UPDATE SET county=excluded.county'),off=db.prepare('DELETE FROM sight_worn WHERE who=?')
  return {get:who=>get.get(who)?.county||'',set:(who,c)=>{if(c)put.run(who,c);else off.run(who)},close:()=>db.close()}
}
const SLACK=25,MOST=4 // the camera stands behind the player, and a packet is late; places in one picture
// store: natureBook(). worn: sightWorn(). here(now): nowAt() of fish-rules.js. money: {once(who,key,n,now,reason)}.
export function sightDesk({store,worn,here,money}){
  const have=who=>Object.keys(store.view(who,'sight').seen).filter(R.sightOf)
  const pay=(who,key,n,now)=>money.once(who,'sight:'+key,n,now,'nature')
  return {
    view(who){const got=store.got(who,'sight');return {have:have(who),rare:got.filter(w=>w.startsWith('rare:')).map(w=>w.slice(5)),worn:worn.get(who)}},
    // Which title is worn: a whole county of theirs, or none.
    worn:who=>worn.get(who),
    wear(who,c){
      if(c!==''&&!(R.isCounty(c)&&R.whole(c,have(who))))return false
      worn.set(who,c);return true
    },
    // A picture with the places ids in it. Answers {got:[{id, pay, rare}], step, counties, n, state} or null; got has only what is new.
    snap(p,ids,now){
      if(p.room!=='city'||!p.uid||!Array.isArray(ids))return null
      const list=[...new Set(ids.slice(0,MOST))].map(R.sightOf).filter(s=>s&&Math.hypot(p.x-s.x,p.z-s.z)<R.farOf(s)+s.h/2+SLACK)
      if(!list.length)return null
      const sky=here(now),had=have(p.uid),got=[],counties=[];let state,n=had.length
      for(const s of list){
        const first=!had.includes(s.id),kind=R.rareOf(s,sky),rare=kind&&store.give(p.uid,'sight','rare:'+s.id+':'+kind,now)?kind:null
        let sum=0
        if(first){store.see(p.uid,'sight',s.id,now);had.push(s.id);n++;const q=pay(p.uid,s.id,R.pay(s),now);if(q){sum+=q.n;state=q.state}}
        if(rare){const q=pay(p.uid,s.id+':'+kind,R.RARE,now);if(q){sum+=q.n;state=q.state}}
        if(first||rare)got.push({id:s.id,first,pay:sum,rare})
        if(first&&R.whole(s.county,had)&&store.give(p.uid,'sight','county:'+s.county,now))counties.push(s.county)
      }
      // The steps of the book pay by themselves: there is no desk to go to.
      let step=null
      for(const [m,euros] of R.steps)if(n>=m&&store.give(p.uid,'sight','step:'+m,now)){const q=pay(p.uid,'step:'+m,euros,now);step={n:m,pay:q?.n||0};if(q)state=q.state}
      return {got,step,counties,n,state}
    }
  }
}
