// B2081: blackjack on the casino's base (casino-house.mjs); the rules are in public/blackjack-rules.js. The dealer's second card is drawn with the others, for
// the dealer looks for a blackjack at once; till it is turned over no message has it (hide). Everything after it is drawn only when it is dealt, so there is
// no shoe anybody could look into. Who is late or gone stands with what lies there.
import {house} from './casino-house.mjs'
import {BETS,THINK,HURRY,deeds,deal,act,stand,current,pays,hide,showing,validDeck} from '../public/blackjack-rules.js'

export const blackjack=house({kind:'blackjack',seats:5,bets:BETS,think:THINK,show:showing,hurry:HURRY,spots:1,
  wager:on=>on==='k0'?on:null, // what doubles or splits is laid by the game itself
  deal:({bets,pick,deck})=>deal(bets,pick,validDeck(deck)?deck:null),
  turn:r=>current(r)?.key??null,
  act:(r,{key,what,pick})=>deeds.includes(what)?act(r,key,what,pick):null,
  idle:(r,key,{pick})=>stand(r,key,pick),
  pays,view:hide})
