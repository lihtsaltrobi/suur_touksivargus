// B2082: the casino's 28 machines on the base (casino-house.mjs); the reels, the lines and the bonus rounds are in public/slots-rules.js. A machine has no
// time for bets: the bet, the stand of the reels and, without a bonus, the payment are one step, so a page that asks twice or a line that breaks changes
// nothing. A bonus is played as a turn: who does not decide in time or has left gets the usual choice, and what it wins still comes.
import {house} from './casino-house.mjs'
import {deal,validStops,timesOf,deciding,choose,stepsOf,usual,hide,showing,THINK,REST} from '../public/slots-rules.js'

export const slots=house({kind:'automaat',seats:1,bets:0,think:THINK,show:showing,rest:REST,spots:1,keep:1,mark:r=>r.stops,
  wager:on=>on==='s'?on:null,
  deal:({bets,pick,deck,place})=>deal(place.theme,bets[0].key,pick,validStops(deck)?deck:null),
  turn:deciding,
  act(r,{what,pick}){if(what?.k!==stepsOf(r.theme,r.bonus))return {why:'again'};const bonus=choose(r.theme,r.bonus,what?.i,pick);return bonus&&{r:{...r,bonus}}},
  idle:(r,key,{pick})=>({...r,bonus:choose(r.theme,r.bonus,usual(r.theme,r.bonus),pick)}),
  pays:(r,b)=>b.n*timesOf(r),view:hide})
