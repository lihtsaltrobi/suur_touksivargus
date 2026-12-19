// B1631 (docs/architecture-review.md step 12): the poker table by the server's rules. Before this the table was shared room
// state that any seated page could write whole (server/state.mjs only checked its shape): the dealer was whichever page had
// the lowest id, every page held the full deck (so anyone could read the other hands and the board to come), and leaving paid
// out whatever stack the page's own copy of the table said (plugins/poker/index.js exit, earn 'poker').
//
// POKER_SERVER (rules.js modeOf):
//   shadow (default)  the pages run the table as before. Every write to the poker room is checked against the game's own
//                     moves (rules.js sit, act, leave, timeout, deal, a seat moved to a reconnected page) and a write no move
//                     explains is counted and logged (poker-diff, one line a minute per kind: shape, chips, turn, kick, steal,
//                     buyin, purse), as is a cash-out ({money:{why:'poker'}}) above the seat's stack (cashout). Nothing changes.
//   on                the server is the dealer for pages that say they can (who poker:1, told {poker:{on:true}}): it shuffles
//                     with its own random numbers, runs the hand, the bots, the timeouts and the next deal with rules.js, and
//                     sends every page in the room (or at its door) its own view: the board so far, its own two cards and the
//                     cards shown at a showdown; every other card is '??' (rules.js viewOf). A page asks {poker:{seq,sit}},
//                     {poker:{seq,act,to}} or {poker:{seq,leave}} and is answered {poker:{ack,ok,why?}}. Writes to the poker
//                     room are refused whole (poker-refused), from any page, so nobody can set a stack or the pot.
//                     Money: a buy-in (min(BUY, cash)) leaves the purse as 'poker-in' and a cash-out (the stack behind the
//                     seat) comes back as 'poker-out', each in one transaction with the table's chips held for each player
//                     (server/money.mjs held, table chips_held: the stack plus what it has in a running hand). A cash-out is
//                     the player's own chips coming back, so it is not an earning and no earning cap can keep it; what was
//                     won is the difference of the two log rows. A player who leaves the room or closes the tab keeps the seat
//                     for GRACE ms (a reconnect of the same identity takes it over), then is cashed out; chips already in a
//                     running hand stay in the pot, as before. At shutdown every player gets all held chips back (a running
//                     hand is called off); after a crash the next start returns rows nobody renewed (unheld). Bots' chips are
//                     the house's: what players win from them is counted (counts.on.house).
//                     B1633: bots come with €100 each and a busted bot is replaced, so their chips are money the house
//                     makes. The part of a cash-out that is both above the player's own buy-in and won from the bots
//                     (books: each ended hand's result split between the players and the bots, winners taking from losers
//                     in proportion) is therefore an earning ('poker', money.mjs held earn): the caps pay what they let
//                     through now and the rest stays with the house (counts.on.capped, counts.on.forfeit, poker-forfeit in
//                     the log, a refused 'poker' row in money_log). The player's own chips and what it won from other
//                     players come back as before (poker-out): those are not new money. Holding the refused part for later
//                     would be a store of house money to pay out under fresh caps, so it is forfeited, not kept.
//                     A page from before (no poker:1) cannot sit at a server-run table (its writes are refused, so it pays
//                     nothing either) and draws an empty table.
//   off               none of this; the room's shape check (state.mjs) only, as before.
import {randomBytes,randomInt} from 'node:crypto'
import {BB,BUY,TURN,BOT,pause,empty,seatList,free,sit,act,leave,timeout,deal,shuffle,botMove,viewOf,chipsOf,validTable,validDeck,modeOf} from '../public/plugins/poker/rules.js'
import {log,throttle} from './log.mjs'
export {modeOf}

export const GAME='poker',GRACE=3000,BEAT=60000,STALE=300000
const KINDS=new Set(['fold','call','raise'])
const copy=o=>JSON.parse(JSON.stringify(o))
const human=id=>typeof id==='number'
// A table with its times set to 0 and keys sorted, so two tables compare by what matters.
function norm(g){
  const t=copy(g||empty())
  for(const s of Object.values(t.seats||{}))s.t=0
  if(t.h){t.h.at=0;if(t.h.end)t.h.end.t=0}
  const sort=o=>Array.isArray(o)?o.map(sort):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,sort(o[k])])):o
  return JSON.stringify(sort(t))
}
const same=(a,b)=>!!a&&!!b&&norm(a)===norm(b)

