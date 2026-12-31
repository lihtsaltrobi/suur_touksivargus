// B1943: fishing on the server (public/fish-rules.js has the waters, the fish and the fight). The server draws what is on
// the hook when the bait falls in, by its own clock, sky and copy of the player, and says no more than the float shows
// until it is out; the page plays the fight and says how it ended. So a fish that cannot live there, or is too big, or
// came too soon, is never counted. The book of catches lies in the graffiti database file: for each identity the number
// and the biggest of each kind.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import * as F from '../public/fish-rules.js'
import {tidyName} from '../public/scores-rules.js'

export function fishBook(path=':memory:'){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'fish',[`CREATE TABLE IF NOT EXISTS fish(who TEXT NOT NULL, kind TEXT NOT NULL, name TEXT NOT NULL, n INTEGER NOT NULL, kg REAL NOT NULL, cm REAL NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,kind));
    CREATE INDEX IF NOT EXISTS fish_kg ON fish(kind,kg DESC)`])
  const one=db.prepare('SELECT n,kg,cm,at FROM fish WHERE who=? AND kind=?'),mine=db.prepare('SELECT kind,n,kg,cm,at FROM fish WHERE who=?')
  const put=db.prepare('INSERT INTO fish(who,kind,name,n,kg,cm,at) VALUES (?,?,?,?,?,?,?) ON CONFLICT(who,kind) DO UPDATE SET name=excluded.name,n=excluded.n,kg=excluded.kg,cm=excluded.cm,at=excluded.at')
  const first=db.prepare('SELECT who,name,kg,cm FROM fish WHERE kind=? ORDER BY kg DESC,at ASC LIMIT 1'),top=db.prepare('SELECT who,kind,name,kg,cm FROM fish ORDER BY kg DESC,at ASC LIMIT 10')
  const row=(r,uid)=>({name:r.name,kg:r.kg,cm:r.cm,...r.who===uid&&{you:true}})
  const all=db.prepare('SELECT SUM(n) AS n,MAX(kg) AS kg FROM fish WHERE who=?') // B2227
  return {
    sum:uid=>{const r=all.get(uid);return r?.n?{n:r.n,kg:r.kg}:null},
    // One more fish: {first: the first of its kind, record: the own biggest, top: the biggest anybody has}.
    add(uid,name,kind,kg,cm,now){
      const was=one.get(uid,kind),lead=first.get(kind),book=was?{[kind]:{...was}}:{},r=F.gather(book,kind,kg,cm,now),b=book[kind]
      put.run(uid,kind,tidyName(name),b.n,b.kg,b.cm,b.at)
      return {...r,best:b.kg,n:b.n,top:r.record&&(!lead||kg>lead.kg)}
    },
    view(uid){
      const lead={}
      for(const k of F.names){const r=first.get(k);if(r)lead[k]=row(r,uid)}
      return {mine:Object.fromEntries(mine.all(uid).filter(r=>F.kinds[r.kind]).map(({kind,...r})=>[kind,r])),lead,top:top.all().map(r=>({kind:r.kind,...row(r,uid)}))}
    },
    close:()=>db.close()
  }
}

