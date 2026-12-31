// B2070 (before it B1631, server/poker.mjs): poker as a game of the casino's tables (casino-tables.mjs), dealt by the server with the rules the page
// draws with (public/plugins/kasiino/pokker/rules.js): the blinds, the buy-in, the bots for a lone player and the time to think are as they were.
// A player's number at the table is their key; a bot is 'b0'…'b5'. Every page gets its own two cards and what lies open, the rest is '??'.
//
// One sits down with €100 of chips and stands up with what lies in front; what is in the pot of a running hand stays there. The bots' chips are the
// house's: what the players win from them is what the house pays. Won from other players is told apart (mates), for the cashier's limits.
import {timesOf} from '../public/casino-rules.js'
import {BB,BUY,TURN,SEATS,BOT,pause,empty,seatList,free,sit,act,leave,timeout,deal,shuffle,botMove,viewOf,validDeck} from '../public/plugins/kasiino/pokker/rules.js'

const human=id=>typeof id==='number',KINDS=['fold','call','raise'],live=g=>!!g.h&&g.h.st<4
// Chips of the bots on the table, and of those who came less those who went between two tables.
const bots=g=>seatList(g).reduce((n,s)=>n+(human(g.seats[s].id)?0:g.seats[s].s),0)+(live(g)?Object.values(g.h.p).reduce((n,p)=>n+(human(p.id)?0:p.in),0):0)
const came=(a,b)=>seatList(b).filter(s=>!human(b.seats[s].id)&&a.seats[s]?.id!==b.seats[s].id).reduce((n,s)=>n+b.seats[s].s+(live(b)&&b.h.p[s]?.id===b.seats[s].id?b.h.p[s].in:0),0)

// A hand that ended between two tables: each one's result (won less put in) split between bots and players, the winners taking from the losers in
// proportion. {data} for the book and what every player won from other players.
function ended(a,b){
  const h=b.h
  if(!live(a)||!h||h.n!==a.h.n||h.st!==4)return null
  const net=h.order.map(s=>({key:h.p[s].id,seat:s,in:h.p[s].in,win:h.end.win[s]||0,n:(h.end.win[s]||0)-h.p[s].in})),all=net.reduce((n,x)=>n+Math.max(0,x.n),0)
  const theirs=net.filter(x=>!human(x.key)),lost=theirs.reduce((n,x)=>n+Math.max(0,-x.n),0),won=theirs.reduce((n,x)=>n+Math.max(0,x.n),0)
  const mates=all?net.filter(x=>human(x.key)).map(x=>({key:x.key,d:Math.round(x.n-x.n*(x.n>0?lost:won)/all)})).filter(m=>m.d):[]
  return {mates,rounds:[{n:h.n,data:{kind:'pokker',deck:h.deck,btn:h.btn,players:net.map(({seat,key,in:put,win})=>({seat,key,in:put,win}))}}]}
}
const step=(a,b,moves=[])=>({g:b,moves,house:came(a,b)-came(b,a)-(bots(b)-bots(a)),...ended(a,b)})

export const poker={
  kind:'pokker',seats:SEATS,stack:place=>({want:BUY*timesOf(place),least:BB*timesOf(place)}),
  fresh:place=>empty(timesOf(place)),free,
  sit:(g,{seat,key,chips,now})=>sit(g,seat,key,chips,now),
  leave(g,{seat,key,now}){const n=g.seats[seat]?.s||0;return step(g,leave(g,seat,now),n?[{key,d:n,kind:'leave'}]:[])},
  ask(g,{seat,what,now}){
    if(!KINDS.includes(what.act)||what.to!==undefined&&!Number.isSafeInteger(what.to))return {why:'bet'}
    const t=act(g,seat,what.act,what.to??0,now);return t?step(g,t):{why:'turn'}
  },
  tick(g,{now,rand,seats}){
    // Nobody is left: the bots do not play on alone.
    if(![...seats.values()].length&&!live(g))return seatList(g).length?step(g,{...g,seats:{},h:null}):null
    let t=null
    if(live(g)){
      const id=g.seats[g.h.turn]?.id
      t=human(id)||id===undefined?timeout(g,now):now>g.h.at+BOT?act(g,g.h.turn,...botMove(g,g.h.turn,rand),now):null
    }else if(!g.h||now>g.h.end.t+pause(g.h))t=deal(g,now,g.next||shuffle(rand))
    if(!t)return null
    if(t.next&&t.h?.n!==g.h?.n)delete t.next
    // Who has no chips left has stood up (deal).
    const up=[...seats.values()].filter(k=>!Object.values(t.seats).some(s=>s.id===k))
    return {...step(g,t),up}
  },
  inPlay(g){
    const m=new Map(),add=(k,n)=>{if(human(k)&&n>0)m.set(k,(m.get(k)||0)+n)}
    for(const s of seatList(g))add(g.seats[s].id,g.seats[s].s)
    if(live(g))for(const p of Object.values(g.h.p))add(p.id,p.in)
    return m
  },
  view(g,key){const {next,...t}=g;return viewOf(t,key)},
  // All in and the connection gone: the hand is played to its end first.
  hold:(g,key)=>live(g)&&Object.values(g.h.p).some(p=>p.id===key&&p.a&&!p.f),
  test:(g,{deck})=>validDeck(deck)?{...g,next:deck}:g
}
export {TURN}
