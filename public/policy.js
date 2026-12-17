// B918: the city policy in force, set from the last election result (election.js), read by the
// price spots: shop food and drinks, the street energy drink, the car wash and the Rapla plot.
import {cost} from './election-rules.js'
export const policy={party:null}
export const price=(kind,base)=>cost(policy.party,kind,base)
