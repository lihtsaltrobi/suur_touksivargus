// B2223: the game of number plates on the server (public/plate-hunt-rules.js). The page says which cars' numbers its player has read and of which
// one a picture was taken; what number a car has and which one is next is known here. Kept beside the graffiti: for each identity and town how many
// numbers are found and how many cars were read since the last. Numbers given to cars are in the memory alone: {car id or yard: number}.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import * as R from '../public/plate-hunt-rules.js'
import {plateOf,lorryOf} from '../public/plates-rules.js'
import {carKey} from '../public/stickers-rules.js'
import {parseId,point} from '../public/transit.js'
import {tripAt} from '../public/transit-late.js'

export function plateBook(path=':memory:'){
  const db=new DatabaseSync(path);db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'plates',['CREATE TABLE IF NOT EXISTS plates(who TEXT NOT NULL, town TEXT NOT NULL, n INTEGER NOT NULL, read INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,town))'])
  const all=db.prepare('SELECT town,n,read FROM plates WHERE who=?'),one=db.prepare('SELECT n,read FROM plates WHERE who=? AND town=?')
  const put=db.prepare('INSERT INTO plates(who,town,n,read,at) VALUES (?,?,?,?,?) ON CONFLICT(who,town) DO UPDATE SET n=excluded.n,read=excluded.read,at=excluded.at')
  return {
    view:who=>Object.fromEntries(all.all(who).map(r=>[r.town,r.n])),
    get:(who,town)=>{const r=one.get(who,town);return {n:r?.n||0,read:r?.read||0}},
    put:(who,town,n,read,now)=>{put.run(who,town,n,read,now)},
    close:()=>db.close()
  }
}
// Where the car of an id belongs: a driven one near the tile its way starts from, a standing one in its place. null: no such id.
export function homeOf(id){
  let m=/^p(-?\d{1,6}\.\d):(-?\d{1,6}\.\d)$/.exec(id);if(m)return {x:+m[1],z:+m[2],r:170,stands:true}
  m=/^(-?\d{1,6}),(-?\d{1,6}),[\w.,:-]{1,24}$/.exec(id);return m?{x:+m[1],z:+m[2],r:1600}:null
}
// B2362: where a bus of the timetable is now ('bus:' + its line's index : the departure's number), or null. line(i): as drivenLine in geo.mjs.
// It may be a minute late (transit-late.js) and its page a little behind.
export function busHome(id,line,now){
  const q=/^bus:/.test(id)?parseId(id.slice(4)):null,r=q&&line(q.index);if(!r||r.mode===4)return null
  const s=tripAt(r,q.k,now/1000),at=s&&point(r,s.d);return at?{x:at.x,z:at.z,r:900}:null
}
// Where a shared ride is: with whoever drives it, else where it was left (values: the city's state; its keeper in rides.mjs has no places).
export function rideAt(values,peers,id){
  const r=values['ride:'+id];if(!r)return null
  if(r.owner)for(const q of peers.values())if(q.id===r.owner&&q.room==='city')return {x:q.x,z:q.z}
  return Number.isFinite(r.x)&&Number.isFinite(r.z)?{x:r.x,z:r.z}:null
}
const holds=45e3,freshly=120e3 // ms: how long a gift waits to be read; how long a car's number is one somebody may have in mind