// Which of the game's own moves turns g0 into g1, written by page p: {kind, why?} (why: what is wrong with it).
// online(id): whether connection id is still here; cash: p's purse (null when unknown).
export function explain(g0,g1,p,now,online=()=>true,cash=null){
  g0=g0||empty()
  if(!g1)return {kind:'clear'}
  if(same(g0,g1))return {kind:'same'}
  const id=p.id,h=g0.h
  for(const s of free(g0)){
    const st=g1.seats?.[s]
    if(!st||g0.seats[s]||st.id!==id)continue
    if(same(sit(g0,s,id,st.s,0),g1))return st.s>BUY?{kind:'sit',why:'buyin'}:cash!=null&&st.s>cash?{kind:'sit',why:'purse'}:{kind:'sit'}
  }
  for(const s of seatList(g0)){
    if(g1.seats?.[s])continue
    if(same(leave(g0,s,now),g1)){const o=g0.seats[s].id;return o===id||!human(o)||!online(o)?{kind:'leave'}:{kind:'leave',why:'kick'}}
  }
  // A page that came back under a new connection id moves its seat over (index.js tick).
  for(const s of seatList(g0)){
    const old=g0.seats[s].id
    if(g1.seats?.[s]?.id!==id||old===id)continue
    const t=copy(g0);t.seats[s].id=id
    if(t.h?.p[s]?.id===old)t.h.p[s].id=id
    if(same(t,g1))return human(old)&&!online(old)?{kind:'move'}:{kind:'move',why:'steal'}
  }
  if(h&&h.st<4&&g1.h?.n===h.n){
    const s=h.turn,q=g1.h.p?.[s]
    if(q&&Number.isSafeInteger(q.in)){
      const to=h.p[s].bet+(q.in-h.p[s].in)
      for(const k of KINDS){
        const t=act(g0,s,k,to,now)
        if(!t||!same(t,g1))continue
        const o=h.p[s].id
        if(!human(o)||o===id)return {kind:k}
        return k!=='raise'&&now>=h.at+TURN-3000?{kind:'timeout'}:{kind:k,why:'turn'}
      }
    }
  }
  // The next deal (or the seats tidied between hands). A lone player's bots depend on the clock, so either way is a deal.
  const deck=g1.h&&g1.h.n!==h?.n&&validDeck(g1.h.deck)?g1.h.deck:shuffle(()=>0)
  for(const t of [now,now+1e9,0].map(at=>deal(g0,at,deck)))if(t&&same(t,g1))return {kind:'deal'}
  return {kind:'bad',why:chipsOf(g1)!==chipsOf(g0)?'chips':'shape'}
}

