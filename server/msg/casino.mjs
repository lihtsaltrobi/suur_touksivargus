// B2070: what a page says to the casino's cashier and tables (server/casino-tables.mjs). In the casino's room:
//   {casino:{hello:true}}                          -> {casino:{me:{chips,left,most},tables:[…],games:[kinds]}}
//   {casino:{hello:true,was:[ids]}}                the same after a broken connection: the seat of the connections `was` of the same player is this one's
//   {casino:{op,buy:n,from:'cash'|'bank'}}         money into chips
//   {casino:{op,sell:n,to:'cash'|'bank'}}          and back; {sold, kept}
//   {casino:{op,sit:place,seat?,from?}}            {seat, at, chips}; at poker the missing chips are bought at the table (from)
//   {casino:{op,ask:{…}}}                          the game's own: poker {act:'fold'|'call'|'raise',to?}; casino-house.mjs {bet}, {clear}, {ready}, {act}
//   {casino:{op,leave:true}}                       {left, back}
//   {casino:{op,friend:id}}                        B2234: a VIP takes the player `id` along to the VIP floor (0: nobody any more), casino-vip.mjs
// op names the request: 6 to 24 letters, new for each; the same one again gets the same answer and counts once. The answer is {casino:{ack:op,ok,why?,…,me}}.
// Everybody in the casino also hears {casino:{table}} when a table changes and {casino:{me}} when their own chips do.
// me: {chips, left, most, staked, vip?:'vip'|'friend', friend?:{id,name}, host?: name}. {casino:{out:true}}: you are not on the VIP floor, whatever you say.
import {tell} from './money.mjs'

export const casinoField={
  casino(m,{s,p,now,c,w}){
    const o=m.casino
    if(!o||typeof o!=='object'||!w.casino)return
    c.credits-=1
    if(o.test){if(w.testClock)w.send(s,{casinoTest:w.casino.test(o.test)});return}
    const r=w.casino.guard(()=>w.casino.answer(p,o,now))
    if(r)w.send(s,{casino:r})
    else if(o.op&&p.uid)w.send(s,{casino:{ack:String(o.op).slice(0,24),ok:false,why:'late'}})
  }
}
export const casinoPurse=(w,money)=>uid=>tell(w,uid,money.state(uid,Date.now()))