// money: {once(who,key,euros,now,reason)}. yards(x,z,from,to): places of standing cars out of the way, [{x,z,street}]. hunters: [{town,x,z}]. rideHome(id): where a ride of the shared state is, or null. line(i): a line of the timetable, or null.
export function plateDesk({store,money,yards=()=>[],hunters=[],rideHome=()=>null,line=()=>null,random=Math.random,open=false}){
  const given=new Map(),recent=new Map(),mine=new Map() // car or yard → {n, until, for}; car → when somebody read it; uid → {seen, tokens, gift, tip}
  const over=now=>{const out=[];for(const [k,g] of given)if(g.until>now)out.push(g.x===undefined?[k,g.n]:[k,g.n,g.x,g.z]);return out}
  const of=(p,now)=>{let q=mine.get(p.uid);if(!q)mine.set(p.uid,q={seen:new Set(),tokens:R.pace,at:now,gift:null,tip:null,asked:0,took:0,last:now});q.last=now;return q}
  const numberOf=(id,now)=>{const g=given.get(carKey(id));return g&&g.until>now?g.n:plateOf(id).n}
  const near=(p,id,now)=>{const car=lorryOf(id),h=homeOf(car)||rideHome(car)||busHome(id,line,now);return !!h&&Math.hypot(p.x-h.x,p.z-h.z)<=(h.r||170)}
  const free=p=>p.room==='city'&&!!p.uid
  // The yard whose car a standing one is, if a tip told of it.
  const yardOf=(id,n,now)=>{const h=homeOf(id);if(!h?.stands)return null;for(const [k,g] of given)if(g.x!==undefined&&g.until>now&&Math.hypot(g.x-h.x,g.z-h.z)<R.yard&&g.n===n)return k;return null}
  function give(key,g,news){given.set(key,g);news.push(g.x===undefined?[key,g.n]:[key,g.n,g.x,g.z])}
  return {
    over,
    view:p=>p.uid?store.view(p.uid):{},
    // ids: cars whose number the player has read, for the first time; soon: cars near them not read yet. Answers {news: numbers given, to tell everybody}.
    read(p,ids,soon,now){
      const news=[],town=free(p)&&R.townAt(p.x,p.z);if(!town||!Array.isArray(ids)||!Array.isArray(soon))return {news}
      const q=of(p,now),was=store.get(p.uid,town);if(was.n>=R.last)return {news}
      q.tokens=Math.min(R.pace,q.tokens+(now-q.at)/60e3*R.pace);q.at=now
      if(q.town!==town){q.town=town;q.gift=null}
      let {read}=was,due=q.due===town
      for(const id of ids.slice(0,40)){
        if(typeof id!=='string'||id.length>64||q.seen.has(carKey(id))||q.tokens<1||!near(p,id,now))continue
        const key=carKey(id);q.tokens--;q.seen.add(key);if(q.seen.size>4000)q.seen.delete(q.seen.values().next().value)
        recent.set(key,now)
        if(q.gift?.key===key){q.gift=null;continue} // there it is; whether they get the picture is up to them
        if(!due&&!q.gift&&random()<R.chance(read))due=true
        read=Math.min(read+1,R.sure)
      }
      if(q.gift&&q.gift.until<now){q.gift=null;due=true} // it drove off unread
      if(due&&!q.gift){
        const fit=soon.slice(0,12).filter(id=>typeof id==='string'&&id.length<=64&&near(p,id,now)&&!q.seen.has(carKey(id))&&!given.has(carKey(id))&&now-(recent.get(carKey(id))??-1e12)>freshly)
        if(fit.length){const key=carKey(fit[Math.floor(random()*fit.length)]);q.gift={key,until:now+holds};give(key,{n:was.n+1,until:now+5*60e3,for:p.uid},news);due=false}
      }
      q.due=due?town:null
      if(read!==was.read)store.put(p.uid,town,was.n,read,now)
      return {news}
    },
    // A picture of the car with this id.
    take(p,id,shown,now){
      const town=free(p)&&R.townAt(p.x,p.z);if(!town||typeof id!=='string'||id.length>64||!near(p,id,now))return null
      const q=of(p,now),was=store.get(p.uid,town),yard=yardOf(id,shown,now),n=yard?given.get(yard).n:numberOf(id,now)
      if(was.n>=R.last)return {error:'Kõik numbrid on '+R.towns[town].inn+' käes'}
      if(n!==was.n+1)return {error:'See on '+R.three(n)+'. Otsid numbrit '+R.three(was.n+1)+'.'}
      if(now-q.took<4000)return null
      q.took=now;q.gift=null;q.due=null;if(q.tip&&yard===q.tip.key)q.tip=null
      store.put(p.uid,town,n,0,now)
      const due=R.prizeAt(n),paid=due?money.once(p.uid,'plates:'+town+':'+n,due,now,'plates'):null
      return {got:{town,n,pay:paid?.n||0,all:n>=R.last},state:paid?.state}
    },
    // Asked of somebody in the street who plays too: which yard the next one stands in.
    tip(p,now){
      const town=free(p)&&R.townAt(p.x,p.z),q=town&&of(p,now);if(!town||!hunters.some(h=>Math.hypot(h.x-p.x,h.z-p.z)<6))return {news:[]}
      const was=store.get(p.uid,town);if(was.n>=R.last)return {news:[],error:'Sul on ju kõik käes! Austan.'}
      if(q.tip&&q.tip.n===was.n+1&&q.tip.until>now+60e3)return {news:[],tip:q.tip}
      if(now-q.asked<R.tip.again)return {news:[],error:'Ma just ütlesin. Käi enne seal ära.'}
      const list=yards(p.x,p.z,R.tip.from,R.tip.to).filter(y=>!given.has('yard:'+y.x+':'+y.z));if(!list.length)return {news:[],error:'Siin kandis pole ma täna midagi näinud.'}
      q.asked=now
      const y=list[Math.floor(random()*list.length)],key='yard:'+y.x+':'+y.z,news=[],until=now+R.tip.keeps
      give(key,{n:was.n+1,until,for:p.uid,x:y.x,z:y.z},news)
      q.tip={key,n:was.n+1,until,x:y.x,z:y.z,street:y.street||'',from:[p.x,p.z]}
      return {news,tip:q.tip}
    },
    // For a check, on an open server only: how many are found in the town one is in.
    wish(p,n,now){const town=open&&R.townAt(p.x,p.z);if(town&&p.uid&&Number.isInteger(n)&&n>=0&&n<=R.last)store.put(p.uid,town,n,0,now)},
    tick(now){
      for(const [k,g] of given)if(g.until<=now)given.delete(k)
      for(const [k,t] of recent)if(now-t>freshly)recent.delete(k)
      for(const [k,q] of mine)if(now-q.last>30*60e3)mine.delete(k)
    }
  }
}
