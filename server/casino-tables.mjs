// B2070: the shared logic of every table and machine of the casino (docs/casino.md, "The base"). The server runs them: who sits where, what was
// asked, what the clock brings; a game (server/casino-games.mjs) is only its own rules as plain functions over plain JSON, and never sees a purse,
// a socket or an identity. A player is a `key` there, a number for one seat taken once.
//
//   kind, seats        as in public/plugins/kasiino/places.js
//   stack(place)       {want, least}: the chips one sits down with (poker); without it one sits down with nothing and bets from one's own chips
//   fresh(place)       the state of an empty table
//   sit(g,{seat,key,chips,now})        -> g, or null when that seat cannot be taken now
//   free(g,taken)      the seats that can be taken, best first (default: whatever nobody sits on)
//   leave(g,{seat,key,now})            -> a step; what comes back to the player are its moves
//   ask(g,{seat,key,what,now,rand,pick,seats}) -> a step, or {why}: a word of casino-rules.js words()
//   tick(g,{now,rand,pick,seats})      -> a step, or null when nothing is due. seats: Map seat -> key
//   inPlay(g)          Map key -> chips of a player that lie on the table: what comes back when the table is called off
//   view(g,key)        what the player `key` may see; key null: who only looks on
//   hold(g,key)        true: a player whose connection is gone keeps the seat for now
//   prizes, rest(g)    the wheel of fortune: ask also gets mine ({free, hat, car}: today's turn is there, what is owned); what is left when nobody stands there
//
// A step is {g, moves:[{key,d,kind,note}], house, mates:[{key,d}], rounds:[{n,data}], up:[key]}: the next state, chips from (d<0) and to (d>0)
// the players' own, what the house paid (less than 0: took), what was won from other players, the finished rounds, whose seats end; gift: {key, prize, for}, the day's free turn (casino-chips.mjs step). Before a
// step counts it is checked that no chip was made or lost: what the players gained on the table and in the hand together is what the house paid.
import {randomBytes,randomInt} from 'node:crypto'
import {validOp} from './casino-chips.mjs'
import {vipDesk} from './casino-vip.mjs'
import {log,throttle} from './log.mjs'

export const ROOM='kasiino',GRACE=20000,AWAY=3000,REACH=6
const BEAT=3000,FAULTS=5
// The chance of every game: the system's own random numbers.
export const rand=()=>randomInt(2**47)/2**47,pick=n=>randomInt(n)

