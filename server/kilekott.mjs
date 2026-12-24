// B913: the story "Kilekott" (public/kilekott-rules.js): how far each identity is and what they chose, in the graffiti
// database file. The server's own copy of the player says where they stand; the parts go in order and the choice is made once.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {S,refuse,choices} from '../public/kilekott-rules.js'

export function kilekottStore(path=':memory:',money){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'kilekott',['CREATE TABLE IF NOT EXISTS kilekott(who TEXT PRIMARY KEY, step INTEGER NOT NULL, choice TEXT NOT NULL, at INTEGER NOT NULL)'])
  const get=db.prepare('SELECT step,choice FROM kilekott WHERE who=?')
  const put=db.prepare('INSERT INTO kilekott(who,step,choice,at) VALUES (?,?,?,?) ON CONFLICT(who) DO UPDATE SET step=excluded.step,choice=excluded.choice,at=excluded.at')
  const view=who=>{const r=get.get(who);return {step:r?.step||0,choice:choices.includes(r?.choice)?r.choice:''}}
  return {
    view,close:()=>db.close(),
    // p: the server's player; friends: the members of the same gang who are online. Returns {error} or {view, choice, money, with}.
    act(p,what,choice,friends,now){
      const s=view(p.uid),error=refuse(s,p,what,choice)
      if(error)return {error}
      let paid=null
      if(what==='give'&&choice==='keep'&&!(paid=money.earn(p.uid,S.keep,now,'kilekott')))return {error:'money'}
      put.run(p.uid,s.step+1,what==='give'?choice:'',now)
      const along=[]
      if(what!=='give')for(const q of friends){
        if(!q.uid||q.uid===p.uid||along.some(o=>o.uid===q.uid)||q.room!=='city'||!(Math.hypot(q.x-p.x,q.z-p.z)<=S.crew))continue
        const o=view(q.uid)
        if(o.step!==s.step||o.choice)continue
        put.run(q.uid,o.step+1,'',now);along.push(q)
      }
      return {view:view(p.uid),choice:what==='give'?choice:'',money:paid,along}
    }
  }
}
