// B1631: the poker table run by the server (server/poker.mjs, POKER_SERVER=on). After its identity (who poker:1, answered
// {poker:{on:true}}) a page at the table sends
//   {poker:{seq,sit:true}}            buy in (min(€100, cash)) and take the first free seat
//   {poker:{seq,act,to?}}             fold, call (also check) or raise to a total bet of to, on its turn
//   {poker:{seq,leave:true}}          cash out the stack behind and stand up
// and is answered {poker:{ack,ok,why?|seat,chips|cash}}; the table itself comes as the room's state, its own view.
// A test server also takes {poker:{test:{deck?,skip?}}} -> {pokerTest:{counts,table,rev}} (tests/poker-server.test.mjs).
import {tell} from './money.mjs'

export const pokerField={
  poker(m,{s,p,now,c,w}){
    const o=m.poker
    if(!o||typeof o!=='object')return
    c.credits-=1
    if(o.test){
      if(w.testClock)w.send(s,{pokerTest:w.poker?w.poker.test(o.test):null})
      return
    }
    if(!w.poker)return
    const r=w.poker.guard(()=>w.poker.ask(p,o,now))
    if(r)w.send(s,{poker:r})
  }
}
// Every tab of an identity hears its purse after a buy-in or a cash-out the server made.
export const pokerTell=w=>(uid,state)=>tell(w,uid,state)
