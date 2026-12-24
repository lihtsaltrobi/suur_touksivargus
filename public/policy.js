// B918: the city policy in force, set from the last election result (election.js), read by the
// price spots: shop food and drinks, the street energy drink, the car wash and the Rapla plot.
// B913: on top of it what the districts held by the player's own gang take off (crew-rules.js perks; crew.js sets perk
// and notice, the share of the usual distance from which the police see a small thing here).
import {cost} from './election-rules.js'
import {perkCost} from './crew-rules.js'
export const policy={party:null,perk:()=>false,notice:()=>1}
export const price=(kind,base)=>perkCost(policy.perk(kind),kind,cost(policy.party,kind,base))
