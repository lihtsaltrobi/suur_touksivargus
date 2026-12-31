// B2102: the explorer: which streets each identity has been on. The server looks where its own copy of every player is once a
// second and works out the street itself (explorer-find.mjs); the page only shows. What counts is explorer.json.gz
// (tools/pack-explorer.mjs). A street is kept under a number made of its name and settlement, so a new map leaves what was
// found as it was, and a prize once given stays.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {latest} from './far-streets.mjs'
import {settlement} from './areas.mjs'
import {streetOf,idOf} from './explorer-find.mjs'
import {mondayOf,dayOf} from './economy.mjs'
import {ON,FASTEST,markAt,roundAt,prizeOf,prized} from '../public/explorer-rules.js'

// towns: [{county,name,id,streets:[[name,metres,lines]],ids,box}]; at: a street's number -> [town, street].
export function catalogue(file=new URL('./explorer.json.gz',import.meta.url)){
  const text=gunzipSync(readFileSync(file)),at=new Map(),byId=new Map()
  const towns=JSON.parse(text).towns.map(([county,name,streets],k)=>{
    const ids=streets.map(s=>idOf(county,name,s[0])),box=[Infinity,Infinity,-Infinity,-Infinity],id=idOf(county,name,'')
    ids.forEach((v,i)=>at.set(v,[k,i]));byId.set(id,k)
    for(const s of streets)for(const flat of s[2]){let x=0,z=0;for(let q=0;q<flat.length;q+=2){x+=flat[q];z+=flat[q+1];box[0]=Math.min(box[0],x);box[1]=Math.min(box[1],z);box[2]=Math.max(box[2],x);box[3]=Math.max(box[3],z)}}
    return {county,name,id,streets,ids,box}
  })
  const v=createHash('sha1').update(text).digest('hex').slice(0,8)
  return {v,towns,at,byId,total:at.size,
    list:JSON.stringify({v,towns:towns.map(t=>[t.name,t.county,t.streets.length,...t.box])}),
    town:k=>towns[k]&&JSON.stringify({v,streets:towns[k].streets})}
}

export function explorerBook(path=':memory:',map=catalogue()){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'explorer',[`
    CREATE TABLE IF NOT EXISTS explorer_streets(who TEXT NOT NULL, street INTEGER NOT NULL, town INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,street)) WITHOUT ROWID;
    CREATE INDEX IF NOT EXISTS explorer_town ON explorer_streets(town,who);
    CREATE INDEX IF NOT EXISTS explorer_at ON explorer_streets(at);
    CREATE TABLE IF NOT EXISTS explorer_done(who TEXT NOT NULL, town INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,town)) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS explorers(who TEXT PRIMARY KEY, name TEXT NOT NULL, worn INTEGER NOT NULL DEFAULT 0) WITHOUT ROWID`])
  const put=db.prepare('INSERT OR IGNORE INTO explorer_streets(who,street,town,at) VALUES (?,?,?,?)')
  const all=db.prepare('SELECT street,at FROM explorer_streets WHERE who=? ORDER BY at')
  const known=db.prepare('INSERT INTO explorers(who,name) VALUES (?,?) ON CONFLICT(who) DO UPDATE SET name=excluded.name WHERE name<>excluded.name')
  const one=db.prepare('SELECT name,worn FROM explorers WHERE who=?'),wear=db.prepare('UPDATE explorers SET worn=? WHERE who=?')
  const finish=db.prepare('INSERT OR IGNORE INTO explorer_done(who,town,at) VALUES (?,?,?)'),done=db.prepare('SELECT town,at FROM explorer_done WHERE who=? ORDER BY at')
  const firstOf=db.prepare('SELECT d.who,e.name,d.at FROM explorer_done d LEFT JOIN explorers e ON e.who=d.who WHERE d.town=? ORDER BY d.at,d.who LIMIT 1')
  const rows=(where)=>`SELECT s.who,e.name,COUNT(*) AS n,MAX(s.at) AS last FROM explorer_streets s LEFT JOIN explorers e ON e.who=s.who WHERE ${where} GROUP BY s.who ORDER BY n DESC,last,s.who`
  const boards={all:db.prepare(rows('s.at>=?')),town:db.prepare(rows('s.at>=? AND s.town=?'))}
  // What one identity has: read once, then kept while it is about.
  const minds=new Map()
  function mind(who){
    let m=minds.get(who)
    if(m){minds.delete(who);minds.set(who,m);return m}
    m={has:new Set(),towns:new Map(),order:[],done:new Set(done.all(who).map(r=>r.town))}
    for(const r of all.all(who)){const at=map.at.get(r.street);if(at)note(m,r.street,at)}
    minds.set(who,m);if(minds.size>300)minds.delete(minds.keys().next().value)
    return m
  }
  function note(m,id,[k,i]){m.has.add(id);if(!m.towns.has(k))m.towns.set(k,[]);m.towns.get(k).push(i);m.order.push([k,i])}
  const weekStart=now=>Date.parse(mondayOf(dayOf(now))+'T00:00:00+02:00')
  const cache=new Map()
  const many=db.prepare('SELECT COUNT(*) AS n FROM explorer_streets WHERE who=?') // B2227
  return {
    map,sum:who=>many.get(who).n,
    has:(who,id)=>mind(who).has.has(id),
    // A street found: what to tell its finder, or null when it was known or does not count.
    // {k, i, n: streets in all, tn: of this settlement, mark?, round?, done?: {prize, first}}
    found(who,name,id,now){
      const at=map.at.get(id),m=mind(who)
      if(!at||m.has.has(id))return null
      const t=map.towns[at[0]]
      let end=null
      db.exec('BEGIN IMMEDIATE')
      try{
        known.run(who,String(name||'?').slice(0,40))
        if(!put.run(who,id,t.id,now).changes){db.exec('COMMIT');minds.delete(who);return null}
        const tn=(m.towns.get(at[0])?.length||0)+1
        if(tn===t.streets.length&&finish.run(who,t.id,now).changes)end={prize:prizeOf(t.name,t.streets.length),first:firstOf.get(t.id).who===who}
        db.exec('COMMIT')
      }catch(e){db.exec('ROLLBACK');minds.delete(who);throw e}
      note(m,id,at);if(end)m.done.add(t.id)
      const tn=m.towns.get(at[0]).length
      return {k:at[0],i:at[1],n:m.has.size,tn,mark:markAt(tn,t.streets.length)||undefined,round:roundAt(m.has.size)||undefined,done:end||undefined}
    },
    view(who){
      const m=mind(who),towns=[...m.done].map(id=>map.byId.get(id)).filter(k=>k!==undefined)
      return {v:map.v,n:m.has.size,total:map.total,found:Object.fromEntries(m.towns),last:m.order.slice(-6).reverse(),done:towns.map(k=>[k,firstOf.get(map.towns[k].id).who===who]),worn:this.worn(who)}
    },
    // The town whose badge one wears, by its place in the list, or -1.
    worn(who){const id=one.get(who)?.worn;return id?map.byId.get(id)??-1:-1},
    wear(who,k){
      const t=map.towns[k]
      if(k!==-1&&!(t&&prized(t.name)&&mind(who).done.has(t.id)))return false
      wear.run(t?.id||0,who);return true
    },
    // The ten who know most, of a settlement (k) or of all, in all or since Monday; and one's own place.
    board(who,k,week,now){
      const t=map.towns[k],key=(t?k:-1)+'|'+!!week
      let c=cache.get(key)
      if(!c||now-c.t>5000){
        const from=week?weekStart(now):0
        cache.set(key,c={t:now,rows:t?boards.town.all(from,t.id):boards.all.all(from)});if(cache.size>200)cache.delete(cache.keys().next().value)
      }
      const of=t?t.streets.length:map.total,mine=c.rows.findIndex(r=>r.who===who)
      const first=t&&firstOf.get(t.id)
      return {k:t?k:-1,week:!!week,of,top:c.rows.slice(0,10).map(r=>({name:r.name||'?',n:Math.min(r.n,of),...r.who===who&&{you:true}})),mine:mine<0?null:{n:Math.min(c.rows[mine].n,of),rank:mine+1},first:first?.name||undefined}
    },
    close:()=>db.close()
  }
}

