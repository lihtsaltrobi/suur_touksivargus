// B1561: Lapitalu's plot sets (public/farm-rules.js), kept in the graffiti database file like the purse. The server
// judges every step: the player stands at the farm, the set is theirs, the bed is in a state for it; growth is counted
// on the server's clock. A test server may move that clock forward (skip).
import {DatabaseSync} from 'node:sqlite'
import {sets,freshSet,reviveSet,claim,release,setOf,till,sow,water,harvest,free,minute} from '../public/farm-rules.js'

export function farmStore(path=':memory:'){
  const db=new DatabaseSync(path)
  db.exec(`PRAGMA busy_timeout=2000;
    CREATE TABLE IF NOT EXISTS farm(slot INTEGER PRIMARY KEY, data TEXT NOT NULL, at INTEGER NOT NULL)`)
  const all=db.prepare('SELECT slot,data FROM farm')
  const put=db.prepare('INSERT INTO farm(slot,data,at) VALUES (?,?,?) ON CONFLICT(slot) DO UPDATE SET data=excluded.data,at=excluded.at')
  const list=Array.from({length:sets},freshSet)
  for(const r of all.all()){
    if(!Number.isInteger(r.slot)||r.slot<0||r.slot>=sets)continue
    try{list[r.slot]=reviveSet(JSON.parse(r.data))}catch{}
  }
  let skew=0
  const save=(i,now)=>put.run(i,JSON.stringify(list[i]),now)
  const clock=now=>now+skew
  // What everyone sees: per set the holder's name (no identity) and the beds; mine: the asker's set or -1.
  function view(who,now){
    const t=clock(now)
    return {at:t,mine:setOf(list,who,t),sets:list.map(s=>free(s,t)?{name:'',beds:Array(s.beds.length).fill(null)}:{name:s.name||'Talunik',beds:s.beds})}
  }
  // One step by identity who; o: {claim:i} | {release:true} | {till|water|harvest:k} | {sow:k, crop}.
  // Returns {error} or {ok:true, got?} (got: the harvest).
  function act(who,name,o,now){
    const t=clock(now)
    if(Number.isInteger(o.claim)){
      if(setOf(list,who,t)>=0)return {error:'Sul on juba põllulapp'}
      if(!claim(list,o.claim,who,name,t))return {error:'See põllulapp on võetud'}
      save(o.claim,now);return {ok:true}
    }
    const i=setOf(list,who,t)
    if(i<0)return {error:'Sul pole siin põllulappi'}
    if(o.release===true){release(list,who,t);save(i,now);return {ok:true}}
    const s=list[i]
    let done=false,got=null
    if(Number.isInteger(o.till))done=till(s,o.till)
    else if(Number.isInteger(o.sow))done=typeof o.crop==='string'&&sow(s,o.sow,o.crop,t)
    else if(Number.isInteger(o.water))done=water(s,o.water,t)
    else if(Number.isInteger(o.harvest))done=!!(got=harvest(s,o.harvest,t))
    else return {error:'?'}
    if(!done)return {error:'Seda ei saa praegu teha'}
    s.seen=t;if(name)s.name=String(name).slice(0,24)
    save(i,now)
    return got?{ok:true,got}:{ok:true}
  }
  return {
    close:()=>db.close(),
    view,act,
    skip(minutes){skew+=Math.max(0,Math.min(minutes,10*1440))*minute}, // test servers only
    state:()=>list // tests
  }
}
