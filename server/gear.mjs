// B1623 (B917c, docs/architecture-review.md step 4): each player identity's (B1368) gear: the guns owned, their
// rounds, grenades, the drone and its bombs, and the vest (public/gear-rules.js). Before this it lived only in the
// tab and its 30-minute same-tab resume (resume.js); now a closed tab, a later visit and a server update find it.
// Kept by identity, never by name. Shares the graffiti database file, so the volume keeps it across deploys and the
// nightly backup takes it along. A row not touched in keepDays is forgotten.
//
// What the server decides already: a purchase at a counter is priced from the game's own tables (gear-rules.js
// purchase), charged from the server purse and only then handed over (the page's price is never read), and refunded
// if handing over fails; a found pack's contents (pickup-rules.js) are added here when the server gives the pack.
//
// An arrest's seizure is the server's too with ARREST_SERVER=on (server/arrest.mjs, seize below).
//
// SHADOW MODE for everything the page still does itself (shots, throws, the vest soaking, an arrest in shadow): the page reports
// what it holds, the server keeps it as the record and checks it against the most this connection could hold (its
// last accepted record plus what the server handed over since; the game itself only ever lowers gear). A claim over
// that is counted and logged (gear-diff, one line a minute per kind), never refused yet: see ENFORCE below.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {validUid} from './identity.mjs'
import {log,throttle} from './log.mjs'
import {cleanGear,startKit,purchase,packed,over,most,GUNS} from '../public/gear-rules.js'

export const keepDays=365

export function gearStore(path=':memory:',{days=keepDays}={}){
  const keep=days*864e5
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'gear',[`
    CREATE TABLE IF NOT EXISTS gear(who TEXT PRIMARY KEY, owned TEXT NOT NULL, rounds TEXT NOT NULL, ammo INTEGER NOT NULL,
      grenades INTEGER NOT NULL, drone INTEGER NOT NULL, bombs INTEGER NOT NULL, armour INTEGER NOT NULL, updated INTEGER NOT NULL)`,
    // B2236: the page's own number of the last purchase this record holds.
    'ALTER TABLE gear ADD COLUMN bought TEXT'])
  const getRow=db.prepare('SELECT owned,rounds,ammo,grenades,drone,bombs,armour,updated FROM gear WHERE who=?')
  const put=db.prepare(`INSERT INTO gear(who,owned,rounds,ammo,grenades,drone,bombs,armour,updated) VALUES (?,?,?,?,?,?,?,?,?)
    ON CONFLICT(who) DO UPDATE SET owned=excluded.owned,rounds=excluded.rounds,ammo=excluded.ammo,grenades=excluded.grenades,
      drone=excluded.drone,bombs=excluded.bombs,armour=excluded.armour,updated=excluded.updated`)
  const getBought=db.prepare('SELECT bought FROM gear WHERE who=?'),putBought=db.prepare('UPDATE gear SET bought=? WHERE who=?')
  const prune=db.prepare('DELETE FROM gear WHERE updated<?')
  let closed=false
  const parse=t=>{try{return JSON.parse(t)}catch{return null}}
  return {
    close(){closed=true;db.close()},
    // The identity's kept gear, cleaned, or null.
    load(uid,now){
      if(closed||!validUid(uid))return null
      const r=getRow.get(uid)
      if(!r||r.updated<now-keep)return null
      return cleanGear({owned:parse(r.owned),rounds:parse(r.rounds),ammo:r.ammo,grenades:r.grenades,drone:!!r.drone,bombs:r.bombs,armour:r.armour})
    },
    // B2236: the number of the identity's last purchase, or ''.
    bought:uid=>closed||!validUid(uid)?'':getBought.get(uid)?.bought||'',
    // Rows [{uid, have, bought?}] in one transaction; a row out of shape is skipped. Returns how many were written.
    save(rows,now){
      if(closed)throw Error('gear store closed')
      let n=0
      db.exec('BEGIN IMMEDIATE')
      try{
        for(const {uid,have,bought} of rows){
          const g=validUid(uid)&&cleanGear(have)
          if(!g)continue
          put.run(uid,JSON.stringify(g.owned),JSON.stringify(g.rounds),g.ammo,g.grenades,g.drone?1:0,g.bombs,g.armour,now)
          if(bought)putBought.run(bought,uid)
          n++
        }
        db.exec('COMMIT')
      }catch(e){db.exec('ROLLBACK');throw e}
      return n
    },
    prune(now){if(!closed)prune.run(now-keep)}
  }
}