// chips: casino-chips.mjs store; games: list; places: places.js; viewers(): [socket, player] of everybody online; send(socket,o);
// purse(uid): the purse changed; diffLog: for faults. cars: {room(uid): one more car of the wheel's kind is welcome, give(uid,id,now)} (server/autod.mjs).
export function casinoKeeper({chips,games,places,viewers=()=>[],send=()=>{},purse=()=>{},cars=null,random={rand,pick},diffLog=throttle(60000)}){
  const vip=vipDesk({staked:chips.staked,viewers})
  const meOf=(uid,now)=>({...chips.me(uid,now),staked:chips.staked(uid),...vip.word(uid)})
  const kinds=new Map(games.map(g=>[g.kind,g])),tables=new Map()
  const counts={steps:0,refused:{},faults:0,back:0,rounds:0}
  let keys=0,beat=-Infinity,cleaned=-Infinity,skew=0,closed=false,clock=0
  const no=why=>{counts.refused[why]=(counts.refused[why]||0)+1;return {ok:false,why}}
  function table(id){
    let t=tables.get(id);if(t)return t
    const place=places.find(p=>p.id===id),game=place&&kinds.get(place.kind)
    if(!game)return null
    t={id,place,game,g:game.fresh(place),run:randomBytes(4).toString('hex'),rev:0,seats:new Map(),who:new Map(),used:false,faults:0}
    tables.set(id,t);return t
  }
  const seatOf=uid=>{for(const t of tables.values())for(const s of t.seats.values())if(s.uid===uid)return {t,s};return null}
  const freeOf=t=>{const taken=new Set(t.seats.keys());return (t.game.free?t.game.free(t.g):t.place.seats.map((_,i)=>i)).filter(s=>!taken.has(s))}
  const claims=(t,g)=>{const out=new Map();for(const [k,n] of t.game.inPlay(g)){const u=t.who.get(k);if(u&&n>0)out.set(u,(out.get(u)||0)+n)}return out}
  const sum=m=>[...m.values()].reduce((a,b)=>a+b,0)

  // ---- What the pages see. Everybody in the casino hears of every table: who sits where, and the game as that player may see it.
  function viewFor(t,p){
    let key=null;const seats={}
    for(const [n,s] of t.seats){seats[n]={id:s.id,key:s.key,name:s.name};if(s.id===p.id)key=s.key}
    return {id:t.id,rev:t.rev,seats,g:t.game.view(t.g,key)}
  }
  // B2234: of a table on the VIP floor only those hear who may be there.
  const sees=(t,p)=>!t.place.vip||!!vip.may(p,clock)
  const inside=f=>{for(const [s,p] of viewers())if(p.room===ROOM&&p.uid)f(s,p)}
  const publish=t=>inside((s,p)=>{if(sees(t,p))send(s,{casino:{table:viewFor(t,p)}})})
  function tell(uid,now,more){const me=meOf(uid,now);inside((s,p)=>{if(p.uid===uid)send(s,{casino:{me,...more}})})}

  // ---- A step of a table, written first and only then true.
  function commit(t,step,now,{seats=t.seats,op=null,top=null}={}){
    const moves=step.moves||[],next=claims(t,step.g),of=k=>t.who.get(k),hit=new Set([...moves.map(m=>of(m.key)),op?.who].filter(Boolean))
    if(sum(next)-sum(claims(t,t.g))+moves.reduce((n,m)=>n+m.d,0)!==(step.house||0))throw Error('casino: chips do not add up at '+t.id)
    const no=n=>t.id+'/'+t.run+'/'+n,rounds=(step.rounds||[]).map(r=>({id:no(r.n),data:{...r.data,who:Object.fromEntries([...t.who])}}))
    const r=chips.step({place:t.id,claims:next,moves:moves.map(m=>({...m,who:of(m.key),round:m.n==null?null:no(m.n)})),mates:(step.mates||[]).map(m=>({who:of(m.key),d:m.d})),rounds,op,top,gift:step.gift&&{who:of(step.gift.key),prize:step.gift.prize,for:step.gift.for}},now)
    if(!r.ok){if(r.why==='lost')lost(now);return r}
    if(r.again)return r
    t.g=step.g;t.seats=seats;t.used=true;t.rev++;t.faults=0;counts.steps++;counts.rounds+=rounds.length
    if(step.up?.length)for(const [n,s] of t.seats)if(step.up.includes(s.key))t.seats.delete(n)
    // Who neither sits nor has chips lying there is forgotten.
    const named=new Set([...t.game.inPlay(t.g).keys(),...[...t.seats.values()].map(s=>s.key)]);for(const k of t.who.keys())if(!named.has(k))t.who.delete(k)
    publish(t);for(const u of hit)tell(u,now)
    if(top)purse(top.who)
    if(step.gift)handOver(of(step.gift.key)||op.who,now)
    return r
  }
  // B2082: a car that was won stands among the player's own; tried again at the next hello when that could not be done.
  function handOver(uid,now){if(cars)for(const t of chips.waiting(uid))try{if(cars.give(uid,t.id,now))chips.given(t.id)}catch(e){diffLog.hit('error','casino-car',{error:String(e?.message||e).slice(0,160)},'casino-car')}}
  const mineOf=(uid,now)=>({free:chips.free(uid,now),hat:chips.hat(uid),car:!!cars&&!cars.room(uid)})
  // The process was taken for dead (it stood still) and its chips were given back: every table begins anew, nothing more is paid.
  function lost(now){
    log('warn','casino-lost',{tables:tables.size});const had=[...tables.values()].filter(t=>t.seats.size||t.who.size);for(const t of had)anew(t)
    chips.beat(now);beat=now
    for(const t of had)publish(t)
  }
  function anew(t){t.g=t.game.fresh(t.place);t.run=randomBytes(4).toString('hex');t.seats=new Map();t.who.clear();t.used=false;t.rev++;t.faults=0}
  // The table's round is called off: whatever lies there goes back to whose it is.
  function callOff(t,now,note){
    const moves=[...t.game.inPlay(t.g)].filter(([k,n])=>n>0&&t.who.has(k)).map(([key,d])=>({who:t.who.get(key),d,kind:'back',note})),hit=new Set(moves.map(m=>m.who))
    const r=chips.step({place:t.id,claims:new Map(),moves},now)
    if(!r.ok&&r.why==='lost')return lost(now)
    anew(t);publish(t);counts.back+=moves.length;for(const u of hit)tell(u,now,{back:moves.filter(m=>m.who===u).reduce((n,m)=>n+m.d,0)})
  }
  const context=(now,more)=>({now,rand:random.rand,pick:random.pick,...more})

  // ---- What a page asks: every request has a name of its own (op); the same one again gets the same answer.
  function sit(p,o,now){
    if(seatOf(p.uid))return no('seated')
    const t=typeof o.sit==='string'&&table(o.sit);if(!t||p.room!==ROOM||!(Math.hypot(p.x-t.place.x,p.z-t.place.z)<REACH))return no('room')
    if(t.place.vip){const how=vip.may(p,now);if(how!=='vip')return no(how?'watch':'vip')}
    const free=freeOf(t);if(!free.length)return no('full')
    const seat=free.includes(o.seat)?o.seat:free[0],key=++keys,stack=t.game.stack?.(t.place),me=chips.account(p.uid,now)
    let n=0,top=null
    if(stack){
      const left=Math.max(0,me.most-me.lost);if(left<stack.least)return no('day')
      n=Math.min(stack.want,left);const have=chips.purse(p.uid,o.from,now);n=Math.min(n,me.chips+have);if(n<stack.least)return no('short')
      if(me.chips<n)top={who:p.uid,n,from:o.from}
    }
    const g=t.game.sit(t.g,{seat,key,chips:n,now});if(!g)return no('seat')
    t.who.set(key,p.uid)
    const seats=new Map(t.seats).set(seat,{key,uid:p.uid,id:p.id,name:String(p.name||''),gone:0}),answer={seat,at:t.id,chips:n}
    const r=commit(t,{g,moves:n?[{key,d:-n,kind:'sit'}]:[]},now,{seats,top,op:{who:p.uid,id:o.op,answer}})
    if(!r.ok){t.who.delete(key);return no(r.why)}
    return t.game.prizes?{...r,wheel:mineOf(p.uid,now)}:r
  }
  function rise(t,seat,now,op=null){
    const s=t.seats.get(seat),step=t.game.leave(t.g,{seat,key:s.key,now}),seats=new Map(t.seats);seats.delete(seat)
    const back=(step.moves||[]).filter(m=>m.key===s.key).reduce((n,m)=>n+m.d,0)
    return commit(t,step,now,{seats,op:op&&{...op,answer:{left:t.id,back}}})
  }
  function ask(p,o,now){
    if(o.sit!==undefined)return sit(p,o,now)
    const at=seatOf(p.uid);if(!at||at.s.id!==p.id)return no('room')
    const {t,s}=at,seat=[...t.seats].find(([,q])=>q===s)[0],op={who:p.uid,id:o.op}
    if(o.leave===true)return rise(t,seat,now,op)
    if(!o.ask||typeof o.ask!=='object')return no('bet')
    const step=t.game.ask(t.g,context(now,{seat,key:s.key,what:o.ask,place:t.place,...t.game.prizes&&{mine:mineOf(p.uid,now)},seats:new Map([...t.seats].map(([n,q])=>[n,q.key]))}))
    if(!step||step.why)return no(step?.why||'bet')
    const r=commit(t,step,now,{op:{...op,answer:step.answer||{}}})
    if(!r.ok)return no(r.why)
    return t.game.prizes?{...r,wheel:mineOf(p.uid,now)}:r
  }
  function answer(p,o,now){
    now+=skew;clock=now
    if(closed||!p.uid||!o||typeof o!=='object')return null
    if(beat===-Infinity)pulse(now)
    if(o.hello===true&&p.room===ROOM){claim(p,o.was);handOver(p.uid,now)}
    if(o.hello===true)return p.room===ROOM?{me:{...chips.open(p.uid,now),staked:chips.staked(p.uid),...vip.word(p.uid)},tables:[...tables.values()].filter(t=>(t.seats.size||t.who.size)&&sees(t,p)).map(t=>viewFor(t,p)),games:[...kinds.keys()],...kinds.get('onneratas')?.prizes&&{wheel:mineOf(p.uid,now)}}:null
    if(!validOp(o.op))return null
    // The answer of a request that was done already, whatever the table looks like by now.
    const had=chips.done(p.uid,o.op);if(had)return {ack:o.op,...had,me:meOf(p.uid,now)}
    let r
    if(o.buy!==undefined||o.sell!==undefined){
      if(p.room!==ROOM)r=no('room')
      else{r=o.buy!==undefined?chips.buy(p.uid,o.op,o.buy,o.from,now):chips.sell(p.uid,o.op,o.sell,o.to,now);if(r.ok){purse(p.uid);tell(p.uid,now)}else no(r.why)}
    }else if(o.friend!==undefined){
      r=vip.invite(p,o.friend,now);if(!r.ok)no(r.why);else for(const u of r.told)tell(u,now)
    }else r=ask(p,o,now)
    if(r.told)delete r.told
    return {ack:o.op,...r,me:meOf(p.uid,now)}
  }

  // This process lives; what a silent one held goes back to its owners.
  function pulse(now){
    if(!chips.beat(now)&&beat>-Infinity)lost(now)
    beat=now;for(const b of chips.recover(now)){counts.back++;tell(b.who,now,{back:b.chips})}
  }
  // A page is back under a new connection and says which ones it had: the seat is its own at once. The server may take the old one for alive for up to a
  // minute yet, when the line broke without a word, and would keep the seat for it. Another page of the same player that names no seat's connection gets none.
  function claim(p,was){
    if(!Array.isArray(was)||was.length>6)return
    for(const t of tables.values())for(const s of t.seats.values())if(s.uid===p.uid&&s.id!==p.id&&was.includes(s.id)){s.id=p.id;s.gone=0;t.rev++;publish(t)}
  }
  // ---- The clock, five times a second (server.mjs).
  function gone(t,now){
    for(const [n,s] of [...t.seats]){
      let mine=null,other=null;for(const [,p] of viewers())if(p.uid===s.uid){if(p.id===s.id)mine=p;else if(p.room===ROOM)other??=p}
      if(mine?.room===ROOM){s.gone=0;continue}
      if(other&&!mine){s.id=other.id;s.gone=0;t.rev++;publish(t);continue} // back under a new connection: the seat and its game are its own again
      if(!s.gone)s.gone=now
      if(now-s.gone>(mine?AWAY:GRACE)&&!t.game.hold?.(t.g,s.key))rise(t,n,now)
    }
  }
  function tick(now){
    if(closed)return
    now+=skew;clock=now
    for(const u of vip.tick(now))tell(u,now)
    if(now-beat>BEAT)pulse(now)
    if(now-cleaned>3600000){cleaned=now;chips.prune(now)}
    for(const t of tables.values()){
      // Nobody is left: the next one finds a clean table.
      if(!t.seats.size&&!t.who.size){if(t.used){if(t.game.rest)t.used=false;else{anew(t);publish(t)}}continue}
      try{
        gone(t,now)
        const step=t.game.tick(t.g,context(now,{place:t.place,seats:new Map([...t.seats].map(([n,s])=>[n,s.key]))}))
        if(step){const r=commit(t,step,now);if(!r.ok&&r.why!=='lost')throw Error('casino: the clock was refused: '+r.why)}
      }catch(e){
        counts.faults++;t.faults++;diffLog.hit('error','casino-fault',{place:t.id,error:String(e?.message||e).slice(0,160)},'casino-fault:'+t.id)
        if(t.faults>=FAULTS)callOff(t,now,'fault') // a table that cannot go on keeps nobody's chips
      }
    }
  }
  return {
    ownsCap:uid=>chips.hat(uid), // B2082: whether the golden cap of the wheel may be worn (msg/position.mjs)
    // B2234: whether p may be on the VIP floor ('vip', 'friend' or ''), and where the server keeps one who may not and says to be there (msg/position.mjs, lift.mjs).
    may:p=>vip.may(p,Date.now()+skew),bar:(p,at)=>vip.bar(p,at,Date.now()+skew),isVip:vip.isVip,
    counts,tables,answer,tick,table,callOff,
    // The server stops: every round is called off and every chip is back before the sockets close.
    close(now){now+=skew;closed=true;for(const b of chips.giveBack(chips.host,now,'restart')){counts.back++;tell(b.who,now,{back:b.chips})}for(const t of tables.values())anew(t)},
    // A test server: the clock moved on, a table's own state changed.
    test(o){if(Number.isFinite(o?.skip)&&o.skip>0&&o.skip<1e8)skew+=o.skip;const t=o?.at&&table(o.at);if(t&&o.deck&&t.game.test)t.g=t.game.test(t.g,o);return {counts,table:t?{g:t.g,seats:[...t.seats.keys()]}:null}},
    guard(f){try{return f()}catch(e){counts.faults++;diffLog.hit('error','casino-error',{error:String(e?.message||e).slice(0,160)},'casino-error');return null}}
  }
}
