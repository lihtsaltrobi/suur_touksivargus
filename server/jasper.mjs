// B1571: Jasper's list per identity (public/jasper-rules.js), kept in the graffiti database file like the purse.
// A sale is judged here: the player stands at the workshop, the shared ride stands in the bay, nobody else drives it,
// and it is an open item of this identity's list. The pay is an earning (money.earn, under its caps): refused, the
// car stays and nothing is struck off. The whole list done pays the bonus once; refused by the caps, it is tried
// again at the next look at the list.
import {isOwn,isTrial} from '../public/own-id-rules.js'
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {tidy,complete,match,refuse,inBay,middle,sellReach,bonus,lines,rareOf} from '../public/jasper-rules.js'

export function jasperStore(path=':memory:',money){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'jasper',[`
    CREATE TABLE IF NOT EXISTS jasper(who TEXT PRIMARY KEY, done TEXT NOT NULL, bonus INTEGER NOT NULL, at INTEGER NOT NULL)`]) // B1621: step 1 is the schema from before the ledger
  const get=db.prepare('SELECT done,bonus FROM jasper WHERE who=?')
  const put=db.prepare('INSERT INTO jasper(who,done,bonus,at) VALUES (?,?,?,?) ON CONFLICT(who) DO UPDATE SET done=excluded.done,bonus=excluded.bonus,at=excluded.at')
  function load(who){
    const r=get.get(who)
    let done=[];try{done=tidy(JSON.parse(r?.done||'[]'))}catch{}
    return {done,bonus:!!r?.bonus}
  }
  const save=(who,s,now)=>put.run(who,JSON.stringify(s.done),s.bonus?1:0,now)
  // The bonus, once the list is done and it is not paid yet. Returns the purse state when paid.
  function settle(who,s,now){
    if(!complete(s.done)||s.bonus)return null
    const st=money.earn(who,bonus,now,'jasper')
    if(!st)return null
    s.bonus=true;save(who,s,now)
    return st
  }
  return {
    close:()=>db.close(),
    // What the client shows: the ids done and whether the bonus is paid; money: a purse state when it just was.
    view(who,now){
      const s=load(who),money=settle(who,s,now)
      return {view:{done:s.done,bonus:s.bonus},money,paidBonus:money?bonus:0}
    },
    // p: the server's copy of the player; v: the shared ride (state value) of the car; driven: someone online drives it.
    // Returns an error line, or {item, paid, money (purse state), paidBonus, view}.
    sell(p,v,driven,now){
      if(!p.uid)return {error:'Oota, ühendus alles käib'}
      if(p.room!=='city'||!Number.isFinite(p.x)||!Number.isFinite(p.z)||Math.hypot(p.x-middle.x,p.z-middle.z)>sellReach)return {error:'Sa pole Jasperi töökojas'}
      if(!v||!inBay(v))return {error:'Autot pole boksis'}
      if(isTrial(v.id))return {error:'See on salongi auto. Vii tagasi, enne kui keegi märkab'} // B2343
      if(isOwn(v.id))return {error:'Oma autot ma ei osta · too mulle mõni teine'} // B2066
      if(driven)return {error:lines.out}
      const s=load(p.uid),q=match(v,s.done)
      if(!q)return {error:refuse(v,s.done)}
      const st=money.earn(p.uid,q.pay,now,'jasper')
      if(!st)return {error:lines.broke}
      s.done=tidy([...s.done,q.id]);save(p.uid,s,now)
      const b=settle(p.uid,s,now)
      return {item:q.id,rare:!!rareOf(v.id)&&!!q.rare,paid:q.pay,money:b||st,paidBonus:b?bonus:0,view:{done:s.done,bonus:s.bonus}}
    },
    state:who=>load(who) // tests
  }
}