// money: server/money.mjs store; tell(uid, state): the purse to that identity's tabs; viewers(): [socket, player] of everyone
// online; send(socket, o); online(id); rand: the deck's random numbers (crypto); host: this process's rows in chips_held.
export function pokerKeeper({mode='shadow',money,tell=()=>{},viewers=()=>[],send=()=>{},online=()=>false,
  rand=()=>randomInt(2**31)/2**31,host=randomBytes(6).toString('hex'),diffLog=throttle(60000)}={}){
  const counts={mode,on:{sits:0,acts:0,leaves:0,deals:0,bots:0,timeouts:0,moves:0,boughtIn:0,paidOut:0,house:0,audit:0,capped:0,forfeit:0,
    refused:{turn:0,seated:0,short:0,full:0,room:0,bad:0,write:0}},shadow:{writes:0,kinds:{},diffs:{},cashouts:0},errors:0}
  const bump=(o,k)=>{o[k]=(o[k]||0)+1}
  const caps=new WeakMap()
  let g=empty(),rev=0,beat=0,skew=0,nextDeck=null,reported=''
  const owners=new Map() // a seat's connection id -> its identity (p.uid), for the money
  const books=new Map() // B1633: identity -> {inn: its buy-in, bots: chips it won from the bots, less what it lost to them}
  const gone=new Map() // connection id -> since when it is not in the room
  const auth=p=>mode==='on'&&caps.get(p)===true
  const seatOf=id=>seatList(g).find(s=>g.seats[s].id===id)??-1
  // What each identity has on the table: its stack, and what it put in a running hand (also after leaving it).
  function claimsOf(t){
    const out=new Map(),add=(id,n)=>{const u=owners.get(id);if(u&&n>0)out.set(u,(out.get(u)||0)+n)}
    for(const s of seatList(t))if(human(t.seats[s].id))add(t.seats[s].id,t.seats[s].s)
    if(t.h&&t.h.st<4)for(const q of Object.values(t.h.p))if(human(q.id))add(q.id,q.in)
    return out
  }
  // Chips of bots that sat down (or, the other way round, stood up) between two tables: the house's.
  const joined=(a,b)=>seatList(b).filter(s=>!human(b.seats[s].id)&&a.seats[s]?.id!==b.seats[s].id)
    .reduce((n,s)=>n+b.seats[s].s+(b.h&&b.h.st<4&&b.h.p[s]?.id===b.seats[s].id?b.h.p[s].in:0),0)
  // B1633: a hand that ended between t0 and t1: each seat's result (won less put in) split between players and bots, the
  // winners taking from the losers in proportion to what they won. Each seated identity's book takes its share from the bots.
  function settle(t0,t1){
    const h=t1.h
    if(!t0.h||t0.h.st>3||!h||h.n!==t0.h.n||h.st!==4)return
    const net=h.order.map(s=>({id:h.p[s].id,n:(h.end.win[s]||0)-h.p[s].in}))
    const won=net.reduce((a,x)=>a+Math.max(0,x.n),0)
    if(!won)return
    const bot=net.filter(x=>!human(x.id)),botLost=bot.reduce((a,x)=>a+Math.max(0,-x.n),0),botWon=bot.reduce((a,x)=>a+Math.max(0,x.n),0)
    for(const x of net){
      const b=human(x.id)&&books.get(owners.get(x.id))
      if(b)b.bots+=x.n*(x.n>0?botLost:botWon)/won
    }
  }
  // B1633: chips going back to identity who: its own and other players' part as poker-out, the part won from the bots above
  // its buy-in as an earning (money.mjs held earn).
  function payBack(who,chips,note){
    const b=books.get(who),house=b?Math.min(Math.max(0,chips-b.inn),Math.max(0,Math.floor(b.bots))):0
    return [{who,d:chips-house,why:'poker-out',note},{who,d:house,why:'poker',note,earn:true}].filter(m=>m.d>0)
  }
  // Purse moves counted: bought in, paid out, the part paid as an earning and the part the caps kept for the house.
  function tally(moves,lost){
    const kept=[...(lost||new Map()).values()].reduce((n,x)=>n+x,0)
    for(const m of moves){if(m.d<0)counts.on.boughtIn-=m.d;else counts.on.paidOut+=m.d;if(m.earn)counts.on.capped+=m.d}
    counts.on.paidOut-=kept;counts.on.capped-=kept;counts.on.forfeit+=kept
  }
  // A new table with the purse moves that go with it, in one transaction; then every viewer gets its view.
  function commit(next,moves,now){
    const r=money.held(GAME,host,claimsOf(next),moves,now)
    if(r.error)return r
    // Chips are neither made nor lost: the table changes by the buy-ins less the cash-outs, plus the bots' own.
    if(chipsOf(next)-chipsOf(g)!==moves.reduce((n,m)=>n-m.d,0)+joined(g,next)-joined(next,g))counts.on.audit++
    tally(moves,r.lost)
    settle(g,next)
    // What the players have won from the bots so far (what came back and is still on the table, less what went in).
    counts.on.house=counts.on.paidOut+[...claimsOf(next).values()].reduce((n,x)=>n+x,0)-counts.on.boughtIn
    g=next;rev++
    for(const [u,st] of r.states)tell(u,st)
    publish()
    tidy()
    return r
  }
  // Identities of connections the table no longer names are dropped.
  function tidy(){
    const named=new Set([...seatList(g).map(s=>g.seats[s].id),...Object.values(g.h?.p||{}).map(q=>q.id)])
    for(const id of owners.keys())if(!named.has(id))owners.delete(id)
  }
  const stateFor=p=>({rev,values:{g:viewOf(g,p.id)}})
  function publish(){for(const [s,p] of viewers())if(p.room===GAME||s.near===GAME)send(s,{key:GAME,state:stateFor(p)})}
  function cashOut(seat,now,note){
    const st=g.seats[seat],uid=owners.get(st.id)
    const moves=st.s>0&&uid?payBack(uid,st.s,note):[]
    counts.on.leaves++
    const r=commit(leave(g,seat,now),moves,now)
    if(r.error)return r
    if(uid)books.delete(uid)
    const lost=r.lost?.get(uid)||0
    if(lost)diffLog.hit('warn','poker-forfeit',{conn:st.id,chips:st.s,lost,mode},'poker-forfeit')
    return {...r,lost}
  }
  const me={
    counts,mode,host,
    owns:()=>mode==='on',
    authoritative:auth,
    // The who of a connection: poker:1 says its page plays a server-run table. Returns the hello, or null.
    hello(p,capable){caps.set(p,capable===true);return auth(p)?{on:true}:null},
    // The room's state as p sees it (on), for its entry; null when the room's own state is the table (shadow, off).
    state(p){return mode==='on'?stateFor(p):null},
    // A page's {poker:{seq, sit|act+to|leave}} (on, capable page): the answer {ack, ok, why?}, or null for none.
    ask(p,o,now){
      now+=skew
      if(!auth(p)||!o||typeof o!=='object'||!Number.isSafeInteger(o.seq))return null
      const ack=o.seq,no=why=>{bump(counts.on.refused,why);return {ack,ok:false,why}}
      if(p.room!==GAME||!p.uid)return no('room')
      const mine=seatOf(p.id)
      if(o.sit===true){
        if(mine>=0||seatList(g).some(s=>owners.get(g.seats[s].id)===p.uid))return no('seated')
        const cash=money.state(p.uid,now)?.cash??0,chips=Math.floor(Math.min(BUY,cash)),seat=free(g)[0]
        if(chips<BB)return no('short')
        if(seat==null)return no('full')
        owners.set(p.id,p.uid)
        const r=commit(sit(g,seat,p.id,chips,now),[{who:p.uid,d:-chips,why:'poker-in'}],now)
        if(r.error){tidy();return no('short')}
        books.set(p.uid,{inn:chips,bots:0})
        counts.on.sits++
        return {ack,ok:true,seat,chips}
      }
      if(o.leave===true){
        if(mine<0)return no('seated')
        const st=g.seats[mine].s,r=cashOut(mine,now,'leave')
        // cash: what came to the purse; lost: the part won from the bots the earning caps kept back (B1633).
        return r.error?no('bad'):r.lost?{ack,ok:true,cash:st-r.lost,lost:r.lost}:{ack,ok:true,cash:st}
      }
      if(typeof o.act==='string'){
        if(!KINDS.has(o.act)||o.to!==undefined&&!Number.isSafeInteger(o.to))return no('bad')
        const next=mine>=0?act(g,mine,o.act,o.to??0,now):null
        if(!next)return no('turn')
        counts.on.acts++
        return commit(next,[],now).error?no('bad'):{ack,ok:true}
      }
      return no('bad')
    },
    // A write of the poker room's state (world.mjs change). On: refused, whoever writes; true means drop it.
    refuse(p){
      if(mode!=='on')return false
      counts.on.refused.write++
      diffLog.hit('warn','poker-refused',{conn:p.id,name:p.name||undefined,mode},'poker-refused')
      return true
    },
    // Shadow: a write the pages made to their own table, checked against the game's moves. cash: the writer's purse.
    observe(p,g0,g1,now,cash=null){
      if(mode!=='shadow')return null
      counts.shadow.writes++
      const e=explain(g0,g1,p,now,online,cash)
      bump(counts.shadow.kinds,e.kind)
      if(e.why){
        bump(counts.shadow.diffs,e.why)
        diffLog.hit('warn','poker-diff',{conn:p.id,name:p.name||undefined,kind:e.kind,why:e.why,chips:chipsOf(g1),was:chipsOf(g0),mode},'poker-diff:'+e.why)
      }
      return e
    },
    // Shadow: a page's cash-out (earn 'poker', d euros) against the stack its seat has on the room's table g.
    cashOut(p,d,g1){
      if(mode!=='shadow'||!(d>0))return null
      counts.shadow.cashouts++
      const s=validTable(g1)?seatList(g1).find(x=>g1.seats[x].id===p.id):undefined
      const stack=s==null?0:g1.seats[s].s
      if(d<=stack)return true
      bump(counts.shadow.diffs,'cashout')
      diffLog.hit('warn','poker-diff',{conn:p.id,name:p.name||undefined,kind:'cashout',why:'cashout',claim:d,stack,mode},'poker-diff:cashout')
      return false
    },
    // On: the dealer's round (server.mjs, every 200 ms): seats of players gone, bots, timeouts, the next deal, the rows renewed.
    tick(now){
      if(mode!=='on')return
      now+=skew
      const here=new Map()
      for(const [,p] of viewers())if(p.room===GAME&&p.uid&&auth(p))here.set(p.id,p)
      for(const s of seatList(g)){
        const id=g.seats[s].id
        if(!human(id))continue
        if(here.has(id)){gone.delete(id);continue}
        const uid=owners.get(id),back=[...here.values()].find(q=>q.uid===uid&&seatOf(q.id)<0)
        if(back){
          // The same identity is back under a new connection: the seat (and its hand) is its own again.
          const t=copy(g);t.seats[s].id=back.id
          if(t.h?.p[s]?.id===id)t.h.p[s].id=back.id
          owners.set(back.id,uid);gone.delete(id);counts.on.moves++
          commit(t,[],now);continue
        }
        if(!gone.has(id))gone.set(id,now)
        else if(now-gone.get(id)>GRACE){gone.delete(id);cashOut(s,now,'gone')}
      }
      for(const id of gone.keys())if(seatOf(id)<0)gone.delete(id)
      const h=g.h
      if(h&&h.st<4){
        const o=g.seats[h.turn]?.id
        if(typeof o==='string'){if(now>h.at+BOT){counts.on.bots++;commit(act(g,h.turn,...botMove(g,h.turn),now),[],now)}}
        else{const t=timeout(g,now);if(t){counts.on.timeouts++;commit(t,[],now)}}
      }else if(!h||now>h.end.t+pause(h)){
        const next=deal(g,now,nextDeck||shuffle(rand))
        if(next){if(next.h&&next.h.n!==h?.n){counts.on.deals++;nextDeck=null};commit(next,[],now)}
      }
      if(now-beat>BEAT){beat=now;money.held(GAME,host,claimsOf(g),[],now)}
    },
    // Shutdown: every player gets all its chips back (a running hand is called off) and the table is empty.
    close(now){
      if(mode!=='on')return
      const moves=[...claimsOf(g)].flatMap(([who,d])=>payBack(who,d,'shutdown'))
      g=empty();rev++
      const r=money.held(GAME,host,new Map(),moves,now)
      for(const [u,st] of r.states||[])tell(u,st)
      if(!r.error)tally(moves,r.lost)
      owners.clear();books.clear()
    },
    // A test server: the next deck, the clock moved on, the table itself (with its deck).
    test(o){
      if(validDeck(o?.deck))nextDeck=o.deck
      if(Number.isFinite(o?.skip)&&o.skip>0&&o.skip<1e7)skew+=o.skip
      return {counts,table:g,rev}
    },
    summary(){
      const t=JSON.stringify(counts)
      if(t===reported)return false
      reported=t
      log('info','poker-shadow',{mode,on:JSON.stringify(counts.on),shadow:JSON.stringify(counts.shadow),errors:counts.errors})
      return true
    },
    guard(fn){
      try{return fn()}
      catch(e){counts.errors++;diffLog.hit('error','poker-error',{error:String(e?.message||e).slice(0,120)},'poker-error');return null}
    }
  }
  return me
}
// After a crash or a kill: the chips held by a server that no longer renews them go back to their purses (server.mjs at start
// and every few minutes). Returns [{who, chips, state}].
export const recover=(money,now)=>money.unheld(GAME,now-STALE,now,'poker-out')
