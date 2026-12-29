// B2080: roulette with one zero on the casino's base (casino-house.mjs): what is its own is only the wheel. The number is drawn once, when the bets are
// closed, and paid in the same step, so nothing that breaks afterwards changes it; before that it does not exist, so no message can tell it.
import {house} from './casino-house.mjs'
import {spotOf,pays,BETS,SHOW,HURRY} from '../public/roulette-rules.js'

export const roulette=house({kind:'rulett',seats:6,bets:BETS,show:SHOW,hurry:HURRY,spots:40,keep:12,
  wager:on=>typeof on==='string'&&spotOf(on)?on:null,
  deal:({pick})=>({n:pick(37)}),
  pays:(r,b)=>pays(r.n,b.on,b.n),
  mark:r=>r.n})
