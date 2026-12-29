// B2070: a round against the house, for the tables' keeper (casino-tables.mjs): bets for a while, the chance, perhaps the players' own decisions
// one after another, the payment, the result for all to see, and again. Roulette, blackjack, the machines and the wheel only bring what is theirs:
//
//   kind, seats
//   wager(on)            what a bet may lie on: the same in one spelling (a short string), or null
//   deal({bets,rand,pick})  the chance, once, when the bets are closed: r, plain JSON. bets: [{key,seat,on,n}]
//   pays(r,bet)          what comes back for a bet in whole chips: 0 lost, n the bet itself, 2n won once over…
//   turn?(r)             the key of who decides now, or null: nobody (any more), pay. Without it every round is paid at once.
//   act?(r,{key,what,rand,pick})  -> {r, more?: {on,n}} (a second bet of theirs, as when doubling), or null: not allowed
//   idle?(r,key)         -> r: what happens to somebody who does not decide in time or has left
//   view?(r,key)         what a player may see while the round is played (default: all); once it is paid everybody sees r
//   bets, think, show    milliseconds: from the first bet till they are closed (0: at once, a machine), a decision, the result
//
// g: {n, st:'open'|'play'|'show', until, bets:[{key,seat,on,n}], ready:[key], r, won:{key: chips that came back}}
// A page asks {bet:{on,n}}, {clear:true} (its bets back while they are open), {ready:true} (I am done), {act:…}.
import {betOf} from '../public/casino-rules.js'

export function house({kind,seats=6,wager,deal,pays,turn=null,act=null,idle=null,view=null,bets=15000,think=20000,show=6000,limit=betOf(kind),spots=20}){
  const copy=o=>structuredClone(o),fresh=()=>({n:1,st:'open',until:0,bets:[],ready:[],r:null,won:null})
  const next=g=>({...fresh(),n:g.n+1})
  // Everything is decided: the bets' chips go to whom they fall, the result stays for a while.
  function pay(g,now){
    const won={},moves=[];let house=0
    for(const b of g.bets){const back=pays(g.r,b);if(!Number.isSafeInteger(back)||back<0)throw Error('casino: '+kind+' pays '+back);house+=back-b.n;won[b.key]=(won[b.key]||0)+back}
    for(const [key,d] of Object.entries(won))if(d)moves.push({key:+key,d,kind:'win',n:g.n})
    return {g:{...g,st:'show',until:now+show,won},moves,house,rounds:[{n:g.n,data:{kind,r:g.r,bets:g.bets,won}}]}
  }
  // Nobody has to decide any more, or the one who has does within `think`.
  const on=(g,now)=>turn&&turn(g.r)!=null?{g:{...g,st:'play',until:now+think}}:pay(g,now)
  const close=(g,now,c)=>on({...g,r:deal({bets:copy(g.bets),rand:c.rand,pick:c.pick})},now)
  const plus=(moves,step)=>({...step,moves:[...moves,...step.moves||[]]})
  return {
    kind,seats,fresh,
    sit:g=>g,
    // While the bets are open they go home with the player; later they stay in the round, and what they win still comes.
    leave(g,{key}){
      const mine=g.bets.filter(b=>b.key===key)
      if(g.st!=='open'||!mine.length)return {g}
      const bets=g.bets.filter(b=>b.key!==key)
      return {g:{...g,bets,until:bets.length?g.until:0},moves:[{key,d:mine.reduce((n,b)=>n+b.n,0),kind:'back',n:g.n}]}
    },
    ask(g,{seat,key,what,now,rand,pick}){
      const c={rand,pick}
      if(what.bet){
        if(g.st==='show'&&!bets)g=next(g) // a machine: the next go may begin while the last result is still up
        if(g.st!=='open')return {why:'shut'}
        const place=wager(what.bet.on),n=what.bet.n
        if(place==null||!Number.isSafeInteger(n)||n<=0)return {why:'bet'}
        const old=g.bets.find(b=>b.key===key&&b.on===place),all=(old?.n||0)+n
        if(all<limit.min)return {why:'min'};if(all>limit.max)return {why:'max'}
        if(!old&&g.bets.filter(b=>b.key===key).length>=spots)return {why:'max'}
        const list=old?g.bets.map(b=>b===old?{...b,n:all}:b):[...g.bets,{key,seat,on:place,n}],moves=[{key,d:-n,kind:'bet',note:place,n:g.n}]
        g={...g,bets:list,ready:g.ready.filter(k=>k!==key),until:g.until||now+bets}
        return bets?{g,moves}:plus(moves,close(g,now,c))
      }
      if(what.clear===true){if(g.st!=='open')return {why:'shut'};return this.leave(g,{key})}
      if(what.ready===true){
        if(g.st!=='open'||!g.bets.some(b=>b.key===key))return {why:'shut'}
        g={...g,ready:[...new Set([...g.ready,key])]}
        return g.bets.every(b=>g.ready.includes(b.key))?close(g,now,c):{g}
      }
      if(what.act!==undefined){
        if(g.st!=='play'||!act||turn(g.r)!==key)return {why:'turn'}
        const o=act(copy(g.r),{key,what:what.act,...c});if(!o)return {why:'bet'}
        const m=o.more,ok=m&&Number.isSafeInteger(m.n)&&m.n>0;if(m&&!ok)return {why:'bet'}
        g={...g,r:o.r,bets:m?[...g.bets,{key,seat,on:m.on,n:m.n}]:g.bets}
        return plus(m?[{key,d:-m.n,kind:'bet',note:m.on,n:g.n}]:[],on(g,now))
      }
      return {why:'bet'}
    },
    tick(g,{now,rand,pick,seats}){
      if(g.st==='open')return g.bets.length&&now>=g.until?close(g,now,{rand,pick}):null
      if(g.st==='show')return now>=g.until?{g:next(g)}:null
      const key=turn(g.r);if(key==null)return pay(g,now)
      if(now<g.until&&[...seats.values()].includes(key))return null
      const r=idle(copy(g.r),key);if(turn(r)===key&&JSON.stringify(r)===JSON.stringify(g.r))throw Error('casino: '+kind+' waits for ever')
      return on({...g,r},now)
    },
    inPlay(g){const m=new Map();if(g.st!=='show')for(const b of g.bets)m.set(b.key,(m.get(b.key)||0)+b.n);return m},
    view:(g,key)=>g.st==='play'&&view?{...g,r:view(copy(g.r),key)}:g
  }
}
