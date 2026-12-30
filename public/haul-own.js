// B2113: whose a long-haul lorry is, for the modules that ask (trucks.js, rides.js) without knowing the work (haul.js).
import {sharedList} from './shared-list.js'
import {net,p,G} from './game.js'
export const isHaul=id=>typeof id==='string'&&id.startsWith('haul-')
const own={k:0},rides=sharedList('ride:')
export const setOwn=k=>{own.k=k}
// The lorry of somebody else's work: nobody else gets in.
export const foreign=v=>isHaul(v.id)&&v.id!=='haul-'+own.k
// Does this player sit in a lorry of the firm? Its trailer is haul.js's, not trucks.js's.
export function hauling(q){
  if(q===p)return isHaul(G.rideId)
  for(const v of rides(net.state))if(v.owner===q.id&&isHaul(v.id))return true
  return false
}