const fair=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b
const early=150,lateBy=700,rest=600 // ms the word may be ahead of or behind the bite, and between two casts
// here(now): F.nowAt(). open: a DEBUG or test server, where a page may ask for a fish (dev/fish-check.mjs).
export function fishery({book,here,random=Math.random,open=false}){
  const lines=new Map(),wishes=new Map(),last=new Map()
  const on=p=>p.room==='city'&&!p.ride&&!p.seat&&!p.swimming
  function cast(p,o,now){
    const id=F.spotAt(p,1.5),s=F.spots[id]
    if(!s||!on(p))return {error:'Siin ei saa püüda'}
    if(now-(last.get(p.uid)||0)<rest)return {error:'Oota hetk'}
    const n=here(now),ice=F.icy(id,n.season);let r,sign,at
    if(ice){
      if(!fair(o.r,0,1))return {error:'Nöör läks sõlme'}
      r=o.r;at=F.holeOf(s);sign=F.schoolDeep(id,r,now,n)?.sign||null
    }else{
      if(!Array.isArray(o.at)||!o.at.every(v=>fair(v,-1e6,1e6)))return {error:'Nöör läks sõlme'}
      at={x:o.at[0],z:o.at[1]}
      const a=F.local(s,p),b=F.local(s,at),d=Math.hypot(b.u-a.u,b.v-a.v)
      if(d>s.reach[1]+1.5||b.v-a.v<s.reach[0]*Math.cos(F.aimMost)-1.5||Math.abs(Math.atan2(b.u-a.u,b.v-a.v))>F.aimMost+.2)return {error:'Nii kaugele ei ulatu'}
      r=F.farness(s,at);sign=F.schoolAt(id,at,now,n)?.sign||null
    }
    let c=F.draw(id,r,n,sign,random);const w=wishes.get(p.uid)
    if(w){wishes.delete(p.uid);c={name:w.name,kg:w.kg,cm:F.kinds[w.name]?F.lengthOf(w.name,w.kg):0}}
    const b=F.biteOf(c.name,sign,random),q=F.local(s,at),me=F.local(s,p),d=ice?F.depthAt(s,r)*2+4:Math.hypot(q.u-me.u,q.v-me.v)
    const why=c.kg?F.letGo(c.name,c.cm,id,n):null,line={spot:id,...c,...why&&{why},x:at.x,z:at.z,d:Math.round(d*100)/100,bite:now+Math.round(b.at*1000),ice,power:F.strength(c.name,c.kg),seed:Math.floor(random()*1e9)}
    lines.set(p.uid,line);last.set(p.uid,now)
    return {cast:{x:at.x,z:at.z,d:line.d,ice,bite:line.bite,how:b.how,nibbles:b.nibbles.map(t=>now+Math.round(t*1000)),among:!!sign}}
  }
  function strike(p,now){
    const l=lines.get(p.uid)
    if(!l||l.hooked)return {}
    if(now<l.bite-early){lines.delete(p.uid);return {lost:'early'}}
    if(now>l.bite+F.window*1000+lateBy){lines.delete(p.uid);return {lost:'late'}}
    if(!l.power)return out(p,l,now)
    l.hooked=now
    return {fight:{d:l.d,power:l.power,seed:l.seed,to:F.spots[l.spot].side,ice:l.ice}}
  }
  function out(p,l,now){
    lines.delete(p.uid)
    // B2105: what may not be kept (undersized, its closed days, protected) goes back: no pay and no record, but it was seen.
    const back=!!l.why,pay=back?0:F.payOf(l.name,l.kg,l.cm),got={name:l.name,kg:l.kg,cm:l.cm,pay,...back&&{back:F.whyBack(l.why,l.name,l.spot)}}
    return {got:!l.kg||back?got:{...got,...book.add(p.uid,p.name,l.name,l.kg,l.cm,now)},count:!!l.kg&&!back}
  }
  return {
    cast,strike,
    land(p,now){
      const l=lines.get(p.uid)
      if(!l?.hooked)return {}
      const near=F.spotAt(p,2.5)===l.spot&&on(p)
      if(!near||now-l.hooked<F.soonest(l.d)*1000||now-l.hooked>(F.fight.longest+10)*1000){lines.delete(p.uid);return {lost:'slack'}}
      return out(p,l,now)
    },
    drop(uid){return lines.delete(uid)},
    line:uid=>lines.get(uid)||null,
    book:uid=>book.view(uid),
    wish(uid,o){if(open&&o&&F.known(o.name)&&fair(o.kg,0,50))wishes.set(uid,{name:o.name,kg:F.kinds[o.name]?o.kg:0})},
    tick(now){
      for(const [uid,l] of lines)if(now>(l.hooked||l.bite)+(F.fight.longest+20)*1000)lines.delete(uid)
      for(const [uid,t] of last)if(now-t>60e3)last.delete(uid)
    }
  }
}
