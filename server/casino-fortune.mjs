// B2082: the wheel of fortune in the casino's foyer on the base (casino-tables.mjs): no bet, one free turn a day for each player. Who has turned today is
// asked of the store (mine) and written there in the step that gives the prize (gift: casino-chips.mjs), so neither a second page nor a restart gives another;
// the day is the server's. The prize is theirs at once; the wheel only shows it.
import {turn,validStops,powerOf,lasts} from '../public/fortune-rules.js'

export const fortune={kind:'onneratas',seats:1,prizes:true,
  fresh:()=>({n:0,at:0,power:0,from:null,r:null,until:0}),
  sit:g=>g,leave:g=>({g}),inPlay:()=>new Map(),tick:()=>null,view:({deck,...g})=>g,
  // Nobody stands there: the wheel stays as it stopped.
  rest:g=>g,
  ask(g,{key,what,now,pick,mine}){
    if(what.spin===undefined)return {why:'bet'}
    if(now<g.until)return {why:'busy'}
    if(!mine.free)return {why:'spun'}
    const r=turn(pick,mine,validStops(g.deck)?g.deck:null),n=g.n+1,last=g.r?.stops.length||0
    const next={n,at:now,power:powerOf(what.spin),from:last?{part:g.r.stops[last-1],n:g.n,i:last-1}:null,r:{...r,key},until:0};next.until=now+lasts(next)
    const won=r.prize.kind==='chips'?r.prize.n:0
    return {g:next,moves:won?[{key,d:won,kind:'free',n}]:[],house:won,gift:{key,prize:r.prize,for:r.for},rounds:[{n,data:{kind:'onneratas',r}}]}
  },
  test:(g,{deck})=>({...g,deck})}
