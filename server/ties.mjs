// B2121: how each identity stands with the groups of public/ties-rules.js. The server alone writes it, from what it has seen: the
// election's ledger, the payout of the fight with the masked gang, the pay for smuggled goods; only the side taken in the brawl of Põlva
// and Võru, which each page plays itself, is a page's word, and seldom. Shares the graffiti database file.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {did,touches,view,groups,now_} from '../public/ties-rules.js'

const brawl={polva:[['polva','backed'],['voru','beaten']],voru:[['voru','backed'],['polva','beaten']],peace:[['polva','peace'],['voru','peace']]}
export const BRAWLGAP=60e3,GOODSGAP=120e3
export function tieStore(path=':memory:'){
  const db=new DatabaseSync(path);db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'ties',['CREATE TABLE ties(who TEXT PRIMARY KEY, book TEXT NOT NULL, at INTEGER NOT NULL) WITHOUT ROWID'])
  const get=db.prepare('SELECT book FROM ties WHERE who=?'),put=db.prepare('INSERT INTO ties(who,book,at) VALUES (?,?,?) ON CONFLICT(who) DO UPDATE SET book=excluded.book,at=excluded.at')
  const live=new Map(),last=new Map(),queue=[],changed=new Set()
  function of(who){let b=live.get(who);if(!b){try{b=JSON.parse(get.get(who)?.book||'{}')}catch{b={}}b=Object.fromEntries(Object.entries(b||{}).filter(([k,e])=>Object.hasOwn(groups,k)&&Number.isFinite(e?.n)&&Number.isFinite(e.at)));live.set(who,b)}return b}
  const seldom=(key,now,gap)=>{if(now-(last.get(key)??-Infinity)<gap)return false;last.set(key,now);if(last.size>5000)last.delete(last.keys().next().value);return true}
  const store={
    // act of who's with a group; the others it touches hear of it too.
    act(who,k,act,now){if(!who||!Object.hasOwn(groups,k))return;let b=of(who);for(const [g,a] of touches(k,act))b=did(b,g,a,now);live.set(who,b);put.run(who,JSON.stringify(b),now);changed.add(who)},
    brawl(who,how,now){if(!who||!Object.hasOwn(brawl,how)||!seldom('b'+who,now,BRAWLGAP))return false;for(const [k,a] of brawl[how])store.act(who,k,a,now);return true},
    // The ledger's ear, inside its transaction: only remembered.
    hear(who,why,d,now){if(d>0&&(why==='salakaup'||why==='smuggle')&&seldom('g'+who,now,GOODSGAP))queue.push([who,now])},
    n:(who,k,now)=>who?now_(of(who)[k],now):0,
    view:(who,now)=>view(of(who),now),
    // Whose ties changed since the last look.
    tick(){for(const [who,now] of queue.splice(0))store.act(who,'sukk','goods',now);const l=[...changed];changed.clear();if(live.size>2000)live.clear();return l},
    close:()=>db.close()
  }
  return store
}
