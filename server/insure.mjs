// B886: the insured shops per identity (public/insure-rules.js), kept in the graffiti database file like the purse.
// An offer is judged here (the handler checks the player is inside that shop); the owner's answer comes from the
// shop, the identity and the city day. The tick pays every holder the premiums of the whole city days since the last
// payment (money.earn, with its caps; refused, they are tried again on the next tick), offline holders too, and drops
// contracts that have run out and are paid.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {insure,streetOf,dayOf,agrees,owns,due,pay,premium,said} from '../public/insure-rules.js'

export function insureStore(path=':memory:',money,shops=[]){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'insure',[`
    CREATE TABLE IF NOT EXISTS insure(shop TEXT PRIMARY KEY, who TEXT NOT NULL, since INTEGER NOT NULL, until INTEGER NOT NULL, paid INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS insure_log(who TEXT NOT NULL, at INTEGER NOT NULL, sum INTEGER NOT NULL, n INTEGER NOT NULL)`]) // B1621: step 1 is the schema from before the ledger
  const byId=new Map(),streets=new Map()
  for(const s of shops){
    const street=streetOf(s.address),k=String(s.id)
    if(!street)continue
    byId.set(k,{id:s.id,name:s.name,type:s.type,shop:s.shop,address:s.address,street,door:s.door||[s.x,s.z]})
    if(!streets.has(street))streets.set(street,[]);streets.get(street).push(k)
  }
  const one=db.prepare('SELECT * FROM insure WHERE shop=?'),every=db.prepare('SELECT * FROM insure'),mine=db.prepare('SELECT * FROM insure WHERE who=?')
  const put=db.prepare('INSERT INTO insure(shop,who,since,until,paid) VALUES (?,?,?,?,?) ON CONFLICT(shop) DO UPDATE SET who=excluded.who,since=excluded.since,until=excluded.until,paid=excluded.paid')
  const drop=db.prepare('DELETE FROM insure WHERE shop=?'),note=db.prepare('INSERT INTO insure_log(who,at,sum,n) VALUES (?,?,?,?)')
  const notes=db.prepare('SELECT at,sum,n FROM insure_log WHERE who=? ORDER BY at DESC LIMIT 8')
  const asked=new Map() // who|shop -> the city day the owner said no
  const live=(r,now)=>r&&r.until>now
  // How many of a street's shops this identity holds now.
  const held=(who,street,now)=>streets.get(street).filter(k=>{const r=one.get(k);return live(r,now)&&r.who===who}).length
  const owned=(who,street,now)=>owns(held(who,street,now),streets.get(street).length)
  function here(who,id,now){
    const s=byId.get(String(id))
    if(!s)return {id,street:null}
    const r=one.get(String(id)),holder=live(r,now)?r.who===who?'you':'other':null
    return {id:s.id,name:s.name,street:s.street,premium:premium(s),holder,days:holder==='you'?Math.ceil((r.until-now)/insure.day):0,
      asked:asked.get(who+'|'+id)===dayOf(now)}
  }
  function view(who,now){
    const rows=mine.all(who).filter(r=>live(r,now)),list=[],seen=new Map()
    for(const r of rows){
      const s=byId.get(r.shop);if(!s)continue
      if(!seen.has(s.street))seen.set(s.street,owned(who,s.street,now))
      list.push({id:s.id,name:s.name,type:s.type,address:s.address,street:s.street,premium:pay(s,seen.get(s.street)),days:Math.ceil((r.until-now)/insure.day)})
    }
    const ways=[...seen].map(([street,own])=>({street,have:held(who,street,now),total:streets.get(street).length,owned:own}))
    return {mine:list,streets:ways,perDay:list.reduce((a,o)=>a+o.premium,0),log:notes.all(who).map(o=>({...o})),most:insure.most}
  }
  return {
    here,view,
    // Whether x,z is in the shop's room built behind its door in the city (B1529 interiors): within r of the door.
    near(id,x,z,r=20){const d=byId.get(String(id))?.door;return !!d&&Number.isFinite(x)&&Number.isFinite(z)&&Math.hypot(x-d[0],z-d[1])<=r},
    placeOf(id){const d=byId.get(String(id))?.door;return d?{x:d[0],z:d[1]}:null}, // B1740: where the shop is
    // An offer to the owner of shop id by identity who; force: a test server's yes.
    offer(who,id,now,force=false){
      const k=String(id),s=byId.get(k)
      if(!who)return {error:said.far}
      if(!s)return {error:said.street}
      const r=one.get(k)
      if(live(r,now)||r&&due(r,now)>0){
        if(r.who!==who)return {error:said.taken}
        put.run(k,who,r.since,now+insure.len*insure.day,r.paid);return {result:'renewed',text:said.renewed}
      }
      if(mine.all(who).filter(q=>live(q,now)).length>=insure.most)return {error:said.full}
      const day=dayOf(now),key=who+'|'+k
      if(asked.get(key)===day)return {error:said.asked}
      if(!force&&!agrees(k,who,day)){asked.set(key,day);return {result:'no',text:said.no}}
      if(r)drop.run(k)
      put.run(k,who,now,now+insure.len*insure.day,0)
      return {result:'yes',text:said.yes}
    },
    // Pays what is due: [{who,sum,n,state}] for those paid now.
    tick(now){
      const by=new Map()
      for(const r of every.all()){
        const s=byId.get(r.shop),d=s?due(r,now):0
        if(d>0){const o=by.get(r.who)||{rows:[],sum:0,n:0};o.rows.push([r,d]);o.sum+=d*pay(s,owned(r.who,s.street,now));o.n+=d;by.set(r.who,o)}
        else if(now>=r.until||!s)drop.run(r.shop)
      }
      const out=[]
      for(const [who,o] of by){
        const state=money?.earn(who,o.sum,now,'insurance')
        if(!state)continue
        for(const [r,d] of o.rows)put.run(r.shop,r.who,r.since,r.until,r.paid+d)
        note.run(who,now,o.sum,o.n);out.push({who,sum:o.sum,n:o.n,state})
      }
      return out
    },
    // A test server moves this identity's contracts n city days into the past, as if that much time had gone by.
    age(who,n){for(const r of mine.all(who))put.run(r.shop,who,r.since-n*insure.day,r.until-n*insure.day,r.paid)},
    close:()=>db.close()
  }
}