// Follows the players: look(p, now) once a second for each; found(p, id, now) is called when a street is theirs.
export function follower({ways,map,known,found}){
  const read=latest(300,ways),paths=new WeakMap(),towns=new Map()
  const free=p=>p.room==='city'&&!p.heli&&!p.boat&&!p.deck&&!p.dead&&!p.swimming
  // The number of the street at a place, or 0.
  async function streetAt(x,z){
    const list=await read(Math.round(x/300),Math.round(z/300)),name=list.length&&streetOf(list,x,z)
    if(!name)return 0
    const at=settlement(x,z);if(!at)return 0
    const key=at[0]+'|'+at[1]+'|'+name;let id=towns.get(key)
    if(id===undefined){id=idOf(at[0],at[1],name);if(!map.at.has(id))id=0;towns.set(key,id);if(towns.size>4000)towns.delete(towns.keys().next().value)}
    return id
  }
  return {
    streetAt,
    async look(p,now){
      let c=paths.get(p)
      if(!p.uid||!free(p)){paths.delete(p);return}
      if(!c){paths.set(p,{x:p.x,z:p.z,t:now,on:new Map()});return}
      if(c.busy)return
      const x=p.x,z=p.z,d=Math.hypot(x-c.x,z-c.z),dt=(now-c.t)/1000
      if(d<3){c.t=Math.max(c.t,now-3000);return}
      const X=c.x,Z=c.z;Object.assign(c,{x,z,t:now})
      if(d>FASTEST*Math.min(dt,6)+5||dt>30){c.on.clear();return} // put there, not gone there
      c.busy=true
      try{
        const n=Math.ceil(d/6)
        for(let q=1;q<=n;q++){
          const id=await streetAt(X+(x-X)*(q-.5)/n,Z+(z-Z)*(q-.5)/n)
          if(!id||known(p.uid,id))continue
          const m=(c.on.get(id)||0)+d/n
          c.on.delete(id);c.on.set(id,m);if(c.on.size>6)c.on.delete(c.on.keys().next().value)
          if(m>=ON){c.on.delete(id);found(p,id,now)}
        }
      }finally{c.busy=false}
    }
  }
}
