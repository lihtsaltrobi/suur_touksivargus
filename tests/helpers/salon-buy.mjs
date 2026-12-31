// B2343: cars are bought in the salon (public/salon-rules.js; tests/salon.test.mjs). For the tests that are about something else and need one:
// a car is bought there, and then waits in no street and no garage until it is called. say: what sends to the server, values: the city's.
import {siteBy} from '../../public/salon-rules.js'
import {byType} from '../../public/autod-rules.js'
export const buying=(p,values,say)=>(o,...rest)=>{
  if(!o?.buy||!Object.hasOwn(byType,o.buy.type))return say(o,...rest)
  const was={room:p.room,spot:p.spot};Object.assign(p,{room:'salong',spot:siteBy.tallinn})
  const r=say(o,...rest),v=values();Object.assign(p,was)
  if(r?.bought&&v['ride:'+r.bought]){delete v['ride:'+r.bought];r.cars.find(c=>c.id===r.bought).out=false}
  return r
}
