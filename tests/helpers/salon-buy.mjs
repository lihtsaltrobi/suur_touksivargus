// B2343: cars are bought in the salon, B2344: helicopters at their yard (public/salon-rules.js; tests/salon.test.mjs, tests/heli-yard.test.mjs). For the
// tests that are about something else and need one: it is bought there, and then waits in no street, garage or pad until it is called.
// say: what sends to the server, values: the city's.
import {siteBy,heliYard,stands} from '../../public/salon-rules.js'
import {kindOf} from '../../public/autod-rules.js'
export const buying=(p,values,say)=>(o,...rest)=>{
  const kind=o?.buy&&kindOf(o.buy.type);if(kind!=='car'&&kind!=='heli')return say(o,...rest)
  const was={room:p.room,spot:p.spot,x:p.x,z:p.z},full=kind==='heli'?stands(heliYard.site).map((q,i)=>['craft:kinni'+i,q]):[]
  Object.assign(p,kind==='car'?{room:'salong',spot:siteBy.tallinn}:{room:'city',x:heliYard.site.x,z:heliYard.site.z})
  for(const [k,q] of full)values()[k]=q
  const r=say(o,...rest),v=values();Object.assign(p,was);for(const [k] of full)delete v[k]
  if(r?.bought&&v['ride:'+r.bought]){delete v['ride:'+r.bought];r.cars.find(c=>c.id===r.bought).out=false}
  return r
}
