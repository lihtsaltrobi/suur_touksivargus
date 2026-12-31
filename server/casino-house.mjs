// B2070: a round against the house, for the tables' keeper (casino-tables.mjs): bets for a while, the chance, perhaps the players' own decisions
// one after another, the payment, the result for all to see, and again. Roulette, blackjack, the machines and the wheel only bring what is theirs:
//
//   kind, seats
//   wager(on)            what a bet may lie on: the same in one spelling (a short string), or null
//   deal({bets,rand,pick,deck,place})  the chance, once, when the bets are closed: r, plain JSON. bets: [{key,seat,on,n}]; deck: only on a test server;
//                        place: the table's own line of places.js
//   pays(r,bet)          what comes back for a bet in whole chips: 0 lost, n the bet itself, 2n won once over…
//   turn?(r)             the key of who decides now, or null: nobody (any more), pay. Without it every round is paid at once.
//   act?(r,{key,what,rand,pick})  -> {r, more?: {on,n}} (a second bet of theirs, as when doubling), or null: not allowed ({why}: with its word)
//   idle?(r,key,{rand,pick}) -> r: what happens to somebody who does not decide in time or has left
//   view?(r,key)         what a player may see while the round is played (default: all); once it is paid everybody sees r
//   bets, think, show    milliseconds: from the first bet till they are closed (0: at once, a machine), a decision, the result (or show(r), when it takes longer to see)
//   hurry                milliseconds that are left when all who bet are ready while others at the table have not bet yet (0: closed at once)
//   rest                 a machine: milliseconds before the end of show from which the next round may begin (default: at any time in it)
//   keep, mark(r)        how many finished rounds the table remembers for its board, and what of each
//
// g: {n, st:'open'|'play'|'show', until, bets:[{key,seat,on,n}], ready:[key], r, won:{key: chips that came back}, last:[mark…], since: when the first one sat down}
// A page asks {bet:{on,n}}, {bets:[{on,n}…]} (all or none), {back:{on,n}} (that much of a bet back), {clear:true} (all its bets back; both while they are
// open), {ready:true} (I am done), {act:…}. for:n beside a bet names the round it is meant for: when that has been played the request is refused, so that
// what was pressed twice is not two rounds.
import {betOf} from '../public/casino-rules.js'