// ENFORCE (not part of B1623): with GEAR_SERVER=enforce a claim over the most would be cut back to it and the page
// told so. Turn it on only after the gear-diff lines and the gear-shadow counters show that honest play never goes
// over: diffs near zero against reports (a pack's ammo going to the gun in hand when the pack arrives, not when it was
// asked for, is the one known honest cause), no seeds over the start kit except tabs resumed from before B1623, and
// the shots of step 7 counted against the record: since B1626 server/shot-check.mjs counts each gun's shots between two
// reports, so its ammo (more shots than the record's rounds) and kept (a report whose rounds did not go down by the
// shots seen) flags must be near zero as well; enforcing then cuts a report to the record less the shots seen, not just
// to the record. Until then the mode is 'shadow' and nothing is refused.
// B2236: a purchase carries a number of its own (o.id, public/gear.js), kept with the gear it bought. The same number
// again (its answer was lost with the connection) is not charged again, also after a server restart.
const validId=id=>typeof id==='string'&&/^[a-z0-9_-]{8,24}$/i.test(id)
export const modes=['shadow','off']
export const modeOf=env=>env==='off'?'off':'shadow'

// The live side: each online identity's latest record, each connection's most, the counters and the log.
// c is the connection's state (server.mjs c): c.gear = {base (what the identity had at who), most, sel (the gun in hand)}.
export function gearKeeper(store,{diffLog=throttle(60000)}={}){
  const live=new Map() // uid -> {have, dirty}
  const counts={reports:0,seeds:0,seedsOver:0,diffs:0,kinds:{},bad:0,buys:0,spent:0,refused:0,short:0,refunds:0,packs:0,saves:0}
  let reported=''
  const haveOf=(uid,now)=>live.get(uid)?.have||store.load(uid,now)
  function keep(uid,have,dirty){
    const r=live.get(uid)
    if(r){r.have=have;r.dirty=r.dirty||dirty}else live.set(uid,{have,dirty,tabs:0})
  }
  const me={
    counts,
    // The who reply: what this identity holds (an online tab's latest, else the kept record), or null. The connection
    // remembers it as where its most starts.
    view(c,uid,now){
      const have=haveOf(uid,now)||null
      const r=live.get(uid)
      if(r)r.tabs++;else live.set(uid,{have,dirty:false,tabs:1})
      if(c)c.gear={base:have,most:null,sel:0}
      return have
    },
    // A page's report of what it holds. Returns the over list (empty when within the most, or a first record).
    report(c,p,claim,now){
      const g=cleanGear(claim),conn=p.id
      if(!g){counts.bad++;diffLog.hit('info','gear-bad',{conn},'gear-bad');return null}
      counts.reports++
      c.gear??={base:null,most:null,sel:0}
      // The most this connection may hold: its last accepted record, or at its start the higher of what the identity
      // had when it came and what it has now (another tab may have bought or found something meanwhile).
      const latest=live.get(p.uid)?.have
      const top=c.gear.most||(c.gear.base||latest?most(c.gear.base,latest):null)
      let diffs=[]
      if(!top){
        // Nothing kept for this identity: a first visit since B1623, or a tab resumed from before it. Its record starts
        // here; how far it is over the start kit is only noted.
        counts.seeds++
        const extra=over(g,startKit())
        if(extra.length){counts.seedsOver++;diffLog.hit('info','gear-seed',{conn,name:p.name||undefined,kinds:extra.map(d=>d.k).join(',')},'gear-seed')}
      }else{
        diffs=over(g,top)
        if(diffs.length){
          counts.diffs++
          for(const d of diffs)counts.kinds[d.k]=(counts.kinds[d.k]||0)+1
          const kinds=diffs.map(d=>d.k).join(',')
          diffLog.hit('warn','gear-diff',{conn,name:p.name||undefined,kinds,over:diffs.map(d=>d.k+':'+d.claim+'>'+d.most).join(' ').slice(0,160),mode:'shadow'},'gear-diff:'+diffs[0].k)
        }
      }
      // TODO(B1623 enforce, see ENFORCE): in shadow mode the claim is taken as it is. Enforcing would keep
      // most(…) cut down to top here (each field min(claim, top)) and send the page {gear:{have}} to take back.
      c.gear.most=g
      keep(p.uid,g,true)
      return diffs
    },
    // B2236: the number of this identity's last purchase ('' without one), for the page that missed the answer.
    bought:uid=>store.bought(uid),
    again:(uid,id)=>validId(id)&&store.bought(uid)===id,
    // A purchase: {ok, text, cost, state} (state: the purse after the charge, for the tabs) or {ok:false, text}.
    // money is the server purse (server/money.mjs); the price comes only from gear-rules.js purchase.
    buy(c,p,o,now,money){
      const base=c.gear?.most||haveOf(p.uid,now)||startKit()
      const r=purchase(base,o?.at,o?.item)
      if(r.why){counts.refused++;return {ok:false,text:r.why}}
      const paid=money.adjust(p.uid,-r.cost,now,'cash','bourse','gear')
      if(!paid){counts.short++;return {ok:false,short:true,text:'Raha ei jätku · '+r.cost+' €'}}
      try{
        store.save([{uid:p.uid,have:r.gear,bought:validId(o.id)?o.id:null}],now)
      }catch(e){
        // Not kept, so not handed over: the money goes back.
        counts.refunds++
        log('error','gear-save',{conn:p.id,error:String(e?.message||e)})
        return {ok:false,text:'Ost ebaõnnestus · raha tagasi',state:money.adjust(p.uid,r.cost,now,'cash','bourse','gear')}
      }
      c.gear??={base:null,most:null,sel:0}
      c.gear.most=r.gear;keep(p.uid,r.gear,false)
      counts.buys++;counts.spent+=r.cost
      return {ok:true,text:r.text,cost:r.cost,state:paid,...r.gun!==undefined&&{gun:r.gun}}
    },
    // A pack the server gave this connection (state.mjs pickupLedger take): its gear goes into the record now.
    pack(c,p,item,now){
      const base=c.gear?.most||haveOf(p.uid,now)
      if(!base)return null // no record yet: the page's first report starts it, pack included
      const g=packed(base,item,c.gear?.sel??0)
      if(!g)return null
      counts.packs++
      ;(c.gear??={base:null,most:null,sel:0}).most=g;keep(p.uid,g,true)
      return g
    },
    // B1627: the vest's armour after a hit the server applied (server/health.mjs, HEALTH_SERVER=on): the record takes it
    // as the page will report it. Returns the new record, or null without one.
    wear(c,p,armour,now){
      const g=c?.gear?.most||c?.gear?.base
      if(!g||!p?.uid||!Number.isInteger(armour))return null
      const next={...g,armour:Math.max(0,armour)}
      c.gear.most=next;keep(p.uid,next,true)
      return next
    },
    // B1629: an arrest the server made (server/arrest.mjs, ARREST_SERVER=on): the record after the seizure
    // (arrest-rules.js seize) is this connection's and identity's record now. Returns the new record, or null without one.
    seize(c,p,g,now){
      if(!c?.gear||!p?.uid||!cleanGear(g))return null
      const next=cleanGear(g)
      c.gear.most=next;keep(p.uid,next,true)
      return next
    },
    // B1917: the bag of a dead player (server/bags.mjs) takes from an identity's gear or puts back into it: fn(record) is
    // the new one. c: a connection of it, or null (offline: the kept row changes). Returns the new record, or null.
    of:(c,uid,now)=>c?.gear?.most||haveOf(uid,now)||c?.gear?.base||null,
    alter(c,uid,fn,now){
      const base=me.of(c,uid,now),g=base&&cleanGear(fn(base))
      if(!g)return null
      if(c?.gear)c.gear.most=g
      if(live.has(uid))keep(uid,g,true);else store.save([{uid,have:g}],now)
      return g
    },
    select(c,i){if(Number.isInteger(i)&&i>=0&&i<GUNS)(c.gear??={base:null,most:null,sel:0}).sel=i},
    // Writes the changed records (the 30 s round, shutdown). Returns how many.
    save(now){
      const rows=[]
      for(const [uid,r] of live)if(r.dirty&&r.have){rows.push({uid,have:r.have});r.dirty=false}
      if(!rows.length)return 0
      try{const n=store.save(rows,now);counts.saves+=n;return n}
      catch(e){for(const {uid} of rows){const r=live.get(uid);if(r)r.dirty=true};throw e}
    },
    // A connection closes: its identity's record is written now if it changed, and forgotten once no tab is left.
    leave(p,now){
      const r=p?.uid&&live.get(p.uid)
      if(!r)return 0
      let n=0
      if(r.dirty&&r.have){n=store.save([{uid:p.uid,have:r.have}],now);r.dirty=false;counts.saves+=n}
      if(--r.tabs<=0)live.delete(p.uid)
      return n
    },
    // One summary line when anything was counted since the last one (server.mjs, every 10 minutes).
    summary(){
      const t=JSON.stringify(counts)
      if(t===reported)return false
      reported=t;log('info','gear-shadow',{...counts,kinds:JSON.stringify(counts.kinds)})
      return true
    }
  }
  return me
}
