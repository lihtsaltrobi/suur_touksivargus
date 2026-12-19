// B1520: Tõuksi Tõde (public/news-rules.js), the phone's news. The server's own handlers call report() for what
// they judged themselves; no packet from a client makes a story. The latest news.keep items are kept in the
// graffiti database (a ring), so the paper survives a restart. The per-player limits are kept in memory by the
// player's server identity (key), which never leaves the server: a player gets at most news.perPlayer stories
// in news.window, and the same story again in that time replaces the old item with a "jälle" one.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {news,write,nextFiller} from '../public/news-rules.js'

export function newsDesk(path=':memory:',{rand=Math.random,now=Date.now()}={}){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=1000')
  migrate(db,'news',[`
    CREATE TABLE IF NOT EXISTS news(id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER, kind TEXT, section TEXT, headline TEXT, body TEXT, who TEXT)`]) // B1621: step 1 is the schema from before the ledger
  const q={
    put:db.prepare('INSERT INTO news(at,kind,section,headline,body,who) VALUES (?,?,?,?,?,?)'),
    drop:db.prepare('DELETE FROM news WHERE id=?'),
    trim:db.prepare('DELETE FROM news WHERE id NOT IN (SELECT id FROM news ORDER BY id DESC LIMIT ?)'),
    list:db.prepare('SELECT id,at,kind,section,headline,body,who FROM news ORDER BY id DESC LIMIT ?'),
    last:db.prepare('SELECT MAX(at) AS at FROM news')
  }
  const shown=r=>({id:r.id,at:r.at,kind:r.kind,section:r.section||undefined,headline:r.headline,body:r.body||undefined,who:r.who||undefined})
  function store(s,t){
    const id=Number(q.put.run(t,s.kind,s.section||'',s.headline,s.body||'',s.who||'').lastInsertRowid)
    q.trim.run(news.keep)
    return {id,at:t,kind:s.kind,section:s.section,headline:s.headline,body:s.body,who:s.who}
  }
  const recent=new Map() // key -> [{kind,at,id,n}] in the window
  const once=new Set() // stories told once (a week's election, a sea-boss run)
  const deck=[]
  let lastFill=0
  function fill(t){const item=store(nextFiller(deck,rand),t);lastFill=t;return {item}}
  // An empty paper (a new database) starts with a few world stories, a little apart.
  if(!q.list.all(1).length)for(const ago of [40,25,10])fill(now-ago*60000)
  return {
    // kind and o (names, amounts) from a server handler. o.key: the player's server identity for the limits,
    // o.once: tell this story only once. Returns {item, drop?} to send to everyone, or null.
    report(kind,o={},t=Date.now()){
      if(o.once){if(once.has(o.once))return null}
      const key=typeof o.key==='string'&&o.key?o.key:null
      let list=[]
      if(key){
        list=(recent.get(key)||[]).filter(r=>t-r.at<news.window)
        recent.set(key,list)
        const same=list.find(r=>r.kind===kind)
        if(same){
          if(t-same.at<news.again)return null
          const s=write(kind,o,same.n+1,rand)
          if(!s)return null
          q.drop.run(same.id)
          const item=store(s,t),drop=same.id
          Object.assign(same,{at:t,id:item.id,n:same.n+1})
          return {item,drop}
        }
        if(list.length>=news.perPlayer)return null
      }
      const s=write(kind,o,1,rand)
      if(!s)return null
      if(o.once)once.add(o.once)
      const item=store(s,t)
      if(key)list.push({kind,at:t,id:item.id,n:1})
      // Tidy the limits now and then.
      if(recent.size>500)for(const [k,v] of recent)if(!v.some(r=>t-r.at<news.window))recent.delete(k)
      return {item}
    },
    // Every so often a world story, when the paper has been quiet for a while. Returns {item} or null.
    tick(t=Date.now()){
      if(t-lastFill<news.filler)return null
      if(t-(q.last.get().at||0)<news.quiet)return null
      return fill(t)
    },
    list:(n=news.keep)=>q.list.all(Math.min(n,news.keep)).map(shown),
    close:()=>db.close()
  }
}