export function house({kind,seats=6,wager,deal,pays,turn=null,act=null,idle=null,view=null,bets=15000,think=20000,show=6000,spots=20,hurry=0,rest=Infinity,keep=0,mark=null}){
  const copy=o=>structuredClone(o),fresh=()=>({n:1,st:'open',until:0,bets:[],ready:[],r:null,won:null,last:[],since:0})
  const limitOf=place=>betOf(kind,place) // B2234: a table of the VIP floor has stakes of its own
  const next=g=>({...fresh(),n:g.n+1,last:g.last,since:g.since})
  // Everything is decided: the bets' chips go to whom they fall, the result stays for a while.
  function pay(g,now){
    const won={},moves=[];let house=0
    for(const b of g.bets){const back=pays(g.r,b);if(!Number.isSafeInteger(back)||back<0)throw Error('casino: '+kind+' pays '+back);house+=back-b.n;won[b.key]=(won[b.key]||0)+back}
    for(const [key,d] of Object.entries(won))if(d)moves.push({key:+key,d,kind:'win',n:g.n})
    const last=keep?[...g.last,mark(g.r)].slice(-keep):g.last
    return {g:{...g,st:'show',until:now+(typeof show==='function'?show(g.r):show),won,last},moves,house,rounds:[{n:g.n,data:{kind,r:g.r,bets:g.bets,won}}]}
  }
  // Nobody has to decide any more, or the one who has does within `think`.
  const on=(g,now)=>turn&&turn(g.r)!=null?{g:{...g,st:'play',until:now+think}}:pay(g,now)
  const close=({deck,...g},now,c)=>on({...g,r:deal({bets:copy(g.bets),rand:c.rand,pick:c.pick,deck,place:c.place})},now)
  const plus=(moves,step)=>({...step,moves:[...moves,...step.moves||[]]})
  return {
    kind,seats,fresh,
    sit:(g,{now})=>g.since?g:{...g,since:now},
    // One bet laid: {g, moves} or {why}.
    lay(g,{seat,key,now,place:table},bet){
      const place=wager(bet?.on),n=bet?.n,limit=limitOf(table)
      if(place==null||!Number.isSafeInteger(n)||n<=0)return {why:'bet'}
      const old=g.bets.find(b=>b.key===key&&b.on===place),all=(old?.n||0)+n
      if(all<limit.min)return {why:'min'};if(all>limit.max)return {why:'max'}
      if(!old&&g.bets.filter(b=>b.key===key).length>=spots)return {why:'spots'}
      const list=old?g.bets.map(b=>b===old?{...b,n:all}:b):[...g.bets,{key,seat,on:place,n}]
      return {g:{...g,bets:list,ready:g.ready.filter(k=>k!==key),until:g.until||now+bets},moves:[{key,d:-n,kind:'bet',note:place,n:g.n}]}
    },
    // While the bets are open they go home with the player; later they stay in the round, and what they win still comes.
    leave(g,{key}){
      const mine=g.bets.filter(b=>b.key===key)
      if(g.st!=='open'||!mine.length)return {g}
      const bets=g.bets.filter(b=>b.key!==key)
      return {g:{...g,bets,ready:g.ready.filter(k=>k!==key),until:bets.length?g.until:0},moves:[{key,d:mine.reduce((n,b)=>n+b.n,0),kind:'back',n:g.n}]}
    },
    ask(g,{seat,key,what,now,rand,pick,seats,place}){
      if(what.for!==undefined&&what.for!==(g.st==='show'&&!bets?g.n+1:g.n))return {why:'again'}
      const c={rand,pick,place},shut=()=>g.st!=='open'||bets&&g.until&&now>=g.until // late is late, also before the clock has closed the bets
      if(what.bet||what.bets){
        if(g.st==='show'&&!bets){if(now<g.until-rest)return {why:'soon'};g=next(g)} // a machine: the next go may begin while the last result is still up
        if(shut())return {why:'shut'}
        const list=what.bet?[what.bet]:what.bets,moves=[];if(!Array.isArray(list)||!list.length||list.length>spots)return {why:'bet'}
        for(const b of list){const s=this.lay(g,{seat,key,now,place},b);if(s.why)return s;g=s.g;moves.push(...s.moves)}
        return bets?{g,moves}:plus(moves,close(g,now,c))
      }
      if(what.back){
        const on=wager(what.back.on),n=what.back.n,old=g.bets.find(b=>b.key===key&&b.on===on)
        if(shut())return {why:'shut'};if(!old||!Number.isSafeInteger(n)||n<=0||n>old.n||n<old.n&&old.n-n<limitOf(place).min)return {why:'bet'}
        const list=n===old.n?g.bets.filter(b=>b!==old):g.bets.map(b=>b===old?{...b,n:b.n-n}:b)
        return {g:{...g,bets:list,until:list.length?g.until:0,ready:g.ready.filter(k=>k!==key)},moves:[{key,d:n,kind:'back',note:on,n:g.n}]}
      }
      if(what.clear===true){if(shut())return {why:'shut'};return this.leave(g,{key})}
      if(what.ready===true){
        if(shut()||!g.bets.some(b=>b.key===key))return {why:'shut'}
        g={...g,ready:[...new Set([...g.ready,key])]}
        if(!g.bets.every(b=>g.ready.includes(b.key)))return {g}
        // Who sits there and has not bet yet gets a moment more.
        return hurry&&seats&&[...seats.values()].some(k=>!g.ready.includes(k))?{g:{...g,until:Math.min(g.until,now+hurry)}}:close(g,now,c)
      }
      if(what.act!==undefined){
        if(g.st!=='play'||!act||turn(g.r)!==key)return {why:'turn'}
        const o=act(copy(g.r),{key,what:what.act,...c});if(!o||o.why)return {why:o?.why||'bet'}
        const m=o.more,ok=m&&Number.isSafeInteger(m.n)&&m.n>0;if(m&&!ok)return {why:'bet'}
        g={...g,r:o.r,bets:m?[...g.bets,{key,seat,on:m.on,n:m.n}]:g.bets}
        return plus(m?[{key,d:-m.n,kind:'bet',note:m.on,n:g.n}]:[],on(g,now))
      }
      return {why:'bet'}
    },
    tick(g,{now,rand,pick,seats,place}){
      if(g.st==='open')return g.bets.length&&now>=g.until?close(g,now,{rand,pick,place}):null
      if(g.st==='show')return now>=g.until?{g:next(g)}:null
      const key=turn(g.r);if(key==null)return pay(g,now)
      if(now<g.until&&[...seats.values()].includes(key))return null
      const r=idle(copy(g.r),key,{rand,pick});if(turn(r)===key&&JSON.stringify(r)===JSON.stringify(g.r))throw Error('casino: '+kind+' waits for ever')
      return on({...g,r},now)
    },
    inPlay(g){const m=new Map();if(g.st!=='show')for(const b of g.bets)m.set(b.key,(m.get(b.key)||0)+b.n);return m},
    view:({deck,...g},key)=>g.st==='play'&&view?{...g,r:view(copy(g.r),key)}:g,
    test:(g,{deck})=>g.st==='open'?{...g,deck}:g.st==='show'&&!bets?{...next(g),deck}:g // the next round's cards, on a test server only (casino-tables.mjs test)
  }
}
