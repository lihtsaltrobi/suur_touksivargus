// B1585: the story „Kuldne Tõuks“ per identity (public/story-rules.js), kept in the graffiti database file like
// Jasper's list: how many chapters are done and which scenes were played. The jobs themselves are judged where they
// always were; did() only moves the story on when the job is the current chapter's.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {tidy,see,advance} from '../public/story-rules.js'

export function storyStore(path=':memory:'){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'story',[`
    CREATE TABLE IF NOT EXISTS story(who TEXT PRIMARY KEY, step INTEGER NOT NULL, seen TEXT NOT NULL, at INTEGER NOT NULL)`]) // B1621: step 1 is the schema from before the ledger
  const get=db.prepare('SELECT step,seen FROM story WHERE who=?')
  const put=db.prepare('INSERT INTO story(who,step,seen,at) VALUES (?,?,?,?) ON CONFLICT(who) DO UPDATE SET step=excluded.step,seen=excluded.seen,at=excluded.at')
  function load(who){
    const r=get.get(who)
    let seen=[];try{seen=JSON.parse(r?.seen||'[]')}catch{}
    return tidy({step:r?.step??0,seen})
  }
  const save=(who,s,now)=>{put.run(who,s.step,JSON.stringify(s.seen),now);return s}
  return {
    close:()=>db.close(),
    view:who=>load(who),
    // A scene played or skipped.
    see(who,id,now){const s=load(who),t=see(s,id);return t.seen.length===s.seen.length?s:save(who,t,now)},
    // A chapter's job done: {view, advanced}.
    did(who,id,now){const r=advance(load(who),id);if(r.advanced)save(who,r.state,now);return {view:r.state,advanced:r.advanced}},
  }
}
